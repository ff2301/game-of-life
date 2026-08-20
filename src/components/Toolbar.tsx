import * as React from "react";
import {
  Pause,
  Play,
  Trash2,
  StepForward,
  HelpCircle,
  Layers,
  Repeat,
  Copy,
  Check,
  ClipboardPaste,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { PATTERN_LIST, type Pattern } from "@/lib/patterns";
import { toRLE } from "@/lib/rle";
import { useLifeStore } from "@/store/useLifeStore";

/** 下拉框里的图案缩略图（静态数据，只画一次） */
function PatternThumb({ p }: { p: Pattern }) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const W = 40, H = 22;
    const dpr = window.devicePixelRatio || 1;
    c.width = W * dpr;
    c.height = H * dpr;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#010409";
    ctx.fillRect(0, 0, W, H);
    const s = Math.min((W - 6) / p.w, (H - 6) / p.h);
    const ox = (W - p.w * s) / 2;
    const oy = (H - p.h * s) / 2;
    ctx.fillStyle = "#3fb950";
    for (const [r, cc] of p.cells) {
      ctx.fillRect(ox + cc * s + 0.5, oy + r * s + 0.5, Math.max(1, s - 1), Math.max(1, s - 1));
    }
  }, [p]);
  return (
    <canvas
      ref={ref}
      style={{ width: 40, height: 22, display: "inline-block", verticalAlign: "middle" }}
      className="rounded-sm border border-border"
      aria-hidden
    />
  );
}

export function Toolbar() {
  const running = useLifeStore((s) => s.running);
  const toggleRunning = useLifeStore((s) => s.toggleRunning);
  const stepOnce = useLifeStore((s) => s.stepOnce);
  const clear = useLifeStore((s) => s.clear);
  const wrap = useLifeStore((s) => s.wrap);
  const toggleWrap = useLifeStore((s) => s.toggleWrap);
  const speed = useLifeStore((s) => s.speed);
  const setSpeed = useLifeStore((s) => s.setSpeed);
  const placing = useLifeStore((s) => s.placing);
  const setPlacing = useLifeStore((s) => s.setPlacing);
  const setHelpOpen = useLifeStore((s) => s.setHelpOpen);
  const setImportOpen = useLifeStore((s) => s.setImportOpen);
  const [copied, setCopied] = React.useState(false);

  const copyRLE = async () => {
    try {
      await navigator.clipboard.writeText(toRLE(useLifeStore.getState().grid));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // 剪贴板不可用时静默失败
    }
  };

  return (
    <header className="flex flex-wrap items-center gap-2 border-b bg-card px-3 py-2">
      <div className="flex items-center gap-1">
        <Button size="sm" className="w-[72px]" variant={running ? "secondary" : "default"} onClick={toggleRunning}>
          {running ? <Pause /> : <Play />}
          <span className="hidden sm:inline">{running ? "暂停" : "播放"}</span>
        </Button>
        <Button size="sm" variant="outline" onClick={stepOnce} title="单步 (S)">
          <StepForward />
          <span className="hidden md:inline">单步</span>
        </Button>
        <Button size="sm" variant="outline" onClick={clear} title="清空 (C)">
          <Trash2 />
          <span className="hidden md:inline">清空</span>
        </Button>
        <Button
          size="sm"
          variant={wrap ? "secondary" : "outline"}
          onClick={toggleWrap}
          aria-pressed={wrap}
          title={wrap ? "边界环绕：开（图案从对面回来）· W" : "边界环绕：关（边界外视为死）· W"}
        >
          <Repeat />
          <span className="hidden md:inline">环绕</span>
        </Button>
      </div>

      <div className="w-full max-w-[240px] flex-1 sm:w-auto">
        <Select value={placing ?? ""} onValueChange={(v) => setPlacing(v || null)}>
          <SelectTrigger className="h-8" aria-label="选择图案">
            <Layers className="h-4 w-4 text-muted-foreground" />
            <SelectValue placeholder="经典图案…" />
          </SelectTrigger>
          <SelectContent>
            {PATTERN_LIST.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                <span className="flex items-center gap-2">
                  <PatternThumb p={p} />
                  {p.name}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <label className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="hidden sm:inline">速度</span>
        <Slider
          className="w-24 sm:w-32"
          min={1}
          max={60}
          step={1}
          value={[speed]}
          onValueChange={(v) => setSpeed(v[0])}
          aria-label="速度"
        />
        <span className="w-4 tabular-nums text-right">{speed}</span>
      </label>

      <div className="ml-auto flex items-center gap-1">
        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setImportOpen(true)} aria-label="导入 RLE" title="粘贴 RLE 文本加载图案">
          <ClipboardPaste />
        </Button>
        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={copyRLE} aria-label="复制 RLE" title="复制当前画面为 RLE（可粘进 Golly 继续玩）">
          {copied ? <Check className="text-primary" /> : <Copy />}
        </Button>
        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setHelpOpen(true)} aria-label="帮助">
          <HelpCircle />
        </Button>
      </div>
    </header>
  );
}
