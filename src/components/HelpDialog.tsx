import * as React from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PATTERN_LIST } from "@/lib/patterns";
import { useLifeStore } from "@/store/useLifeStore";

const CONTROLS: Array<[string, string]> = [
  ["播放 / 暂停", "工具栏按钮，或按空格键"],
  ["单步 / 清空", "工具栏按钮，或 S / C"],
  ["绘制细胞", "在画布上点击或拖动（再点一次擦除）"],
  ["放置图案", "在「经典图案」下拉框中选择，然后点画布放置"],
  ["缩放", "滚轮 / 双指捏合（以光标为中心）/ 右下角按钮 / + 和 -"],
  ["平移", "右键拖动 / 双指移动（放大后）"],
  ["右键菜单", "在画布上单击右键：居中到这里 / 擦除 8×8 区域 / 放置当前图案"],
  ["导入 / 导出", "顶栏按钮：粘贴 RLE 加载图案 / 复制当前画面为 RLE"],
  ["适应窗口", "右下角缩放按钮，或按 0"],
  ["边界环绕", "工具栏「环绕」按钮，或按 W；开启后图案穿过边界从对面回来"],
];

const SHORTCUTS: Array<[string, string]> = [
  ["Space", "播放 / 暂停"],
  ["S", "单步"],
  ["C", "清空"],
  ["W", "边界环绕"],
  ["H", "打开本帮助"],
  ["+ / -", "放大 / 缩小"],
  ["0", "适应窗口"],
];

export function HelpDialog() {
  const open = useLifeStore((s) => s.helpOpen);
  const setOpen = useLifeStore((s) => s.setHelpOpen);
  const resetScene = useLifeStore((s) => s.resetScene);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Game of Life 帮助</DialogTitle>
          <DialogDescription>
            规则 B3/S23：活细胞有 2 或 3 个邻居则存活，否则死亡；死细胞恰好有 3 个邻居则诞生。
            细胞按年龄着色：新格亮绿，逐渐变暗蓝。
          </DialogDescription>
        </DialogHeader>

        <section className="space-y-1.5">
          <h3 className="text-sm font-semibold">操作</h3>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            {CONTROLS.map(([k, v]) => (
              <React.Fragment key={k}>
                <dt className="text-muted-foreground">{k}</dt>
                <dd>{v}</dd>
              </React.Fragment>
            ))}
          </dl>
        </section>

        <section className="space-y-1.5">
          <h3 className="text-sm font-semibold">经典图案</h3>
          <ul className="space-y-1 text-sm">
            {PATTERN_LIST.map((p) => (
              <li key={p.id} className="flex gap-2">
                <span className="shrink-0 font-medium">{p.name}</span>
                <span className="text-muted-foreground">{p.desc}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-1.5">
          <h3 className="text-sm font-semibold">快捷键</h3>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            {SHORTCUTS.map(([k, v]) => (
              <React.Fragment key={k}>
                <dt className="font-mono text-muted-foreground">{k}</dt>
                <dd>{v}</dd>
              </React.Fragment>
            ))}
          </dl>
        </section>

        <p className="text-xs text-muted-foreground">
          所有图案坐标均经模拟器行为验证（周期 / 平移 / 消亡代数，见 tests/）。
        </p>

        <div className="flex justify-end">
          <Button size="sm" variant="secondary" onClick={() => { resetScene(); setOpen(false); }}>
            重置演示场景
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
