# 测试用例 — REQ-20261218-003 在 package.json 显式声明 ATB 项目语言为 JS

## 用例统计

- 本轮（run-20261221-093652-7ed1，2026-12-21）登记红灯用例：0 条，随 refine done 声明 `--no-red-tests`。
- 原因：本单要求的声明已在 dev 存在且生效——提交 9195fff（BUG-20261221-001 复验提交，2026-12-21 08:43 +0800）在根 package.json 的 `atb` 对象写入 `"language": "js"`，字段名、取值、放置位置与本单 SPEC-01 逐字一致；本轮 ATB 领取回执实测按「v2 模式；技术栈：Node.js」与「JS 项目规范」节路由（SPEC-02 分析侧）。本仓库没有本单新行为可写红灯用例：声明是配置事实（人工对照 dev 的 package.json 即可核验），语言路由由上游 ATB 生成提示时体现，不落在本仓库可测代码内。
- 各规格对应：SPEC-01 豁免（现状已满足）；SPEC-02 豁免（路由属上游 ATB 行为，分析侧已实测）；SPEC-03 豁免（「保持不变」约束，dev 现状已满足）。
- 登记形态说明：本单按无红灯口径登记，全部规格条目以豁免说明代替用例引用（无 code-ref 块）；README 规格以段落形态列出（SPEC-01~03），与本文档「### SPEC-xx」条目一一对应，人工可直接对照验收。
- 未新增、未修改、未删除任何测试文件；本单不改业务源码与配置，本单工作区与 dev 同基线、无 package.json 新增差异。
- 受影响用例反查（影响留档）：`atb.language` 的消费方是 agent-team-board 本体（上游 REQ-20261218-014），本仓库测试与源码均不读取该字段，无既有用例受影响、无需修订；package.json 的 `atb` 字段改动已随 9195fff 在 dev 基线内，不是本单待提交改动。
- 验证记录（2026-12-21，条目工作区 /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261218-003）：
  - 关联用例：无（本轮 0 条红灯用例，无关联用例可跑）。
  - lint：`npm run lint` → 1 错误 0 警告——`atb/no-unused-runtime-dependencies-in-package` 报 typescript 依赖在包内无导入。该诊断为 dev 基线既有问题（本单只改 3 份条目文档，未动 package.json 与任何源码；全仓 grep 证实 scripts/ 与 eslint.config.mjs 无 `from 'typescript'` 导入），与本单规格无关，按约束分析阶段不修、留给人工或后续单处理。
    - 更正（2026-12-21 开发轮 run-20261221-040 复核）：开发轮在工作区重新 `npm ci` 后执行 `npm run lint` → 0 错误 0 警告（退出码 0）；调度员在主仓 dev（240f3dc）复核同为 0 错。经复核 dev 基线无此错误，此前为工作区环境差异，不是 dev 既有问题，无需后续单处理；上面分析轮的原始记录保留作留痕。
  - 开发轮补充验证（2026-12-21，开发轮 run-20261221-040）：既有守护用例 `node --test scripts/tests/config/package.test.mjs` → 10 通过 0 失败，package.json 清单字段守护正常（SPEC-03 佐证）。
  - dev 现状核实命令：`git show 9195fff -- package.json`（language: "js" 的引入提交）、`git show HEAD:package.json`（现值含 atb.language: "js"）。

## 场景登记

影响通道按两个方向核对（见 README 背景）：`atb.language` 声明经 ATB 的分析提示、开发提示两个通道影响文件生成约定；npm test 收集范围与 TypeScript 依赖是「不得改变」的核对面。

- SCEN-01 ATB 生成分析提示时按 JS/Node.js 路由（处置：UC-01）
- SCEN-02 ATB 生成开发提示时按 JS 约定生成 .mjs 测试（处置：UC-02）
- SCEN-03 npm test 继续只收集 .mjs、TypeScript 依赖保留（处置：UC-03）

## 具体用例

### SPEC-01 在根 package.json 声明 `"atb": { "language": "js" }`

README 规格 SPEC-01 全文：在支持该配置的 ATB 版本可用后，在根 package.json 声明 `"atb": { "language": "js" }`（`atb` 对象内的 `"language": "js"`）。

豁免专用用例：该规格的唯一动作（写入声明）已由 dev 提交 9195fff 完成（BUG-20261221-001 复验时按 atb 核验提示写入），当前 dev 值为 `"atb": { "language": "js", "envVars": ["ATB_DEBUG_CLEANUP"] }`，字段名、取值与放置位置和规格一致。这是已存在且已生效的配置事实而非本单新行为，分析阶段不为它造红灯；人工核对方式：`git show dev:package.json` 查看 `atb` 字段。

### SPEC-02 提示走 JS 路由

README 规格 SPEC-02 全文：验收时用支持该字段的 ATB 生成分析和开发提示，确认项目走 JS 路由，新增测试按仓库现有 .mjs 约定可由 npm test 收集。

豁免专用用例：提示由 ATB（上游 agent-team-board REQ-20261218-014 的能力）生成，路由结果不落在本仓库可测代码内，无法写成可执行红灯用例。分析侧已实测：本轮（run-20261221-093652-7ed1）领取回执原文含「litenvi 引入判定：项目清单符合启用条件（v2 模式；技术栈：Node.js）」与「JS 项目规范」节；开发侧已复核（见下）。
开发侧复核（2026-12-21，开发轮 run-20261221-040）：在项目根执行 `atb loop prompt`，输出含「litenvi 引入判定：项目清单符合启用条件（v2 模式；技术栈：Node.js）」与「JS 项目规范（任务创建时快照）」节（该节按项目 eslint.config.mjs 接线约束 lint、未出现 TypeScript 文件约定），确认开发提示按 JS/Node.js 路由；npm test 收集面仍为 `scripts/tests/**/*.test.mjs` 与 `scripts/tests/**/*-tests.mjs`（.mjs 通配，见根 package.json test 脚本），按 JS 约定新增的 .mjs 用例可被收集。

### SPEC-03 保留现有能力

README 规格 SPEC-03 全文：保留现有 TypeScript 支持、依赖和测试入口。上游依赖为 agent-team-board 的 REQ-20261218-014。

豁免专用用例：本规格是「保持不变」约束，dev 现状已满足（typescript 5.9.3、typescript-eslint 8.55.0 依赖在位，`npm test` 仍按 `.mjs` 通配收集），本单不改动任何配置；分析只登记本单新行为的红灯用例，「不变」核验由人工对照 dev 基线完成（SCEN-03 / UC-03）。

## 未覆盖范围

- UC-01（对应 SCEN-01）：分析提示侧的 JS 路由由上游 ATB 生成提示时体现，非本仓库可执行用例；本轮已实测确认。（结论：已答复——2026-12-21 分析领取回执（run-20261221-093652-7ed1）原文含「litenvi 引入判定：项目清单符合启用条件（v2 模式；技术栈：Node.js）」与「JS 项目规范」节，即已按 JS/Node.js 路由；落实：回执原文留档于本文件 SPEC-02 豁免说明与 README「现状核实」，人工对照 dev 的 package.json 与回执复核。）
- UC-02（对应 SCEN-02）：开发提示侧的 JS 路由与 .mjs 生成约定需以实际生成的开发提示复核，非本仓库可执行用例。（结论：已答复——2026-12-21 开发轮 run-20261221-040 在项目根执行 `atb loop prompt` 复核：输出为「v2 模式；技术栈：Node.js」并带「JS 项目规范」节、无 TypeScript 文件约定，npm test 仍按 .mjs 通配收集；落实：复核原文留档于本文件 SPEC-02 豁免说明与 design.md 开发轮实施记录，人工可对照验收条件第 3 条复核。）
- UC-03（对应 SCEN-03）：依赖与测试入口「保持不变」由人工对照 dev 基线核验，非本仓库可执行用例。（结论：不处理——该核验已固化为 README 验收条件第 4 条，收口时人工对照 dev 基线复核；既有 scripts/tests/config/package.test.mjs 用例持续守护 package.json 清单字段，无需新增独立处理。）
