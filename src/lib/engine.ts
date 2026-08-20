/**
 * 元胞引擎 —— 纯函数，不依赖 React / DOM，可独立单测。
 * 规则：B3/S23（Conway 生命游戏）
 *
 * Grid 携带 age（连续存活代数）：新生 = 1，每存活一代 +1，死亡归 0，
 * 用于渲染端的年龄着色。
 */

export interface Grid {
  w: number;
  h: number;
  /** 行优先，1 = 活细胞 */
  cells: Uint8Array;
  /** 连续存活代数（0 = 死） */
  age: Uint16Array;
}

export function createGrid(w: number, h: number, init?: Grid): Grid {
  return {
    w,
    h,
    cells: init ? init.cells.slice() : new Uint8Array(w * h),
    age: init ? init.age.slice() : new Uint16Array(w * h),
  };
}

export function cellAt(grid: Grid, x: number, y: number): boolean {
  if (x < 0 || x >= grid.w || y < 0 || y >= grid.h) return false;
  return grid.cells[y * grid.w + x] === 1;
}

/**
 * 推进一代（返回新网格，不可变）。
 * @param wrap true = 边界环绕（torus），false = 边界外视为死
 */
export function step(grid: Grid, wrap = false): Grid {
  const { w, h, cells, age } = grid;
  const next = new Uint8Array(w * h);
  const nextAge = new Uint16Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        if (!wrap && (y + dy < 0 || y + dy >= h)) continue;
        const ny = wrap ? (y + dy + h) % h : y + dy;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          if (!wrap && (x + dx < 0 || x + dx >= w)) continue;
          const nx = wrap ? (x + dx + w) % w : x + dx;
          n += cells[ny * w + nx];
        }
      }
      const alive = cells[y * w + x] === 1;
      const v = alive ? (n === 2 || n === 3 ? 1 : 0) : n === 3 ? 1 : 0;
      next[y * w + x] = v;
      if (v) {
        const a = age[y * w + x];
        nextAge[y * w + x] = a >= 255 ? 255 : a + 1;
      }
    }
  }
  return { w, h, cells: next, age: nextAge };
}

export function countAlive(grid: Grid): number {
  let n = 0;
  for (let i = 0; i < grid.cells.length; i++) n += grid.cells[i];
  return n;
}

/** 设置一个细胞（返回新网格） */
export function paint(grid: Grid, x: number, y: number, value: 0 | 1): Grid {
  if (x < 0 || x >= grid.w || y < 0 || y >= grid.h) return grid;
  const cells = grid.cells.slice();
  const age = grid.age.slice();
  const i = y * grid.w + x;
  cells[i] = value;
  age[i] = value ? 1 : 0;
  return { w: grid.w, h: grid.h, cells, age };
}

/**
 * 放置图案（返回新网格）。被放置的细胞年龄重置为 1。
 * @param cells 相对坐标 [row, col]
 * @param ox 放置原点列（图案 col 0 所在列）
 * @param oy 放置原点行
 */
export function applyPattern(
  grid: Grid,
  cells: ReadonlyArray<readonly [number, number]>,
  ox: number,
  oy: number,
): Grid {
  const out = grid.cells.slice();
  const age = grid.age.slice();
  for (const [r, c] of cells) {
    const x = ox + c;
    const y = oy + r;
    if (x >= 0 && x < grid.w && y >= 0 && y < grid.h) {
      const i = y * grid.w + x;
      out[i] = 1;
      age[i] = 1;
    }
  }
  return { w: grid.w, h: grid.h, cells: out, age };
}
