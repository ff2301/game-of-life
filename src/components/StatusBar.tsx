import * as React from "react";
import { countAlive } from "@/lib/engine";
import { PATTERNS } from "@/lib/patterns";
import { useLifeStore } from "@/store/useLifeStore";

/** 人口 sparkline：零点固定，y 轴量程用迟滞策略（store.scaleMax），不逐帧重拟合 */
function Sparkline() {
  const history = useLifeStore((s) => s.history);
  const scaleMax = useLifeStore((s) => s.scaleMax);
  const ref = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const W = 140, H = 22;
    c.width = W * dpr;
    c.height = H * dpr;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (history.length < 2) return;
    const max = Math.max(1, scaleMax);
    ctx.beginPath();
    history.forEach((v, i) => {
      const x = (i / (history.length - 1)) * W;
      const y = H - 1.5 - (v / max) * (H - 4);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.strokeStyle = "hsl(142 72% 45%)";
    ctx.lineWidth = 1;
    ctx.stroke();
    // 量程标注（右上角，淡色）
    ctx.fillStyle = "rgba(230,237,243,0.4)";
    ctx.font = "9px ui-monospace, monospace";
    ctx.textAlign = "right";
    ctx.fillText(String(max), W - 1, 8);
  }, [history, scaleMax]);

  return <canvas ref={ref} style={{ width: 140, height: 22 }} className="opacity-80" aria-hidden />;
}

export function StatusBar() {
  const grid = useLifeStore((s) => s.grid);
  const gen = useLifeStore((s) => s.gen);
  const zoom = useLifeStore((s) => s.zoom);
  const wrap = useLifeStore((s) => s.wrap);
  const placing = useLifeStore((s) => s.placing);

  const pop = countAlive(grid);
  const placingName = placing ? PATTERNS[placing]?.name : null;

  return (
    <footer className="flex h-7 items-center gap-3 border-t bg-card px-3 text-xs text-muted-foreground">
      <span className="tabular-nums">
        代 {gen} · 活 {pop}
      </span>
      <Sparkline />
      {wrap && (
        <span className="rounded border border-primary/40 bg-primary/10 px-1.5 text-primary">环绕</span>
      )}
      {placingName && (
        <span className="truncate text-primary">正在放置：{placingName}（点画布放置）</span>
      )}
      <span className="ml-auto tabular-nums">{Math.round((zoom / 8) * 100)}%</span>
    </footer>
  );
}
