import { describe, expect, it } from "vitest";
import { applyPattern, createGrid, paint } from "@/lib/engine";
import { toRLE, parseRLE } from "@/lib/rle";

describe("toRLE", () => {
  it("glider 输出标准 RLE：bo$2bo$3o!", () => {
    const g = applyPattern(createGrid(3, 3), [[0, 1], [1, 2], [2, 0], [2, 1], [2, 2]], 0, 0);
    expect(toRLE(g)).toBe("x = 3, y = 3, rule = B3/S23\nbo$2bo$3o!");
  });

  it("blinker 输出 3o!", () => {
    const g = applyPattern(createGrid(3, 1), [[0, 0], [0, 1], [0, 2]], 0, 0);
    expect(toRLE(g)).toBe("x = 3, y = 1, rule = B3/S23\n3o!");
  });

  it("尾部空行被裁掉（y 跟随），行尾空格省略", () => {
    const g = applyPattern(createGrid(5, 10), [[0, 2]], 0, 0); // 只有第 0 行有细胞，位于 col 2
    expect(toRLE(g)).toBe("x = 5, y = 1, rule = B3/S23\n2bo!");
  });

  it("长连排输出数字（1 省略），行尾 b 省略", () => {
    let g = createGrid(8, 1);
    g = paint(g, 0, 0, 1);
    g = paint(g, 5, 0, 1);
    expect(toRLE(g)).toBe("x = 8, y = 1, rule = B3/S23\no4bo!");
  });

  it("空网格输出 !", () => {
    expect(toRLE(createGrid(10, 10))).toBe("x = 10, y = 1, rule = B3/S23\n!");
  });

  it("parseRLE：glider 标准 RLE → 5 格", () => {
    const p = parseRLE("bo$2bo$3o!");
    expect(p.w).toBe(3);
    expect(p.h).toBe(3);
    expect(p.cells.sort()).toEqual([[0, 1], [1, 2], [2, 0], [2, 1], [2, 2]].sort());
  });

  it("parseRLE：LWSS 官方 RLE → 9 格 5×4", () => {
    const p = parseRLE("bo2bo$o4b$o3bo$4o!");
    expect(p.w).toBe(5);
    expect(p.h).toBe(4);
    expect(p.cells.length).toBe(9);
  });

  it("parseRLE：头部 + 注释 + 跨行数字 + 无结尾 !", () => {
    const p = parseRLE("#N glider\nx = 5, y = 2, rule = B3/S23\nb2o$2b3o");
    // 行0 = b+2o = "boo"（活格 col1,2）；行1 = 2b+3o = "bbooo"（活格 col2,3,4）
    expect(p.cells).toEqual([[0, 1], [0, 2], [1, 2], [1, 3], [1, 4]]);
    expect(p.w).toBe(5);
    expect(p.h).toBe(2);
  });

  it("parseRLE：行尾空格隐式补齐（短行）", () => {
    const p = parseRLE("2o$o!");
    expect(p.cells).toEqual([[0, 0], [0, 1], [1, 0]]);
  });

  it("parseRLE：非法输入报错", () => {
    expect(() => parseRLE("to!")).toThrow();
    expect(() => parseRLE("")).toThrow();
    expect(() => parseRLE("#N 只有注释\nx = 3, y = 3, rule = B3/S23\n!")).toThrow();
  });

  it("往返：toRLE(glider) → parseRLE 还原", () => {
    const g = applyPattern(createGrid(3, 3), [[0, 1], [1, 2], [2, 0], [2, 1], [2, 2]], 0, 0);
    const p = parseRLE(toRLE(g));
    expect(p.cells.sort()).toEqual([[0, 1], [1, 2], [2, 0], [2, 1], [2, 2]].sort());
  });
});
