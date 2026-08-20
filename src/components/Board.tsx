import * as React from "react";
import { Crosshair, Eraser, Layers, Maximize, Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useLifeStore, ZOOM_MAX, ZOOM_MIN } from "@/store/useLifeStore";
import { cellAt } from "@/lib/engine";
import { PATTERNS } from "@/lib/patterns";

const CELL_BG = "#010409";
const CELL_LINE = "rgba(255,255,255,0.05)";
const AGE_BUCKETS = 64;

/** 年龄色带：age 1 = 亮绿（新生）→ 深蓝（年老），预计算 64 档 */
const AGE_COLORS: string[] = (() => {
  const out: string[] = [];
  for (let i = 0; i < AGE_BUCKETS; i++) {
    const t = i / (AGE_BUCKETS - 1);
    const hue = 142 + t * 72; // 142(绿) → 214(蓝)
    const light = 56 - t * 18; // 56% → 38%
    out.push(`hsl(${hue.toFixed(0)} 72% ${light.toFixed(0)}%)`);
  }
  return out;
})();

/**
 * 展示区域：
 * - canvas 按 zoom（px/格）渲染，devicePixelRatio 适配，按细胞年龄着色
 * - 滚轮 / 双指捏合缩放（锚定光标/捏合点），右键拖动 / 双指平移
 * - 单指（或左键）拖动绘制细胞；选中预设后点击放置
 */
export function Board() {
  const grid = useLifeStore((s) => s.grid);
  const zoom = useLifeStore((s) => s.zoom);
  const fitSignal = useLifeStore((s) => s.fitSignal);
  const placing = useLifeStore((s) => s.placing);
  const placePatternAt = useLifeStore((s) => s.placePatternAt);
  const paintCell = useLifeStore((s) => s.paintCell);

  const containerRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [offset, setOffset] = React.useState({ x: 0, y: 0 });

  const pointers = React.useRef(new Map<number, { x: number; y: number }>());
  const pinchDistPrev = React.useRef<number | null>(null);
  const paintVal = React.useRef<0 | 1>(1);
  const drawing = React.useRef(false);
  const panning = React.useRef<{ x: number; y: number } | null>(null);
  const rightDownAt = React.useRef<{ x: number; y: number } | null>(null);
  /** 右键菜单：屏幕坐标 + 对应格子（可能在画布外） */
  const [menu, setMenu] = React.useState<{
    x: number;
    y: number;
    cell: { x: number; y: number } | null;
  } | null>(null);
  const menuElRef = React.useRef<HTMLDivElement>(null);

  const cssW = grid.w * zoom;
  const cssH = grid.h * zoom;

  const fit = React.useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const s = useLifeStore.getState();
    const z = Math.min(el.clientWidth / s.grid.w, el.clientHeight / s.grid.h);
    setOffset({ x: 0, y: 0 });
    s.setZoom(z);
  }, []);

  // 适应窗口：首次进入（fitSignal 初始为 1）及之后每次 requestFit
  React.useEffect(() => {
    if (fitSignal > 0) fit();
  }, [fitSignal, fit]);

  /**
   * 以画布内局部坐标 (lx, ly) 为锚点缩放。
   * 推导：canvas 在容器中居中 + offset 平移，保持锚点屏幕位置不变 →
   * offset' = offset + (cssW/2 + lx) * (1 - f)，f = 新zoom/旧zoom
   */
  const zoomAt = React.useCallback((lx: number, ly: number, factor: number) => {
    const s = useLifeStore.getState();
    const z = s.zoom;
    const z2 = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z * factor));
    if (z2 === z) return;
    const f = z2 / z;
    const cw = s.grid.w * z;
    const ch = s.grid.h * z;
    setOffset((o) => ({
      x: o.x + (cw / 2 + lx) * (1 - f),
      y: o.y + (ch / 2 + ly) * (1 - f),
    }));
    s.setZoom(z2);
  }, []);

  // 滚轮缩放：React 的 onWheel 是 passive 监听，preventDefault 无效，
  // 必须用原生 non-passive 监听（否则页面会跟着滚动/缩放）
  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      zoomAt(e.clientX - rect.left, e.clientY - rect.top, Math.exp(-e.deltaY * 0.0015));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  // 绘制
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(cssW * dpr));
    canvas.height = Math.max(1, Math.round(cssH * dpr));
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, 0, 0);
    ctx.fillStyle = CELL_BG;
    ctx.fillRect(0, 0, grid.w, grid.h);
    ctx.strokeStyle = CELL_LINE;
    ctx.lineWidth = 1 / zoom;
    ctx.beginPath();
    for (let x = 0; x <= grid.w; x++) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, grid.h);
    }
    for (let y = 0; y <= grid.h; y++) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(grid.w, y + 0.5);
    }
    ctx.stroke();
    // 按年龄分桶填充：同一颜色只设置一次 fillStyle
    const gap = 0.1;
    const { cells, age, w } = grid;
    for (let b = 0; b < AGE_BUCKETS; b++) {
      ctx.fillStyle = AGE_COLORS[b];
      for (let i = 0; i < cells.length; i++) {
        const a = age[i];
        if (a && (a > AGE_BUCKETS ? AGE_BUCKETS - 1 : a - 1) === b) {
          const x = i % w;
          const y = (i - x) / w;
          ctx.fillRect(x + gap / 2, y + gap / 2, 1 - gap, 1 - gap);
        }
      }
    }
  }, [grid, zoom, cssW, cssH]);

  const toCell = (e: { clientX: number; clientY: number }) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / zoom);
    const y = Math.floor((e.clientY - rect.top) / zoom);
    if (x < 0 || x >= grid.w || y < 0 || y >= grid.h) return null;
    return { x, y };
  };

  // 菜单打开时：菜单外的点击 / Esc / 滚轮 关闭
  React.useEffect(() => {
    if (!menu) return;
    const close = (e: PointerEvent) => {
      if (menuElRef.current && menuElRef.current.contains(e.target as Node)) return;
      setMenu(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    window.addEventListener("pointerdown", close, { capture: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", close, { capture: true });
      window.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  const centerOn = (cx: number, cy: number) => {
    const s = useLifeStore.getState();
    const z = s.zoom;
    setOffset({
      x: (s.grid.w * z) / 2 - (cx + 0.5) * z,
      y: (s.grid.h * z) / 2 - (cy + 0.5) * z,
    });
  };

  const pinchDist = () => {
    const [a, b] = [...pointers.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const canvas = canvasRef.current!;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // 合成/无效指针：忽略（不能让它中断后续逻辑）
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // 双指 → 捏合
    if (pointers.current.size === 2) {
      drawing.current = false;
      panning.current = null;
      pinchDistPrev.current = pinchDist();
      return;
    }

    // 右键拖动 → 平移（短距离松开时视为右键点击 → 菜单）
    if (e.button === 2) {
      panning.current = { x: e.clientX, y: e.clientY };
      rightDownAt.current = { x: e.clientX, y: e.clientY };
      return;
    }

    const c = toCell(e);
    if (!c) return;
    if (placing) {
      placePatternAt(c.x, c.y);
      return;
    }
    drawing.current = true;
    paintVal.current = cellAt(useLifeStore.getState().grid, c.x, c.y) ? 0 : 1;
    paintCell(c.x, c.y, paintVal.current);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    const prev = pointers.current.get(e.pointerId)!;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // 捏合：以两指中点为锚点缩放（锚定公式自动兼顾中点移动）
    if (pinchDistPrev.current !== null && pointers.current.size >= 2) {
      const dist = pinchDist();
      if (dist > 0 && pinchDistPrev.current > 0) {
        const canvas = canvasRef.current!;
        const rect = canvas.getBoundingClientRect();
        const [a, b] = [...pointers.current.values()];
        const midX = (a.x + b.x) / 2;
        const midY = (a.y + b.y) / 2;
        zoomAt(midX - rect.left, midY - rect.top, dist / pinchDistPrev.current);
      }
      pinchDistPrev.current = dist;
      return;
    }

    // 右键平移
    if (panning.current) {
      setOffset((o) => ({
        x: o.x + (e.clientX - panning.current!.x),
        y: o.y + (e.clientY - panning.current!.y),
      }));
      panning.current = { x: e.clientX, y: e.clientY };
      return;
    }

    // 绘制
    if (drawing.current) {
      const c = toCell(e);
      if (c) paintCell(c.x, c.y, paintVal.current);
    }
  };

  const endPointer = (e: React.PointerEvent) => {
    // 右键短按 → 弹出菜单（移动 < 6px 才算“点击”）
    if (e.button === 2 && rightDownAt.current) {
      const dx = e.clientX - rightDownAt.current.x;
      const dy = e.clientY - rightDownAt.current.y;
      if (Math.hypot(dx, dy) < 6) {
        const c = toCell(e);
        if (c || placing) setMenu({ x: e.clientX, y: e.clientY, cell: c });
      }
      rightDownAt.current = null;
    }
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchDistPrev.current = null;
    if (pointers.current.size === 0) {
      drawing.current = false;
      panning.current = null;
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        className="max-w-none touch-none rounded-md border border-border/60 shadow-2xl"
        style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`, cursor: placing ? "copy" : "crosshair" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onContextMenu={(e) => e.preventDefault()}
      />
      {/* 浮动缩放控制（以画布中心为锚点） */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-1 rounded-lg border bg-card/90 p-1 shadow-lg backdrop-blur">
        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="放大" onClick={() => zoomAt(cssW / 2, cssH / 2, 1.4)}>
          <Plus />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="缩小" onClick={() => zoomAt(cssW / 2, cssH / 2, 1 / 1.4)}>
          <Minus />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="适应窗口" onClick={fit}>
          <Maximize />
        </Button>
      </div>
      {/* 右键菜单 */}
      {menu && (
        <div
          ref={menuElRef}
          className="fixed z-50 min-w-[160px] overflow-hidden rounded-md border bg-popover py-1 text-sm text-popover-foreground shadow-lg"
          style={{ left: menu.x, top: menu.y }}
        >
          {placing && menu.cell && (
            <button
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-accent"
              onClick={() => {
                placePatternAt(menu.cell!.x, menu.cell!.y);
                setMenu(null);
              }}
            >
              <Layers className="h-4 w-4" /> 放置 {PATTERNS[placing]?.name}
            </button>
          )}
          {menu.cell && (
            <button
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-accent"
              onClick={() => {
                centerOn(menu.cell!.x, menu.cell!.y);
                setMenu(null);
              }}
            >
              <Crosshair className="h-4 w-4" /> 居中到这里
            </button>
          )}
          {menu.cell && (
            <button
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-accent"
              onClick={() => {
                useLifeStore.getState().eraseArea(menu.cell!.x, menu.cell!.y, 8);
                setMenu(null);
              }}
            >
              <Eraser className="h-4 w-4" /> 擦除 8×8 区域
            </button>
          )}
        </div>
      )}
    </div>
  );
}
