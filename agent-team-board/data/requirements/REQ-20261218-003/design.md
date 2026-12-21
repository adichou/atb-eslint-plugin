# 设计 — REQ-20261218-003 在 package.json 显式声明 ATB 项目语言为 JS

> 由 Agent 在 /dev 开发前补充，人可随时批注。

## 背景

本库测试全为 .mjs、TypeScript 仅作为依赖与调用方支持；ATB 按「项目语言」路由分析与开发提示里的文件生成约定。若被识别成 TypeScript 项目，新增测试会按 .ts 约定生成、脱离 npm test 收集范围（详见条目 README）。

## 方案

（技术选型、接口设计、影响面）

纯声明式配置，不新增脚本、不引入依赖：在根 package.json 既有 `atb` 对象内声明 `"language": "js"`。该字段的消费方是 ATB 本体（agent-team-board，上游需求 REQ-20261218-014），由它在生成分析与开发提示时按语言路由文件生成约定；本仓库源码不读取该字段，声明不改变测试收集（npm test 仍只收 .mjs），TypeScript 依赖与支持照旧保留。

实际落点（2026-12-21 分析轮核实）：dev 提交 9195fff（BUG-20261221-001 复验提交）已按 atb 核验提示在 `atb` 对象写入 `"language": "js"`，与本单规格逐字一致。本单没有剩余源码改动，余下工作是人工按 README 验收条件核对提示路由（开发侧待开发领取时复核）。

**开源选型（REQ-20260909-015）**：本单不引入任何开源库，无需 licenses.md。

## 开发轮实施记录（2026-12-21，run-20261221-040）

结论：dev 已满足全部规格，本单**无源码改动**（不为产出而改码）；本轮工作是把验收条件逐项复核一遍并留痕。

- **SPEC-01（声明项目语言）已满足**：工作区（与 dev 同基线）根 package.json 的 `atb` 对象现值为 `{"language": "js", "envVars": ["ATB_DEBUG_CLEANUP"]}`，字段名、取值、放置位置与规格一致。
- **SPEC-02（提示走 JS 路由）两侧均已复核**：分析侧（run-20261221-093652-7ed1 领取回执）此前已实测；开发侧本轮在项目根执行 `atb loop prompt`，输出含「litenvi 引入判定：项目清单符合启用条件（v2 模式；技术栈：Node.js）」与「JS 项目规范（任务创建时快照）」节，无 TypeScript 文件约定，确认开发提示按 JS/Node.js 路由；npm test 收集面仍为 .mjs 通配（`scripts/tests/**/*.test.mjs` 与 `scripts/tests/**/*-tests.mjs`），按 JS 约定新增的 .mjs 用例可被收集。
- **SPEC-03（保留现有能力）已满足**：typescript 5.9.3 与 typescript-eslint 8.55.0 仍在 dependencies（与 dev 一致，`git diff dev -- package.json` 为空），`npm test` 脚本未变；既有守护用例 `scripts/tests/config/package.test.mjs` 10 通过 0 失败。
- **lint 复核**：工作区重新 `npm ci` 后 `npm run lint` → 0 错误 0 警告（退出码 0）。分析轮在 test-cases.md 记录的 `atb/no-unused-runtime-dependencies-in-package` 报 typescript 无导入一条，经复核 dev 基线无此错误（调度员在主仓 dev 240f3dc 复核同为 0 错），此前为工作区环境差异，已在 test-cases.md 该记录旁更正，无需后续单处理。
- **根目录文档**：本单与 dev 的差异只有 3 份条目文档（README / design / test-cases），无根第一层文档改动，条目 README 无需 `atb:root-docs` 登记标记。

## 风险与边界

- 旧版 ATB 不认识 `atb.language` 字段时应按未知字段忽略、不影响现有命令；该行为属上游（REQ-20261218-014）范围，本仓库不测。
- 字段取值写错（如 "ts"）会把提示路由回 TypeScript 约定；本单按规格固定为 "js"，人工核对 package.json 时一并确认取值。
