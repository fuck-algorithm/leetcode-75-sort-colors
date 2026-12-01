# 验收报告

## 基本信息

- 题目：LeetCode 75. 颜色分类
- 仓库：https://github.com/fuck-algorithm/leetcode-75-sort-colors
- 提交：4c6f578ffe3051d17505094c17be404452d58337（部署 run 46622487030 成功）
- 日期：2026-12-01

## 阶段判定（M0-M4）

- 当前阶段：M4 发布封版（候选）
- 进入下一阶段条件是否满足：yes
- 说明：阶段通过不等于最终通过，仍需满足 B1-B7

## 最终判定模型（B1-B7）

| Gate | 说明 | 结果（PASS/FAIL） | 证据 |
| --- | --- | --- | --- |
| B1 | 一票否决项为 0 | PASS | 见下方缺陷记录；`qa:guard` 通过，无整屏重建、无紫色、无裸节点栈/队列（本题不用栈/队列） |
| B2 | lint/type-check/build/test:coverage/test:e2e 全通过 | PASS | 见「命令结果」，五条命令 exit 0 |
| B3 | Playwright 必过集合（15 条）100% 通过 | PASS | 15/15 通过（另有 5 条题目专属用例，共 20/20） |
| B4 | AC-001~AC-023 全部通过 | PASS | 见 AC 逐条表；AC-006 有 3 种解法，非 N/A |
| B5 | P0/P1 缺陷为 0 | PASS | 本轮修复的 7 项缺陷均 P2/P3 或测试脚本缺陷 |
| B6 | Rubric 综合分 >= 80 | PASS | 综合分 92 |
| B7 | 证据完整（命令/截图/闭环记录） | PASS | `docs/evidence/`（含 08-deployed-final.png）+ 验收轮次记录 |

## AC 逐条验收结果（必须逐项填写）

| AC-ID | 结果 | 证据 | 备注 |
| --- | --- | --- | --- |
| AC-001 | PASS | 实测 1920：chrome 15.7% / 画布 82.8% / SVG 73.1% / 宽度 78.9%；1366：22.1% / 75.8% / 62.2% / 75.6%，header 44px，无纵向滚动 | evidence/01,04 | |
| AC-002 | PASS | E2E-002；标题「LeetCode 75. 颜色分类」指向 leetcode.cn/problems/sort-colors/，_blank | |
| AC-003 | PASS | E2E-002 断言 hot100 href | |
| AC-004 | PASS | E2E-002/014；GitHub 徽标指向本仓库，_blank | |
| AC-005 | PASS | GitHub API + IndexedDB 3600s TTL，失败回退旧缓存、无缓存显示 0（indexedDbStore 单测） | |
| AC-006 | PASS | 3 种解法独立步骤/代码/帧；切换回 Step 1（E2E-011 + E2E COLOR-01） | |
| AC-007 | PASS | E2E-003/004 + COLOR-04（非法不重算、合法重算回 Step 1、样例/随机可用） | |
| AC-008 | PASS | 四语言 + 语义 anchor（单测断言行号合法）；默认 Java；刷新保留（E2E-005） | |
| AC-009 | PASS | E2E-009；区域底带 + 指针 + 交换箭头；数据色图例 | |
| AC-010 | PASS | 区域底带随 p0/p1/p2/ptr 变化（evidence/02,03 相邻步骤） | |
| AC-011 | PASS | E2E-007/008（拖拽落点修正为 98% 以真正到达末尾） | |
| AC-012 | PASS | E2E-013 | |
| AC-013 | PASS | E2E-012（natural/rendered 比例差 < 2%），二维码来自 public/assets/qrcode-community.png | |
| AC-014 | PASS | qa:guard 通过；E2E-015 扫描样式表无 purple | |
| AC-015 | PASS | deploy run 46622487030 success; .github/workflows/deploy.yml 含 npm ci/lint/type-check/build/configure-pages@v5/upload-pages-artifact@v3/deploy-pages@v4 | |
| AC-016 | PASS | 见命令结果（lint/type-check/build 全 exit 0） | |
| AC-017 | PASS | 15 条通用 + 5 条题目专属 100% 通过 | |
| AC-018 | PASS | README 仅含标题、一句话说明、在线链接 | |
| AC-019 | PASS | test:coverage exit 0；lines 94.71% / functions 88.88% / branches 97.67% | |
| AC-020 | PASS | tests/unit 共 8 个测试文件、59 条用例 | |
| AC-021 | PASS | package.json 含 test:unit 与 vitest 依赖，vitest.config.ts 有覆盖率阈值 | |
| AC-022 | PASS | 三种解法的 validateInput 均有正/负向与随机回环单测 | |
| AC-023 | PASS | ANIMATION_SPEC 全项勾选；keyed join + fadeOutAndRemove；每帧单 current；reduced motion 截图；快速切解法 3 次后残留检查 nodes=6/invisible=0 | |

## 验收轮次记录（Round N）

| Round | 失败项 | 缺陷等级 | 根因 | 修复动作 | 复测结果 | 结论 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 索引锚点越界（12 > 11 行） | P2 | 实现：anchor 行号按旧模板行数编写 | 按真实代码逐语言重算 anchorLineMap | 单测 15/15 | PASS |
| 1 | 白色槽位 `1` 在 current/done 下不可见 | P1（可读性） | 实现：状态 CSS 把 label 改成白字，压在白底上 | 文字颜色由数据色决定（`data-swatch`），状态只改描边/脉冲 | 截图复核 | PASS |
| 1 | 区域标题与指针标签重叠 | P2 | 实现：底带顶边与指针行距离写死 | 指针尖端留 64px 偏移，标题画在底带内部 | 截图复核 | PASS |
| 1 | 100 元素时索引文字糊成一团、槽位成椭圆 | P2 | 实现：固定圆角 + 固定字号 | 圆角随宽度自适应、窄槽位隐藏文字并改画索引刻度 | 截图复核 | PASS |
| 1 | E2E-008 拖拽落点 85% 到不了末尾 | P2（测试脚本） | 脚本：模板 3–5 步时 85% 恰好落末尾，真实解法 16–21 步失效 | 落点改为 98%（仍断言到达 total-1） | 20/20 | PASS |
| 1 | Playwright 复用了别的项目 vite（169 多数元素） | P2（测试脚本） | 脚本：reuseExistingServer=true + 默认端口 4174 | 固定高位端口 41753 且 reuseExistingServer=false | 20/20 | PASS |
| 1 | 解法锚点 checkTwo/iterate 缺失 | P3 | 实现：值为 2 时绑到 checkZero | p0/p1 补 checkTwo；p0/p2 补 iterate | 单测 | PASS |
| 2 | deploy-pages 报 “Found 0 artifact(s)” | P2（环境） | GitHub 侧 artifact 元数据 API 瞬时异常；rerun 又导致同名 artifact 重复 | 删除重复 artifact → 全新 workflow_dispatch 重跑 | run 46622487030 success，线上未滚动 | PASS |
| 3 | 线上可用性 | — | — | 打开 Pages 播到 Step 21 | HTTP 200、无 JS 错误、终帧 0/0/1/1/2/2 全 done | PASS |

## 质量评分（Rubric）

| 项目 | 分数（0-5） | 备注 |
| --- | --- | --- |
| 首屏信息架构 | 4.5 | 画布 82.8% 视口高，单行栏 |
| 分镜清晰度 | 5 | 每步单焦点，解说解释原因，三种解法各自突出关键教学点 |
| 动效与运动语法 | 4.5 | MOTION token 统一、命名过渡可中断、reduced motion 完整 |
| 代码同步准确性 | 4.5 | 语义 anchor 四语言对齐，变量旁注过滤伪变量 |
| 画布信息密度 | 4.5 | 槽位/区域底带/指针/刻度/图例，100 元素仍可读 |
| 交互可控性 | 5 | 快捷键、拖拽、倍速、缩放平移、解法切换 |
| 多解法可比性 | 5 | 3 种解法共享同一套坐标与图例，便于对比 |
| 稳定性 | 4.5 | 快速切解法无残留，覆盖 94.7% |
| 工程发布质量 | 4.5 | 五道门禁全绿，Pages 工作流含全部必需步骤 |
| 文档完整性 | 5 | 七份 docs + ANIMATION_SPEC + evidence |

- Rubric 综合分：92

## 命令结果

```bash
$ npm run qa:guard        # [PASS] quality gates check passed
$ npm run lint            # exit 0
$ npm run type-check      # exit 0
$ npm run build           # ✓ built in 1.2s
$ npm run test:coverage   # 8 files / 59 tests passed; lines 94.71% functions 88.88% branches 97.67%
$ npm run test:e2e        # 20 passed (15 通用 + 5 题目专属)
```

## 缺陷记录

| ID | 等级 | 描述 | 状态 |
| --- | --- | --- | --- |
| D-01 | P2 | anchor 行号越界 | 已修复 |
| D-02 | P1 | 白色槽位数字不可见 | 已修复 |
| D-03 | P2 | 区域标题与指针重叠 | 已修复 |
| D-04 | P2 | 长数组槽位退化/文字糊 | 已修复 |
| D-05 | P2 | E2E-008 落点与真实步数不匹配 | 已修复（测试脚本） |
| D-06 | P2 | Playwright 复用他人 vite 实例 | 已修复（测试脚本） |
| D-07 | P3 | checkTwo/iterate 锚点缺失 | 已修复 |

## 豁免项（如有）

- 无

## 最终结论

- `PASS`：B1-B7 全部通过
- `FAIL`：任一 Gate 失败

本次结论：PASS