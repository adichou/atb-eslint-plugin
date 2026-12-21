# REQ-20261218-003 在 package.json 显式声明 ATB 项目语言为 JS

- 状态：submitted（待人工接受）
- 创建：2026-12-18T08:24:44.725Z

## 描述

## 背景

本库（atb-eslint-plugin）的项目测试全部是 scripts/tests 下的 .mjs 文件，同时以 JavaScript 和 TypeScript 作为调用方与被检输入：依赖声明里有 typescript 5.9.3 与 typescript-eslint 8.55.0，TypeScript 调用方照常受支持。ATB 看板按「项目语言」决定分析与开发提示中的文件生成约定（例如新增测试文件的后缀与收集方式）。

本库是 npm 包且 package.json 带 TypeScript 工具链依赖，只看依赖信号可能被识别成 TypeScript 项目。ATB 支持在 package.json 的 `atb` 字段里显式声明项目语言；该字段属 agent-team-board 本体的能力（上游依赖：REQ-20261218-014）。

## 痛点

不显式声明语言时，依赖或工具链信号可能把本仓库识别成 TypeScript 项目，分析与开发提示会按 TypeScript 约定生成 .ts 测试文件；这些文件脱离现有「.mjs 由 npm test 收集」的测试约定，新增用例实际跑不到，问题要到全量测试或人工检查才暴露。

## 规格

**SPEC-01 声明项目语言**：在支持该配置的 ATB 版本可用后，在根 package.json 声明 `"atb": { "language": "js" }`（`atb` 对象内的 `"language": "js"`）。

**SPEC-02 提示走 JS 路由**：验收时用支持该字段的 ATB 生成分析和开发提示，确认项目走 JS 路由，新增测试按仓库现有 .mjs 约定可由 npm test 收集。

**SPEC-03 保留现有能力**：保留现有 TypeScript 支持、依赖和测试入口。上游依赖为 agent-team-board 的 REQ-20261218-014。

### 异常流程

- ATB 版本不支持 `atb.language` 字段时，按上游设计未知字段应被忽略、不影响现有命令；该行为属 agent-team-board（REQ-20261218-014）范围，本仓库不测。
- 字段取值写错（如写成 "ts"）会把提示路由回 TypeScript 约定：人工核对 package.json 时确认取值为 "js"（见验收条件第 1 条）。

### 现状核实（2026-12-21，分析轮 run-20261221-093652-7ed1）

- 规格 SPEC-01 已在 dev 满足：提交 9195fff（BUG-20261221-001 复验提交，2026-12-21 08:43 +0800）已在根 package.json 的 `atb` 对象写入 `"language": "js"`（现值 `"atb": { "language": "js", "envVars": ["ATB_DEBUG_CLEANUP"] }`），字段名、取值与放置位置与规格一致。
- 规格 SPEC-02 分析侧已实测：本轮领取回执由 ATB 生成，原文含「litenvi 引入判定：项目清单符合启用条件（v2 模式；技术栈：Node.js）」与「JS 项目规范」节，即本项目已按 JS/Node.js 路由；开发提示侧已由开发轮复核（2026-12-21 run-20261221-040 在项目根执行 `atb loop prompt`，输出同含「v2 模式；技术栈：Node.js」与「JS 项目规范」节，详见 design.md 开发轮实施记录）。
- 规格 SPEC-03 已在 dev 满足：package.json 仍保留 typescript 5.9.3、typescript-eslint 8.55.0 依赖，`npm test` 仍按 `.mjs` 通配收集，测试入口与源码未因声明改动。

### 验收条件

- [ ] 根 package.json 存在 `"atb": { "language": "js" }`（SPEC-01；已在 dev 提交 9195fff 中满足）。
- [ ] ATB 生成的分析提示走 JS/Node.js 路由（SPEC-02；本轮分析回执已实测确认，见「现状核实」）。
- [ ] ATB 生成的开发提示按 JS 约定生成 .mjs 测试且可由 npm test 收集（SPEC-02；开发轮 run-20261221-040 已复核通过，见 design.md 开发轮实施记录）。
- [ ] TypeScript 依赖与 .mjs 测试入口保持不变（SPEC-03；dev 现状已满足，收口时人工复核无意外改动）。
