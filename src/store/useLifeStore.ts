import { create } from "zustand";
import {
  type Grid,
  applyPattern,
  cellAt,
  countAlive,
  createGrid,
  paint,
  step,
} from "@/lib/engine";
import { parseRLE } from "@/lib/rle";
import { nextScaleMax } from "@/lib/scale";
import { GRID_H, GRID_W, PATTERNS } from "@/lib/patterns";

export const ZOOM_MIN = 2;
export const ZOOM_MAX = 32;
export const ZOOM_DEFAULT = 8;

const clampZoom = (z: number) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));

const HISTORY_CAP = 400;

/** 推进一代并记录人口历史（含 sparkline 量程的迟滞更新） */
function advance(s: LifeState): Pick<LifeState, "grid" | "gen" | "history" | "scaleMax"> {
  const grid = step(s.grid, s.wrap);
  const pop = countAlive(grid);
  const history = s.history.concat(pop);
  const capped = history.length > HISTORY_CAP ? history.slice(-HISTORY_CAP) : history;
  let m = 0;
  for (const v of capped) if (v > m) m = v;
  return {
    grid,
    gen: s.gen + 1,
    history: capped,
    scaleMax: nextScaleMax(s.scaleMax, m),
  };
}

function initialGrid(): Grid {
  let g = createGrid(GRID_W, GRID_H);
  // 初始演示场景：滑翔机 + 脉冲星 + 滑翔机枪
  g = applyPattern(g, PATTERNS.glider.cells, GRID_W - 25, 10);
  g = applyPattern(g, PATTERNS.pulsar.cells, 60, 8);
  g = applyPattern(g, PATTERNS.gosper.cells, 10, 12);
  return g;
}

interface LifeState {
  grid: Grid;
  gen: number;
  running: boolean;
  /** 代/秒 */
  speed: number;
  /** 每格像素 */
  zoom: number;
  /** 边界环绕（torus） */
  wrap: boolean;
  /** 当前选中的待放置图案 id */
  placing: string | null;
  helpOpen: boolean;
  /** 导入 RLE 对话框 */
  importOpen: boolean;
  /** 自增信号：Board 监听到变化时执行“适应窗口” */
  fitSignal: number;
  /** 最近几代的活细胞数（用于状态栏 sparkline） */
  history: number[];
  /** sparkline 当前 y 轴量程（迟滞策略，见 lib/scale.ts） */
  scaleMax: number;

  tick: () => void;
  stepOnce: () => void;
  setRunning: (b: boolean) => void;
  toggleRunning: () => void;
  setSpeed: (n: number) => void;
  setZoom: (z: number) => void;
  toggleWrap: () => void;
  clear: () => void;
  setPlacing: (id: string | null) => void;
  /** 在 (cx, cy) 放置图案（自动居中 + 边界钳制） */
  placePatternAt: (cx: number, cy: number) => void;
  paintCell: (cx: number, cy: number, value: 0 | 1) => void;
  setHelpOpen: (b: boolean) => void;
  setImportOpen: (b: boolean) => void;
  /** 解析 RLE 文本并居中放置；成功返回加载的格数 */
  loadRLE: (text: string) => { ok: boolean; cells?: number; error?: string };
  /** 擦除以 (cx, cy) 为中心 size×size 区域 */
  eraseArea: (cx: number, cy: number, size?: number) => void;
  resetScene: () => void;
  requestFit: () => void;
}

export const useLifeStore = create<LifeState>((set, get) => ({
  grid: initialGrid(),
  gen: 0,
  running: false,
  speed: 15,
  zoom: ZOOM_DEFAULT,
  wrap: false,
  placing: null,
  helpOpen: false,
  importOpen: false,
  fitSignal: 1,
  history: [],
  scaleMax: 10,

  tick: () => set(advance),
  stepOnce: () => {
    if (get().running) set({ running: false });
    set(advance);
  },
  setRunning: (b) => set({ running: b }),
  toggleRunning: () => set((s) => ({ running: !s.running })),
  setSpeed: (n) => set({ speed: n }),
  setZoom: (z) => set({ zoom: clampZoom(z) }),
  toggleWrap: () => set((s) => ({ wrap: !s.wrap })),
  clear: () =>
    set((s) => ({
      grid: createGrid(s.grid.w, s.grid.h),
      gen: 0,
      running: false,
      placing: null,
      history: [],
      scaleMax: 10,
    })),
  setPlacing: (id) => set({ placing: id }),

  placePatternAt: (cx, cy) => {
    const { placing, grid } = get();
    if (!placing) return;
    const p = PATTERNS[placing];
    if (!p) return;
    const ox = Math.min(Math.max(cx - Math.floor(p.w / 2), 0), grid.w - p.w);
    const oy = Math.min(Math.max(cy - Math.floor(p.h / 2), 0), grid.h - p.h);
    set((s) => ({
      grid: applyPattern(s.grid, p.cells, ox, oy),
      placing: null,
    }));
  },

  paintCell: (cx, cy, value) =>
    set((s) => {
      if (cellAt(s.grid, cx, cy) === (value === 1)) return s;
      return { grid: paint(s.grid, cx, cy, value) };
    }),

  setHelpOpen: (b) => set({ helpOpen: b }),
  setImportOpen: (b) => set({ importOpen: b }),

  loadRLE: (text) => {
    try {
      const p = parseRLE(text);
      const { grid } = get();
      const ox = Math.min(Math.max(Math.floor((grid.w - p.w) / 2), 0), grid.w - p.w);
      const oy = Math.min(Math.max(Math.floor((grid.h - p.h) / 2), 0), grid.h - p.h);
      set((s) => ({ grid: applyPattern(s.grid, p.cells, ox, oy) }));
      return { ok: true, cells: p.cells.length };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  },

  eraseArea: (cx, cy, size = 8) =>
    set((s) => {
      const { w, h } = s.grid;
      const half = Math.floor(size / 2);
      const x0 = Math.max(0, cx - half);
      const y0 = Math.max(0, cy - half);
      const x1 = Math.min(w, cx + size - half);
      const y1 = Math.min(h, cy + size - half);
      const cells = s.grid.cells.slice();
      const age = s.grid.age.slice();
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
          cells[y * w + x] = 0;
          age[y * w + x] = 0;
        }
      return { grid: { w, h, cells, age } };
    }),

  resetScene: () => set({ grid: initialGrid(), gen: 0, running: false, placing: null, history: [], scaleMax: 10 }),

  requestFit: () => set((s) => ({ fitSignal: s.fitSignal + 1 })),
}));
