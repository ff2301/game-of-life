import { describe, expect, it } from "vitest";
import { applyPattern, createGrid, paint } from "@/lib/engine";
import { toRLE } from "@/lib/rle";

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
});
