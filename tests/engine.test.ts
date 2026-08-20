import { describe, expect, it } from "vitest";
import {
  applyPattern,
  cellAt,
  countAlive,
  createGrid,
  paint,
  step,
  type Grid,
} from "@/lib/engine";

const W = 40;
const H = 40;

/** 把 [row,col] 集合画进网格 */
function place(cells: ReadonlyArray<readonly [number, number]>, ox = 15, oy = 15): Grid {
  return applyPattern(createGrid(W, H), cells, ox, oy);
}

/** 收集活格绝对坐标集合 */
function aliveSet(g: Grid): Set<string> {
  const s = new Set<string>();
  for (let y = 0; y < g.h; y++)
    for (let x = 0; x < g.w; x++) if (cellAt(g, x, y)) s.add(`${x},${y}`);
  return s;
}

describe("engine", () => {
  it("countAlive 统计活细胞", () => {
    let g = createGrid(10, 10);
    g = paint(g, 0, 0, 1);
    g = paint(g, 5, 5, 1);
    expect(countAlive(g)).toBe(2);
  });

  it("paint 不可变：不修改原网格", () => {
    const g = createGrid(10, 10);
    const g2 = paint(g, 3, 4, 1);
    expect(g.cells.every((v) => v === 0)).toBe(true);
    expect(countAlive(g2)).toBe(1);
  });

  it("blinker 周期 2", () => {
    const g = place([[0, 1], [0, 2], [0, 3]]);
    const g1 = step(g);
    const g2 = step(g1);
    expect(aliveSet(g2).toString()).toBe(aliveSet(g).toString());
    // 第一代应竖直（中心在 17,15）
    expect(cellAt(g1, 17, 14)).toBe(true);
    expect(cellAt(g1, 17, 15)).toBe(true);
    expect(cellAt(g1, 17, 16)).toBe(true);
  });

  it("孤立细胞死亡，3 邻居死格诞生", () => {
    let g = createGrid(10, 10);
    g = paint(g, 1, 1, 1); // 孤立
    g = step(g);
    expect(countAlive(g)).toBe(0);

    g = createGrid(10, 10);
    g = paint(g, 1, 1, 1);
    g = paint(g, 1, 2, 1);
    g = paint(g, 1, 3, 1);
    g = step(g);
    expect(cellAt(g, 1, 2)).toBe(true); // 中间存活
  });

  it("applyPattern 越界安全（不抛错、越界格被钳制丢弃）", () => {
    const g = applyPattern(createGrid(5, 5), [[0, 0], [0, 4]], 3, 3); // 第二格 x=7 越界
    expect(countAlive(g)).toBe(1);
    expect(cellAt(g, 3, 3)).toBe(true);
    expect(cellAt(g, 4, 4)).toBe(false);
  });

  it("边界环绕：glider 飞出右边/下边后从对面回来", () => {
    const glider: Array<[number, number]> = [[0, 1], [1, 2], [2, 0], [2, 1], [2, 2]];
    let g = applyPattern(createGrid(20, 20), glider, 15, 15);
    for (let i = 0; i < 16; i++) g = step(g, true); // 16 代 = 平移 (4,4)，越过右/下边界
    const got = aliveSet(g);
    // (16+4,15+4)=(20,19)→(0,19) 等，按 torus 取模后的期望位置
    const want = new Set(
      glider.map(([r, c]) => `${(15 + c + 4) % 20},${(15 + r + 4) % 20}`),
    );
    expect(got.toString()).toBe(want.toString());
    // 对照：不环绕时同位置会留在边界附近而不是绕过来
    let g2 = applyPattern(createGrid(20, 20), glider, 15, 15);
    for (let i = 0; i < 16; i++) g2 = step(g2);
    expect(aliveSet(g2).has("0,19")).toBe(false);
  });

  it("age：放置为 1，存活累加，死亡归零，blink 两代后中间格 3 端格 1", () => {
    let g = createGrid(10, 10);
    g = paint(g, 3, 3, 1);
    expect(g.age[3 * 10 + 3]).toBe(1);
    g = step(g); // 孤立细胞死亡
    expect(g.cells[3 * 10 + 3]).toBe(0);
    expect(g.age[3 * 10 + 3]).toBe(0);

    let b = place([[0, 1], [0, 2], [0, 3]]); // 水平 blinker，中心在 (17,15)
    b = step(b);
    b = step(b);
    // 两代后复原：中心两代都活着 → age 3；两端第一代死了 → age 1
    expect(b.age[15 * W + 17]).toBe(3);
    expect(b.age[15 * W + 16]).toBe(1);
    expect(b.age[15 * W + 18]).toBe(1);
  });
});
