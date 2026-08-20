import { describe, expect, it } from "vitest";
import { niceCeil, nextScaleMax } from "@/lib/scale";

describe("niceCeil", () => {
  it("取 1-2-5 漂亮数", () => {
    expect(niceCeil(1)).toBe(1);
    expect(niceCeil(2)).toBe(2);
    expect(niceCeil(3)).toBe(5);
    expect(niceCeil(5)).toBe(5);
    expect(niceCeil(7)).toBe(10);
    expect(niceCeil(120)).toBe(200);
    expect(niceCeil(400)).toBe(500);
    expect(niceCeil(1200)).toBe(2000);
    expect(niceCeil(2500)).toBe(5000);
  });

  it("非正数返回 1", () => {
    expect(niceCeil(0)).toBe(1);
    expect(niceCeil(-5)).toBe(1);
  });
});

describe("nextScaleMax 迟滞策略", () => {
  it("内容超出量程：立即放大到 nice 数", () => {
    expect(nextScaleMax(100, 150)).toBe(200);
    expect(nextScaleMax(100, 3500)).toBe(5000);
  });

  it("内容在冻结带 [量程/2, 量程]：量程不变（不逐帧抖）", () => {
    expect(nextScaleMax(1000, 999)).toBe(1000);
    expect(nextScaleMax(1000, 500)).toBe(1000); // 恰好一半：仍冻结
    expect(nextScaleMax(100, 60)).toBe(100);
  });

  it("内容跌破一半：一步降到 m×1.2 的 nice 数", () => {
    expect(nextScaleMax(1000, 400)).toBe(500); // niceCeil(480)=500
    expect(nextScaleMax(100, 49)).toBe(100); // niceCeil(58.8)=100（余量兜底，不超当前）
    expect(nextScaleMax(200, 10)).toBe(20); // niceCeil(12)=20
  });

  it("全灭时量程归 1（曲线贴底）", () => {
    expect(nextScaleMax(5000, 0)).toBe(1);
  });

  it("模拟 acorn 式增长再衰减：量程只跳变不抖动", () => {
    let scale = 10;
    // 缓慢增长 7 → 900
    let pop = 7;
    while (pop < 900) {
      pop = Math.min(900, Math.round(pop * 1.06) + 2);
      scale = nextScaleMax(scale, pop);
    }
    // 峰值保持 + 噪声（都在冻结带内）：量程应恒定
    const scaleAtPeak = scale;
    const peakScales: number[] = [];
    for (let i = 0; i < 30; i++) {
      const m = 850 + (i % 7) * 20; // 850..990 波动
      scale = nextScaleMax(scale, m);
      peakScales.push(scale);
    }
    expect(scaleAtPeak).toBe(niceCeil(900)); // 增长段已升到 1000
    expect(peakScales.every((v) => v === scaleAtPeak)).toBe(true); // 峰值段恒定，无抖动
    // 快速衰减到 3
    pop = 880;
    const decays: number[] = [];
    while (pop > 3) {
      pop = Math.max(3, Math.floor(pop * 0.92)); // floor 保证严格递减（round 会在 4 处卡死）
      scale = nextScaleMax(scale, pop);
      decays.push(scale);
    }
    // 冻结带内（峰值段）量程恒定（已在上文断言）
    // 衰减段量程单调不增
    for (let i = 1; i < decays.length; i++) {
      expect(decays[i]).toBeLessThanOrEqual(decays[i - 1]);
    }
  });
});
