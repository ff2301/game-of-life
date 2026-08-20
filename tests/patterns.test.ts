import { describe, expect, it } from "vitest";
import {
  applyPattern,
  cellAt,
  countAlive,
  createGrid,
  step,
  type Grid,
} from "@/lib/engine";
import { PATTERNS } from "@/lib/patterns";

/** 放置图案并演化 n 代 */
function run(id: string, gens: number, w: number, h: number, ox: number, oy: number): Grid {
  const p = PATTERNS[id];
  let g: Grid = applyPattern(createGrid(w, h), p.cells, ox, oy);
  for (let i = 0; i < gens; i++) g = step(g);
  return g;
}

function aliveSet(g: Grid): Set<string> {
  const s = new Set<string>();
  for (let y = 0; y < g.h; y++)
    for (let x = 0; x < g.w; x++) if (cellAt(g, x, y)) s.add(`${x},${y}`);
  return s;
}

/** 检查 g 是否等于 pattern 平移 (dx,dy) 后的集合 */
function isTranslationOf(g: Grid, id: string, ox: number, oy: number, dx: number, dy: number): boolean {
  const want = new Set(PATTERNS[id].cells.map(([r, c]) => `${ox + c + dx},${oy + r + dy}`));
  const got = aliveSet(g);
  return want.size === got.size && [...want].every((k) => got.has(k));
}

describe("patterns 行为验证", () => {
  it("glider：4 代平移 (1,1)", () => {
    const g = run("glider", 4, 40, 40, 15, 15);
    expect(isTranslationOf(g, "glider", 15, 15, 1, 1)).toBe(true);
  });

  it("lwss：4 代平移 (2,0)（c/2，period 4 mod 2）", () => {
    const g = run("lwss", 4, 40, 40, 10, 15);
    expect(isTranslationOf(g, "lwss", 10, 15, 2, 0)).toBe(true);
  });

  it("mwss：11 格，4 代平移 (2,0)", () => {
    const g = run("mwss", 4, 40, 40, 10, 15);
    expect(countAlive(g)).toBe(11);
    expect(isTranslationOf(g, "mwss", 10, 15, 2, 0)).toBe(true);
  });

  it("hwss：13 格，4 代平移 (2,0)", () => {
    const g = run("hwss", 4, 40, 40, 10, 15);
    expect(countAlive(g)).toBe(13);
    expect(isTranslationOf(g, "hwss", 10, 15, 2, 0)).toBe(true);
  });

  it("pulsar：3 代精确复原", () => {
    const g0 = applyPattern(createGrid(40, 40), PATTERNS.pulsar.cells, 15, 15);
    const g = run("pulsar", 3, 40, 40, 15, 15);
    expect(aliveSet(g).toString()).toBe(aliveSet(g0).toString());
    expect(countAlive(g0)).toBe(48);
  });

  it("pentadecathlon：15 代精确复原", () => {
    const g0 = applyPattern(createGrid(40, 40), PATTERNS.pentadecathlon.cells, 15, 15);
    const g = run("pentadecathlon", 15, 40, 40, 15, 15);
    expect(aliveSet(g).toString()).toBe(aliveSet(g0).toString());
  });

  it("diehard：第 129 代存活，第 130 代全灭（大网格避免边界干扰）", () => {
    let g = applyPattern(createGrid(60, 40), PATTERNS.diehard.cells, 20, 10);
    for (let i = 0; i < 129; i++) g = step(g);
    expect(countAlive(g)).toBeGreaterThan(0);
    g = step(g);
    expect(countAlive(g)).toBe(0);
  });

  it("acorn：演化 100 代仍然活跃", () => {
    const g = run("acorn", 100, 80, 60, 20, 20);
    expect(countAlive(g)).toBeGreaterThan(20);
  });

  it("rpentomino：演化 100 代仍然活跃", () => {
    const g = run("rpentomino", 100, 80, 60, 20, 20);
    expect(countAlive(g)).toBeGreaterThan(20);
  });

  it("gosper：60 代后枪体完整，且右侧出现滑翔机", () => {
    const p = PATTERNS.gosper;
    const ox = 20, oy = 10;
    const g0 = applyPattern(createGrid(100, 60), p.cells, ox, oy);
    const g = run("gosper", 60, 100, 60, ox, oy);

    // 枪体（9×36 包围盒）内：原始 36 格全部存活
    for (const [r, c] of p.cells) {
      expect(cellAt(g, ox + c, oy + r), `gun cell (${r},${c}) missing`).toBe(true);
    }
    // 包围盒内无多余细胞
    let extra = 0;
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++)
        if (cellAt(g, ox + x, oy + y)) extra++;
    expect(extra).toBe(p.cells.length);

    // 枪体右侧：第 1 颗滑翔机在飞（上方飞行带恰好 5 格），
    // 第 2 颗正在枪口成形（共 9 格 = 5 + 4）
    let band = 0, right = 0;
    for (let y = oy; y < oy + 8 && y < 60; y++)
      for (let x = ox + p.w + 1; x < 100; x++)
        if (cellAt(g, x, y)) band++;
    for (let y = oy; y < oy + p.h + 4 && y < 60; y++)
      for (let x = ox + p.w + 1; x < 100; x++)
        if (cellAt(g, x, y)) right++;
    expect(band).toBe(5);
    expect(right).toBe(9);
  });
});
