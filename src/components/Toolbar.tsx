import * as React from "react";
import { Pause, Play, Trash2, StepForward, HelpCircle, Layers, Repeat, Copy, Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { PATTERN_LIST } from "@/lib/patterns";
import { toRLE } from "@/lib/rle";
import { useLifeStore } from "@/store/useLifeStore";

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
                {p.name}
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
