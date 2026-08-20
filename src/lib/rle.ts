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

export interface ParsedPattern {
  w: number;
  h: number;
  /** [row, col] */
  cells: Array<[number, number]>;
}

/**
 * 解析标准 RLE 文本为图案（仅认 B3/S23 的 o/b 语义，头部 x/y 可选，
 * 注释行 # 忽略，行尾空格隐式补齐，! 可有可无）。
 * 非法输入抛 Error。
 */
export function parseRLE(text: string): ParsedPattern {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/#.*$/, "").trim())
    .filter(Boolean);

  let headerW = 0;
  let bodyStart = 0;
  if (lines.length && /^x\s*=/i.test(lines[0])) {
    const xm = lines[0].match(/x\s*=\s*(\d+)/);
    const ym = lines[0].match(/y\s*=\s*(\d+)/);
    if (xm) headerW = parseInt(xm[1], 10);
    bodyStart = 1;
  }

  const body = lines.slice(bodyStart).join("");
  if (!body.replace(/!$/, "")) throw new Error("RLE 中没有图案数据");

  // 逐字符解码为行字符串（o=活，b=死）
  const rowStrs: string[] = [];
  let cur = "";
  let i = 0;
  while (i < body.length) {
    const ch = body[i];
    if (ch === "!") break;
    if (ch === "$") {
      rowStrs.push(cur);
      cur = "";
      i++;
      continue;
    }
    if (ch === "o" || ch === "b") {
      cur += ch;
      i++;
      continue;
    }
    if (/[0-9]/.test(ch)) {
      let num = "";
      while (i < body.length && /[0-9]/.test(body[i])) {
        num += body[i];
        i++;
      }
      if (i >= body.length) throw new Error("RLE 以数字结尾");
      const n = parseInt(num, 10);
      if (n <= 0) throw new Error("RLE 数量必须为正数");
      const t = body[i];
      if (t === "o" || t === "b") {
        cur += t.repeat(n);
        i++;
      } else if (t === "$") {
        rowStrs.push(cur + "b".repeat(n));
        cur = "";
        i++;
      } else {
        throw new Error(`RLE 非法序列: ${num}${t}`);
      }
      continue;
    }
    throw new Error(`RLE 非法字符: ${ch}`);
  }
  rowStrs.push(cur);

  let maxLen = 0;
  for (const rs of rowStrs) if (rs.length > maxLen) maxLen = rs.length;

  const cells: Array<[number, number]> = [];
  rowStrs.forEach((rs, y) => {
    for (let x = 0; x < rs.length; x++) if (rs[x] === "o") cells.push([y, x]);
  });
  if (!cells.length) throw new Error("RLE 图案为空");

  return { w: Math.max(headerW, maxLen), h: rowStrs.length, cells };
}
