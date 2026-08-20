# Game of Life（生命游戏）

Conway 生命游戏（规则 B3/S23）的单页应用：经典图案预设 + 手绘 + 缩放平移 + 变速模拟。

## 运行

```bash
npm install
npm run dev        # 开发：http://localhost:5173
npm test           # 单测（vitest）
npm run build      # 类型检查 + 产物构建
```

## 部署

推送到 `main` 即自动部署（`.github/workflows/deploy-pages.yml`：npm ci → 单测 → 构建 → deploy-pages）。
线上地址：<https://ff2301.github.io/game-of-life/>

## 功能

- **播放 / 暂停 / 单步 / 清空**（工具栏）
- **快捷键**：Space 播放/暂停 · S 单步 · C 清空 · W 边界环绕 · H 帮助 · ± 缩放 · 0 适应窗口
- **速度**：1–60 代/秒滑块
- **经典图案预设**（下拉选择 → 点画布放置，自动居中 + 边界钳制）：
  Glider、LWSS/MWSS/HWSS（c/2 飞船家族）、Pulsar、Pentadecathlon、Gosper 枪、双枪、Acorn、R-pentomino、Diehard
- **手绘**：点击/拖动画布绘制或擦除细胞
- **右键菜单**：画布上单击右键——居中到这里 / 擦除 8×8 区域 / 放置当前图案（右键拖动仍是平移）
- **缩放**：滚轮 / 双指捏合（锚定光标/捏合点，带偏移修正公式）/ 右下角按钮（适应窗口），状态栏显示百分比
- **平移**：右键拖动 / 双指移动
- **图案缩略图**：下拉框里每个图案带 canvas 小预览，不盲选
- **导入 / 导出 RLE**：顶栏按钮——粘贴 RLE 文本加载图案（居中放置）/ 复制当前画面为 RLE（粘进 Golly 继续玩）；解析器与序列化均有单测
- **边界环绕**（torus）：开关后图案穿过边界从对面回来，状态栏显示「环绕」标记
- **细胞年龄着色**：新格亮绿 → 老格深蓝（64 档预计算色带，按桶批量填充保证 60fps）
- **人口曲线**：状态栏 sparkline，实时显示最近 400 代的活细胞数；
  比例尺用迟滞策略（`lib/scale.ts`，有单测）：零点固定、超量程立即放大到 nice 数、
  跌破量程一半才降一档——消除零点跳变与逐帧抖动
- **导出 RLE**：顶栏复制按钮，当前画面 → 标准 RLE 文本（可粘进 Golly 继续玩；序列化有单测，glider 输出标准 `bo$2bo$3o!`）
- **帮助**：顶栏 ? 按钮打开对话框（操作 + 快捷键 + 图案列表 + 重置演示场景）
- **状态栏**：代数 / 活细胞数 / 缩放比例；放置图案与环绕状态提示
- **手势全局禁用**：滚轮用原生 non-passive 监听 preventDefault（React onWheel 是 passive 的，拦不住默认滚动）；移动端 viewport 禁页面级缩放 + body touch-action: manipulation

## 技术架构

```
src/
├── lib/
│   ├── engine.ts        # 纯函数元胞引擎（step 支持 torus 环绕；Grid 携带 age 年龄数组）
│   ├── patterns.ts      # 11 个经典图案的坐标数据（行为已验证）
│   ├── rle.ts           # RLE 序列化（当前画面 → 标准 RLE）与解析（标准 RLE → 图案）
│   └── utils.ts         # cn() 类名合并
├── store/
│   └── useLifeStore.ts  # zustand 全局状态（grid/gen/running/speed/zoom/wrap/fitSignal/…）
├── components/
│   ├── Board.tsx        # canvas 渲染（年龄着色）+ 指针交互（绘制/锚定缩放/平移/右键菜单）
│   ├── Toolbar.tsx      # 顶栏（播放控制/环绕开关/预设选择含缩略图/速度/导入导出/帮助）
│   ├── StatusBar.tsx    # 底栏状态（含人口 sparkline）
│   ├── HelpDialog.tsx   # 帮助对话框
│   ├── ImportDialog.tsx # 导入 RLE 对话框
│   └── ui/              # shadcn 风格基础组件（button/select/slider/dialog，基于 Radix）
├── hooks/
│   ├── useLifeLoop.ts   # 模拟循环（按 speed 定时 tick）
│   └── useKeyboardShortcuts.ts  # 全局快捷键
└── App.tsx / main.tsx
tests/
├── engine.test.ts       # 引擎单测（blinker/边界/不可变性/torus 环绕/年龄）
├── patterns.test.ts     # 图案行为验证（见下）
└── rle.test.ts          # RLE 序列化 + 解析（标准形式/行尾省略/空网格/往返）
```

tests 还有 `store.test.ts`（eraseArea 区域精确性 / loadRLE 居中放置与拒错）。

**技术栈**：Vite + React 19 + TypeScript(strict) + Tailwind CSS + Radix UI + zustand + vitest。
数据流单向：UI 事件 → store action → 状态更新 → 订阅组件重渲染；引擎/图案为纯函数模块，不依赖 React。

## 图案数据验证（关键）

所有图案坐标**不是抄的，是用模拟器行为验证过的**（`tests/patterns.test.ts` 即断言）：

| 图案 | 验证内容 | 结果 |
|---|---|---|
| Glider | 4 代精确平移 (1,1) | c/4 斜向 ✓ |
| LWSS / MWSS / HWSS | 4 代精确平移 (2,0)，与 LifeWiki 官方 rle 文件逐格一致（朝右镜像版） | c/2、period 4 mod 2 ✓ |
| Pulsar | 3 代精确复原（各相 48/56/72 格） | period 3 ✓ |
| Pentadecathlon | 15 代精确复原 | period 15 ✓ |
| Gosper 枪 | 60 代后枪体 36 格完整无杂散，飞行带恰好 1 颗滑翔机 | 30 代/颗 ✓ |
| Diehard | 第 129 代存活、第 130 代全灭（大网格避免边界干扰） | 130 代 ✓ |
| Acorn / R-pentomino | 100 代后仍活跃 | ✓ |

**踩过的坑**（都靠跑模拟发现，不是靠记忆）：

1. **LWSS 是 c/2 不是 c/4**——早期凭记忆写的测试断言（4 代平移 1 格）失败，
   查 LifeWiki infobox 确认 Speed = c/2 (2c/4, period 4 mod 2)，官方 RLE
   `bo2bo$o4b$o3bo$4o!` 与本页坐标逐格一致。
2. **Pulsar 转录易错一行**：13 行布局中第 11 行是空行，漏掉会让它退化成 6 代周期。
3. **Diehard 网格要够大**：小网格边界会截断它的演化，130 代就“死不了”（残留稳定物）。
4. **Gosper 枪第 30 代时第 2 颗滑翔机还在枪口成形**（右侧 9 格而非 5 格），
   是正常现象，断言要按“飞行带 + 枪口”分别验证。

来源：LifeWiki（conwaylife.com）官方页面 / 官方 `.rle` 文件（经 Wayback Machine 取回）。
