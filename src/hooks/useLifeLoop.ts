import { useEffect } from "react";
import { useLifeStore } from "@/store/useLifeStore";

/**
 * 模拟循环：running 时按 speed（代/秒）定时调用 store.tick()。
 * 用 getState() 调用，避免 interval 闭包捕获过期状态。
 */
export function useLifeLoop() {
  const running = useLifeStore((s) => s.running);
  const speed = useLifeStore((s) => s.speed);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      useLifeStore.getState().tick();
    }, 1000 / speed);
    return () => clearInterval(id);
  }, [running, speed]);
}
