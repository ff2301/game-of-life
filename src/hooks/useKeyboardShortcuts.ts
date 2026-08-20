import { useEffect } from "react";
import { useLifeStore } from "@/store/useLifeStore";

/**
 * 全局快捷键：
 * Space 播放/暂停 · S 单步 · C 清空 · W 边界环绕 · H 帮助
 * + / - 缩放 · 0 适应窗口
 */
export function useKeyboardShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const s = useLifeStore.getState();
      switch (e.key) {
        case " ":
          e.preventDefault();
          s.toggleRunning();
          break;
        case "s":
        case "S":
          s.stepOnce();
          break;
        case "c":
        case "C":
          s.clear();
          break;
        case "w":
        case "W":
          s.toggleWrap();
          break;
        case "h":
        case "H":
          s.setHelpOpen(!s.helpOpen);
          break;
        case "+":
        case "=":
          s.setZoom(s.zoom * 1.4);
          break;
        case "-":
        case "_":
          s.setZoom(s.zoom / 1.4);
          break;
        case "0":
          s.requestFit();
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
