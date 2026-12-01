# 动画规格说明（ANIMATION_SPEC）· LeetCode 75 颜色分类

> 对应验收项 AC-023。实现前填写，验收时逐条核对。
> 方法论：`references/08-animation-motion-design.md`；布局：`references/09-layout-visual-design.md`。

## 1. 本题结构与焦点

| 项目 | 内容 |
| --- | --- |
| 主数据结构 | 数组 `nums`（长度 1–300，元素只能是 0/1/2） |
| 辅助结构 | 无栈/队列；用「区域底带」表达 0 区 / 1 区 / 2 区 / 待处理区的边界 |
| 必须画出的标量 | `i`、`p0`、`p1`、`p2`、`ptr`（指针箭头 + 语义短说明） |
| 每步焦点上限 | 1 个 `current`，最多 1 个 `compare`（交换时的另一格） |
| 步骤总数 | 单指针 21 步 / 双指针 p0,p1 17 步 / 荷兰国旗 p0,p2 16 步（示例输入 `[2,0,2,1,1,0]`） |

三种解法各自拥有独立 `SolutionDefinition`：独立步骤序列、独立代码锚点、独立画布帧，
切换解法时播放位置重置为 Step 1，互不串状态。

## 2. 步骤规划表（节选，完整序列由生成器产出）

### 单指针（两轮扫描）

| step | operation | 焦点元素 | 状态变化 | 解说要点 | 代码锚点 |
| --- | --- | --- | --- | --- | --- |
| 0 | init | a0 | a0: idle → current | ptr 含义：已确认区右边界 | `init` |
| 1 | compare | a_i | 当前格 → current | 第一轮：值是否为 0，决定是否交换 | `checkZero` |
| 2 | swap | a_i, a_ptr | 两格 → current/compare | 0 换到 ptr，被换出的值挪到 i | `swapZero` |
| 3 | move | a_i | — | 0 区扩成 [0, ptr) | `movePtr` |
| 11 | move | a_ptr | — | 第一轮完成，第二轮从 ptr 起 | `checkOne` |
| 12 | compare | a_i | 当前格 → current | 第二轮：值是否为 1 | `checkOne` |
| 20 | done | 全部 | 全部 → done | 前 ptr 个是 0/1，其余是 2 | `done` |

### 双指针 (p0, p1)

| step | operation | 焦点元素 | 状态变化 | 解说要点 | 代码锚点 |
| --- | --- | --- | --- | --- | --- |
| 0 | init | a0 | — | [0,p0) 是 0，[p0,p1) 是 1 | `init` |
| n | compare | a_i | current | 值为 2 不处理 / 1 接 p1 / 0 接 p0 | `checkOne` / `checkZero` / `checkTwo` |
| n+1 | swap | a_i, a_p1 | current/compare | 1 换到 p1，1 区扩展 | `swapOne` |
| m | swap | a_i, a_p0 | current/compare | 0 换到 p0，被挤出值到 i | `swapZero` |
| m+1 | swap | a_i, a_p1 | current/compare | **p0 < p1 时的第二次交换**，修复 1 区 | `secondSwap` |
| 末 | done | 全部 | 全部 → done | 三段都连续 | `done` |

### 双指针 (p0, p2) · 荷兰国旗

| step | operation | 焦点元素 | 状态变化 | 解说要点 | 代码锚点 |
| --- | --- | --- | --- | --- | --- |
| 0 | init | a0 | — | [0,p0) 是 0，(p2,n) 是 2 | `init` |
| n | compare | a_i | current | 值为 2 换右端 / 0 换左端 / 1 前进 | `check` |
| n+1 | compare | a_i | current | 2 待换到 (p2, n) 之外 | `checkTwo` |
| n+2 | swap | a_i, a_p2 | current/compare | 换回来的值还没检查，i 不动 | `swapTwo` |
| n+3 | move | a_p2 | — | p2 左移，2 区扩张 | `moveTwo` |
| m | move | a_i | — | 值为 1，留在中间区 | `iterate` |
| 末 | done | 全部 | 全部 → done | i 越过 p2，未处理区为空 | `done` |

要求落实：

- 每行只有一个 `operation`；解说按「动作 + 对象 + 原因/结果」，相邻步骤不重复（单测断言）。
- 相邻步骤元素位置 100% 不变：坐标只由「长度 + 索引」决定。
- 焦点离开后转 `visited`（已确认区）或 `idle`（待处理区），不回落 `idle` 后“消失”。

## 3. 运动语法

| 变化 | 实现 | 时长（1x） | 缓动 |
| --- | --- | --- | --- |
| 入场 | 缩放淡入（`enter`） | 220ms | `easeBackOut` |
| 位置/状态 | `transform` 平移到固定坐标 | 360ms | `easeCubicOut` |
| 状态切换 | CSS 描边/填充过渡 | 240ms | ease |
| 退场 | `fadeOutAndRemove` 淡出后自行移除 | 180ms | — |
| 交换箭头 | `pathLength=1` + dash offset 生长 | 420ms | `easeCubicOut` |
| 区域底带 | 宽高/位移过渡（keyed join） | 360ms | `easeCubicOut` |

时间 token 统一来自 `features/animation/motion.ts` 的 `MOTION`，倍速按 `motionDuration(baseMs, speed)` 同步缩放，
且 `updateMs ≤ dwellMs × 0.45`（360 ≤ 1000 × 0.45）。同屏最多两种强动效（移动 + 描边）。

## 4. 状态图例

| 状态 | 含义 | 本题使用 |
| --- | --- | --- |
| `current` | 当前检查/交换焦点 | 是（每帧唯一） |
| `compare` | 交换对象的另一格 | 是（最多一个） |
| `visited` | 已确认区（0 区/1 区/2 区） | 是 |
| `done` | 终帧全部就位 | 是 |
| `path` / `error` | 本题不使用 | 否 |

- 图例固定在画布底部，跨步骤、跨解法完全一致，顺序不变；另加「数值」图例（0 红 / 1 白 / 2 蓝）。
- 颜色不是唯一信号：`current` 有脉冲描边与光晕，`done` 加粗描边，槽位另有 `[i] 红/白/蓝` 文本。
- 禁止紫色系；槽位数据色仅 3 种高饱和色（红/蓝）+ 中性白。

## 5. 辅助结构容器（栈 / 队列）

本题**不使用**栈/队列，因此不渲染 `CanvasContainer`。本题的“容器语言”是**区域底带**：

| 项目 | 内容 |
| --- | --- |
| 容器类型 | 区域底带（`canvas-zone`，画在 `.layer-containers`） |
| 固定规则 | 同一 zone 的连续槽位合并成一条带，坐标由槽位坐标推导，不写死像素 |
| 顺序 | 左→右：0 区 → 1 区 → 待处理 → 2 区（由真实区间决定） |
| 指针 | 由 `frame.pointers` 提供（i/p0/p1/p2/ptr），同一索引的指针按固定顺序纵向错开 |
| 空状态 | 空数组时无槽位、无底带、无指针 |
| 布局 API | `features/solutions/arrayLayout.ts` + `features/animation/render/zones.ts` |

模板的 `createStack/createQueue` 与 `containers.ts` 渲染器保留且被单测覆盖（AC-023 的容器能力仍在），
本题画布不使用它们。

## 6. 箭头与标注规范

| 项目 | 规则 |
| --- | --- |
| 箭头文字 | 交换箭头必须写动作 + 对象，如 `0 → [2]`、`2 → [5]`、`1 → [3]` |
| 箭头走向 | 画在槽位下方，`curve: 26` 让开槽位本身；`labelPosition: 0.5` |
| 标注文字 | 本题不用 `CanvasLabel`；语义说明放在指针 `hint`（如“0 区右边界”）与解说里，避免重复标注 |
| 层级 | 区域底带 < 刻度 < 槽位 < 指针 < 注解 |

## 7. 布局、空间预算与坐标

**画布优先**：1366×768 下 header + 输入 + 页签 + 控制栏 ≤ 26% 视口高、画布卡片 ≥ 62%、SVG ≥ 50%；
1920×1080 下 22% / 76% / 66%。顶部栏 44–52px、标题单行 16px；外层间距只用 4/8/12/16px；控制栏单行；
代码栏 `clamp(320px, 24vw, 400px)`。以上由 E2E-001 实测（当前两档均通过）。

- 逻辑画布 `1200 × 720`，`viewBox` 按容器比例扩展，无黑边。
- 槽位坐标：`x = 600 + (index - (n-1)/2) * pitch`，`y = 440`，
  `pitch = min(210, 1060/n)`，`cellWidth = pitch - min(14, pitch*0.12)`，`cellHeight = min(320, cellWidth*1.55)`。
- 稳定布局：同一索引的槽位在所有步骤、所有解法中 x 坐标完全一致（单测断言）；相邻步骤位置 100% 不变。
- 稳定 ID：槽位 `a0..aN-1`（= 数组索引），指针 `pointer-<名>`，区域 `zone-<zone>-<起始索引>`，
  交换箭头 `swap-<from>-<to>`。
- 长度超过约 20 时槽位变窄：自动隐藏槽位索引/颜色名、改画索引刻度（每 stride 个标一次），
  并在宽度 < 18px 时隐藏数字，避免糊成一团（100 元素实测可读）。
- 镜头：默认全览；用户拖拽/缩放后本场播放不再自动重置（`d3.zoom` 只由用户驱动）。

## 8. 教学层

- 步骤标题：`<解法名> - Step N / 总数: 标题`（画布顶部左侧）。
- 操作徽标：`step.operation` → `初始化/比较/交换/移动/完成`，画在标题右侧，带 `data-operation`。
- 解说：`step.narration`，动作 + 对象 + 原因/结果，1–2 句。
- 指标：每步 2–3 个（阶段、ptr / p0、p1 / i 等），值来自当前快照。
- 代码同步：每步绑定语义 anchor（`init/checkZero/swapZero/movePtr/checkOne/swapOne/movePtrTwo/done`
  等），四种语言各有自己的 `anchorLineMap`，切换语言后高亮不漂移（单测断言所有 anchor 行号落在代码行数内）。
- 变量旁注只展示 2–4 个真实局部变量（`n/ptr/i/p0/p1/p2/phase`），表达式伪变量被过滤。

## 9. 无障碍

- `prefers-reduced-motion: reduce`：JS 过渡时长归零（`motionDuration` 返回 0），CSS 过渡/动画全部关闭。
- 关闭动画后状态、解说、图例、指标、代码高亮仍完整更新（E2E 断言）。
- 槽位文字颜色由数据色决定（深色格白字、浅色格深字），不因状态色变成不可见；
  状态另有描边粗细、脉冲、图例文字作为冗余信号。

## 10. 验收清单

- [x] 相邻步骤位置稳定，无整屏重绘闪烁（keyed join + `fadeOutAndRemove`，单测覆盖退场清理）。
- [x] 每步只有一个 `current` 焦点（单测 + E2E 断言）。
- [x] 每步有 `operation` 徽标与独立解说（单测断言相邻不重复）。
- [x] 图例跨步骤、跨解法稳定且始终可见。
- [x] 代码高亮、变量旁注、画布、解说四者同步（E2E-006 + 题目专属断言）。
- [x] 1x / 3x 播放均无过渡排队与闪回（`interrupt` 命名过渡）。
- [x] 随机跳步、快速切换解法 3 次后无残留元素（退场清理单测）。
- [x] reduced motion 下信息完整。
- [x] 无紫色、无槽位/指针/区域标题重叠（指针尖端与槽位顶边留 64px，区域标题画在底带内部）。
- [x] 每条交换箭头有语义文字。
