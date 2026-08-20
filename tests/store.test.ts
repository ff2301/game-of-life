import { describe, expect, it } from "vitest";
import { cellAt, countAlive } from "@/lib/engine";
import { useLifeStore } from "@/store/useLifeStore";

describe("store 动作", () => {
  it("eraseArea 只擦 8×8 区域", () => {
    const s = useLifeStore.getState();
    s.clear();
    let st = useLifeStore.getState();
    for (let y = 45; y < 50; y++) for (let x = 75; x < 95; x++) st.paintCell(x, y, 1);
    expect(countAlive(useLifeStore.getState().grid)).toBe(100);
    useLifeStore.getState().eraseArea(85, 47, 8); // 擦 x81..88, y43..50
    const g = useLifeStore.getState().grid;
    // 块中 x81..88 ∩ y45..49 = 8×5 = 40 格被擦
    expect(countAlive(g)).toBe(60);
    expect(cellAt(g, 80, 47)).toBe(true); // 区域外幸存
    expect(cellAt(g, 81, 47)).toBe(false); // 区域内被擦
  });

  it("loadRLE 居中放置 glider（5 格）", () => {
    useLifeStore.getState().clear();
    const r = useLifeStore.getState().loadRLE("bo$2bo$3o!");
    expect(r.ok).toBe(true);
    expect(r.cells).toBe(5);
    const g = useLifeStore.getState().grid;
    // 160×100 居中：ox = floor((160-3)/2) = 78, oy = floor((100-3)/2) = 48
    expect(cellAt(g, 78 + 1, 48 + 0)).toBe(true);
    expect(cellAt(g, 78 + 2, 48 + 1)).toBe(true);
    expect(countAlive(g)).toBe(5);
  });

  it("loadRLE 拒绝非法输入", () => {
    useLifeStore.getState().clear();
    const r = useLifeStore.getState().loadRLE("nope!");
    expect(r.ok).toBe(false);
    expect(r.error).toBeTruthy();
    expect(countAlive(useLifeStore.getState().grid)).toBe(0);
  });
});
