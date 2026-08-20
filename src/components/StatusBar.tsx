import { countAlive } from "@/lib/engine";
import { PATTERNS } from "@/lib/patterns";
import { useLifeStore } from "@/store/useLifeStore";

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
