import type { Grid } from "./engine";

/**
 * 序列化为标准 RLE（rule = B3/S23）。
 * 尾部全空行裁掉；数字 1 省略；空网格输出单行 `!`。
 */
export function toRLE(grid: Grid): string {
  const { w, h, cells } = grid;
  let last = -1;
  for (let y = h - 1; y >= 0; y--) {
    for (let x = 0; x < w; x++) {
      if (cells[y * w + x]) {
        last = y;
        break;
      }
    }
    if (last >= 0) break;
  }
  if (last < 0) return `x = ${w}, y = 1, rule = B3/S23\n!`;

  const rows: string[] = [];
  for (let y = 0; y <= last; y++) {
    // 行尾空格省略（RLE 惯例）：只编码到该行最后一个活格
    let xEnd = -1;
    for (let x = w - 1; x >= 0; x--) {
      if (cells[y * w + x]) {
        xEnd = x;
        break;
      }
    }
    if (xEnd < 0) {
      rows.push("");
      continue;
    }
    let out = "";
    let x = 0;
    while (x <= xEnd) {
      const v = cells[y * w + x];
      let n = 1;
      while (x + n <= xEnd && cells[y * w + x + n] === v) n++;
      out += v ? (n === 1 ? "o" : n + "o") : (n === 1 ? "b" : n + "b");
      x += n;
    }
    rows.push(out);
  }
  return `x = ${w}, y = ${last + 1}, rule = B3/S23\n${rows.join("$")}!`;
}
