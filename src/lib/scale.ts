/**
 * sparkline 比例尺策略（纯函数，可单测）。
 *
 * 解决问题：对窗口 min/max 逐帧重拟合会导致
 * - 零点跳变（min 跟着内容走）
 * - 比例尺不稳定（一个尖峰把整条曲线压扁）
 *
 * 策略：
 * - 零点固定为 0（人口非负）
 * - max 用迟滞：内容超出 → 立即放大到 nice 数；
 *   内容跌破当前量程一半 → 一步降到内容 ×1.2 的 nice 数；
 *   介于 [量程/2, 量程] 之间 → 冻结（不缩不放，无逐帧抖动）
 */

/** 向上取到 nice 数：1, 2, 5, 10, 20, 50, 100, ... */
export function niceCeil(x: number): number {
  if (x <= 0) return 1;
  const exp = Math.floor(Math.log10(x));
  const base = Math.pow(10, exp);
  const m = x / base;
  const nice = m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10;
  return nice * base;
}

/**
 * 给定当前量程与窗口最大值，算出下一步量程。
 * @param cur 当前量程（≥1）
 * @param m 窗口内最大值
 */
export function nextScaleMax(cur: number, m: number): number {
  if (m <= 0) return 1;
  if (m > cur) return niceCeil(m); // 立即放大
  if (m < cur / 2) return niceCeil(m * 1.2); // 跌破一半：一步降（留 20% 余量）
  return cur; // 冻结带
}
