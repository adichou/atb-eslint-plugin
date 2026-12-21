## 概览

- 关联提交：4 条（其中纯报告留痕 2 条不计入本报告）
- 开发变更文件：2 个
- 变更行数：无变更

## 配置变更

- 本轮无

## 测试用例变更

- 用例总数：无法统计——test-cases.md（或 testcase.md）无登记引用（code-ref-js），无法确定本条目登记用例
- 本轮无

## 公开接口变更

- 本轮无

## 需求说明文档变更

- 9cf1e0f doc: 创建条目 REQ-20261218-003
  - `agent-team-board/data/requirements/REQ-20261218-003/README.md`（新增文件）：行 +24 −0
    - + # REQ-20261218-003 在 package.json 显式声明 ATB 项目语言为 JS
    - + 
    - + - 状态：submitted（待人工接受）
    - + - 创建：2026-12-18T08:24:44.725Z
    - + 
    - + ## 描述
    - + 
    - + ## 背景
    - + 
    - + 本库的项目测试使用 .mjs，同时支持 JavaScript 和 TypeScript 调用方或输入。ATB 的项目语言关系到分析与开发提示中的文件生成约定。
    - + 
    - + ## 痛点
    - + 
    - + 依赖或工具链信号可能把本仓库识别成 TypeScript 项目，使新增 .test.ts 文件脱离现有测试收集范围。
    - + 
    - + ## 规格
    - + 
    - + - 在支持该配置的 ATB 版本可用后，在根 package.json 声明 `"atb": { "language": "js" }`。
    - + - 验收时用支持该字段的 ATB 生成分析和开发提示，确认项目走 JS 路由，新增测试按仓库现有 .mjs 约定可由 npm test 收集。
    - + - 保留现有 TypeScript 支持、依赖和测试入口。上游依赖为 agent-team-board 的 REQ-20261218-014。
    - + 
    - + ## 验收标准
    - + 
    - + - [ ] （待补充）
  - `agent-team-board/data/requirements/REQ-20261218-003/design.md`（新增文件）：行 +19 −0
    - + # 设计 — REQ-20261218-003 在 package.json 显式声明 ATB 项目语言为 JS
    - + 
    - + > 由 Agent 在 /dev 开发前补充，人可随时批注。
    - + 
    - + ## 背景
    - + 
    - + ## 方案
    - + 
    - + （技术选型、接口设计、影响面）
    - + 
    - + **开源选型（REQ-20260909-015）**：动手自研前先评估是否有成熟、维护中的开源库，优先复用——以依赖方式引入
    - + （Node/Web 项目走 npm，Apple 平台走 SPM / CocoaPods），禁止复制开源库源码进项目仓库；仅当库无包分发渠道
    - + 且确需使用时才允许 vendor（内嵌源码），须在 licenses.md 标注复制范围与原因。License 只用开源友好白名单：
    - + MIT / Apache-2.0 / BSD-2-Clause / BSD-3-Clause / ISC / 0BSD / Unlicense；GPL / LGPL / AGPL / SSPL 等
    - + 强传染许可及 License 不明的库禁止引入。自研须写明理由（三选一）：引用了哪些库 / 无合适库的原因 /
    - + 引入成本高于自研的原因。引入开源库须在条目目录维护 licenses.md（库名 / 版本 / 引入方式 / License / 仓库地址），
    - + 未使用开源库的条目不创建该文件。
    - + 
    - + ## 风险与边界
- 3dfb662 doc: 在 package.json 显式声明 ATB 项目语言为 JS REQ-20261218-003
  - `agent-team-board/data/requirements/REQ-20261218-003/README.md`（修改文件）：行 +25 −7
    - + 本库（atb-eslint-plugin）的项目测试全部是 scripts/tests 下的 .mjs 文件，同时以 JavaScript 和 TypeScript 作为调用方与被检输入：依赖声明里有 typescript 5.9.3 与 typescript-eslint 8.55.0，TypeScript 调用方照常受支持。ATB 看板按「项目语言」决定分析与开发提示中的文件生成约定（例如新增测试文件的后缀与收集方式）。
    - + 本库是 npm 包且 package.json 带 TypeScript 工具链依赖，只看依赖信号可能被识别成 TypeScript 项目。ATB 支持在 package.json 的 `atb` 字段里显式声明项目语言；该字段属 agent-team-board 本体的能力（上游依赖：REQ-20261218-014）。
    - + 
    - + 不显式声明语言时，依赖或工具链信号可能把本仓库识别成 TypeScript 项目，分析与开发提示会按 TypeScript 约定生成 .ts 测试文件；这些文件脱离现有「.mjs 由 npm test 收集」的测试约定，新增用例实际跑不到，问题要到全量测试或人工检查才暴露。
    - + **SPEC-01 声明项目语言**：在支持该配置的 ATB 版本可用后，在根 package.json 声明 `"atb": { "language": "js" }`（`atb` 对象内的 `"language": "js"`）。
    - + **SPEC-02 提示走 JS 路由**：验收时用支持该字段的 ATB 生成分析和开发提示，确认项目走 JS 路由，新增测试按仓库现有 .mjs 约定可由 npm test 收集。
    - + **SPEC-03 保留现有能力**：保留现有 TypeScript 支持、依赖和测试入口。上游依赖为 agent-team-board 的 REQ-20261218-014。
    - + 
    - + ### 异常流程
    - + 
    - + - ATB 版本不支持 `atb.language` 字段时，按上游设计未知字段应被忽略、不影响现有命令；该行为属 agent-team-board（REQ-20261218-014）范围，本仓库不测。
    - + - 字段取值写错（如写成 "ts"）会把提示路由回 TypeScript 约定：人工核对 package.json 时确认取值为 "js"（见验收条件第 1 条）。
    - + 
    - + ### 现状核实（2026-12-21，分析轮 run-20261221-093652-7ed1）
    - + 
    - + - 规格 SPEC-01 已在 dev 满足：提交 9195fff（BUG-20261221-001 复验提交，2026-12-21 08:43 +0800）已在根 package.json 的 `atb` 对象写入 `"language": "js"`（现值 `"atb": { "language": "js", "envVars": ["ATB_DEBUG_CLEANUP"] }`），字段名、取值与放置位置与规格一致。
    - + - 规格 SPEC-02 分析侧已实测：本轮领取回执由 ATB 生成，原文含「litenvi 引入判定：项目清单符合启用条件（v2 模式；技术栈：Node.js）」与「JS 项目规范」节，即本项目已按 JS/Node.js 路由；开发提示侧已由开发轮复核（2026-12-21 run-20261221-040 在项目根执行 `atb loop prompt`，输出同含「v2 模式；技术栈：Node.js」与「JS 项目规范」节，详见 design.md 开发轮实施记录）。
    - + - 规格 SPEC-03 已在 dev 满足：package.json 仍保留 typescript 5.9.3、typescript-eslint 8.55.0 依赖，`npm test` 仍按 `.mjs` 通配收集，测试入口与源码未因声明改动。
    - + 
    - + ### 验收条件
    - + 
    - + - [ ] 根 package.json 存在 `"atb": { "language": "js" }`（SPEC-01；已在 dev 提交 9195fff 中满足）。
    - + - [ ] ATB 生成的分析提示走 JS/Node.js 路由（SPEC-02；本轮分析回执已实测确认，见「现状核实」）。
    - + - [ ] ATB 生成的开发提示按 JS 约定生成 .mjs 测试且可由 npm test 收集（SPEC-02；开发轮 run-20261221-040 已复核通过，见 design.md 开发轮实施记录）。
    - + - [ ] TypeScript 依赖与 .mjs 测试入口保持不变（SPEC-03；dev 现状已满足，收口时人工复核无意外改动）。
    - − 本库的项目测试使用 .mjs，同时支持 JavaScript 和 TypeScript 调用方或输入。ATB 的项目语言关系到分析与开发提示中的文件生成约定。
    - − 依赖或工具链信号可能把本仓库识别成 TypeScript 项目，使新增 .test.ts 文件脱离现有测试收集范围。
    - − - 在支持该配置的 ATB 版本可用后，在根 package.json 声明 `"atb": { "language": "js" }`。
    - − - 验收时用支持该字段的 ATB 生成分析和开发提示，确认项目走 JS 路由，新增测试按仓库现有 .mjs 约定可由 npm test 收集。
    - − - 保留现有 TypeScript 支持、依赖和测试入口。上游依赖为 agent-team-board 的 REQ-20261218-014。
    - − ## 验收标准
    - − - [ ] （待补充）
  - `agent-team-board/data/requirements/REQ-20261218-003/design.md`（修改文件）：行 +20 −7
    - + 本库测试全为 .mjs、TypeScript 仅作为依赖与调用方支持；ATB 按「项目语言」路由分析与开发提示里的文件生成约定。若被识别成 TypeScript 项目，新增测试会按 .ts 约定生成、脱离 npm test 收集范围（详见条目 README）。
    - + 
    - + 纯声明式配置，不新增脚本、不引入依赖：在根 package.json 既有 `atb` 对象内声明 `"language": "js"`。该字段的消费方是 ATB 本体（agent-team-board，上游需求 REQ-20261218-014），由它在生成分析与开发提示时按语言路由文件生成约定；本仓库源码不读取该字段，声明不改变测试收集（npm test 仍只收 .mjs），TypeScript 依赖与支持照旧保留。
    - + 实际落点（2026-12-21 分析轮核实）：dev 提交 9195fff（BUG-20261221-001 复验提交）已按 atb 核验提示在 `atb` 对象写入 `"language": "js"`，与本单规格逐字一致。本单没有剩余源码改动，余下工作是人工按 README 验收条件核对提示路由（开发侧待开发领取时复核）。
    - + 
    - + **开源选型（REQ-20260909-015）**：本单不引入任何开源库，无需 licenses.md。
    - + 
    - + ## 开发轮实施记录（2026-12-21，run-20261221-040）
    - + 
    - + 结论：dev 已满足全部规格，本单**无源码改动**（不为产出而改码）；本轮工作是把验收条件逐项复核一遍并留痕。
    - + 
    - + - **SPEC-01（声明项目语言）已满足**：工作区（与 dev 同基线）根 package.json 的 `atb` 对象现值为 `{"language": "js", "envVars": ["ATB_DEBUG_CLEANUP"]}`，字段名、取值、放置位置与规格一致。
    - + - **SPEC-02（提示走 JS 路由）两侧均已复核**：分析侧（run-20261221-093652-7ed1 领取回执）此前已实测；开发侧本轮在项目根执行 `atb loop prompt`，输出含「litenvi 引入判定：项目清单符合启用条件（v2 模式；技术栈：Node.js）」与「JS 项目规范（任务创建时快照）」节，无 TypeScript 文件约定，确认开发提示按 JS/Node.js 路由；npm test 收集面仍为 .mjs 通配（`scripts/tests/**/*.test.mjs` 与 `scripts/tests/**/*-tests.mjs`），按 JS 约定新增的 .mjs 用例可被收集。
    - + - **SPEC-03（保留现有能力）已满足**：typescript 5.9.3 与 typescript-eslint 8.55.0 仍在 dependencies（与 dev 一致，`git diff dev -- package.json` 为空），`npm test` 脚本未变；既有守护用例 `scripts/tests/config/package.test.mjs` 10 通过 0 失败。
    - + - **lint 复核**：工作区重新 `npm ci` 后 `npm run lint` → 0 错误 0 警告（退出码 0）。分析轮在 test-cases.md 记录的 `atb/no-unused-runtime-dependencies-in-package` 报 typescript 无导入一条，经复核 dev 基线无此错误（调度员在主仓 dev 240f3dc 复核同为 0 错），此前为工作区环境差异，已在 test-cases.md 该记录旁更正，无需后续单处理。
    - + - **根目录文档**：本单与 dev 的差异只有 3 份条目文档（README / design / test-cases），无根第一层文档改动，条目 README 无需 `atb:root-docs` 登记标记。
    - + 
    - + 
    - + - 旧版 ATB 不认识 `atb.language` 字段时应按未知字段忽略、不影响现有命令；该行为属上游（REQ-20261218-014）范围，本仓库不测。
    - + - 字段取值写错（如 "ts"）会把提示路由回 TypeScript 约定；本单按规格固定为 "js"，人工核对 package.json 时一并确认取值。
    - − **开源选型（REQ-20260909-015）**：动手自研前先评估是否有成熟、维护中的开源库，优先复用——以依赖方式引入
    - − （Node/Web 项目走 npm，Apple 平台走 SPM / CocoaPods），禁止复制开源库源码进项目仓库；仅当库无包分发渠道
    - − 且确需使用时才允许 vendor（内嵌源码），须在 licenses.md 标注复制范围与原因。License 只用开源友好白名单：
    - − MIT / Apache-2.0 / BSD-2-Clause / BSD-3-Clause / ISC / 0BSD / Unlicense；GPL / LGPL / AGPL / SSPL 等
    - − 强传染许可及 License 不明的库禁止引入。自研须写明理由（三选一）：引用了哪些库 / 无合适库的原因 /
    - − 引入成本高于自研的原因。引入开源库须在条目目录维护 licenses.md（库名 / 版本 / 引入方式 / License / 仓库地址），
    - − 未使用开源库的条目不创建该文件。
## 产品文档变更

- 本轮无

## 界面数据

```dev-changes-json
{"itemId":"REQ-20261218-003","commits":2,"excluded":2,"unreadable":[],"lineStats":{"added":0,"modified":0,"deleted":0},"timeline":[{"short":"9cf1e0f","subject":"doc: 创建条目 REQ-20261218-003","config":[],"tests":[],"api":[],"docs":[{"path":"agent-team-board/data/requirements/REQ-20261218-003/README.md","status":"A","lines":{"added":["# REQ-20261218-003 在 package.json 显式声明 ATB 项目语言为 JS","","- 状态：submitted（待人工接受）","- 创建：2026-12-18T08:24:44.725Z","","## 描述","","## 背景","","本库的项目测试使用 .mjs，同时支持 JavaScript 和 TypeScript 调用方或输入。ATB 的项目语言关系到分析与开发提示中的文件生成约定。","","## 痛点","","依赖或工具链信号可能把本仓库识别成 TypeScript 项目，使新增 .test.ts 文件脱离现有测试收集范围。","","## 规格","","- 在支持该配置的 ATB 版本可用后，在根 package.json 声明 \u0060\"atb\": { \"language\": \"js\" }\u0060。","- 验收时用支持该字段的 ATB 生成分析和开发提示，确认项目走 JS 路由，新增测试按仓库现有 .mjs 约定可由 npm test 收集。","- 保留现有 TypeScript 支持、依赖和测试入口。上游依赖为 agent-team-board 的 REQ-20261218-014。","","## 验收标准","","- [ ] （待补充）"],"removed":[],"addedOmitted":0,"removedOmitted":0,"hunks":[{"start":1,"rows":[{"k":"add","t":"# REQ-20261218-003 在 package.json 显式声明 ATB 项目语言为 JS"},{"k":"add","t":""},{"k":"add","t":"- 状态：submitted（待人工接受）"},{"k":"add","t":"- 创建：2026-12-18T08:24:44.725Z"},{"k":"add","t":""},{"k":"add","t":"## 描述"},{"k":"add","t":""},{"k":"add","t":"## 背景"},{"k":"add","t":""},{"k":"add","t":"本库的项目测试使用 .mjs，同时支持 JavaScript 和 TypeScript 调用方或输入。ATB 的项目语言关系到分析与开发提示中的文件生成约定。"},{"k":"add","t":""},{"k":"add","t":"## 痛点"},{"k":"add","t":""},{"k":"add","t":"依赖或工具链信号可能把本仓库识别成 TypeScript 项目，使新增 .test.ts 文件脱离现有测试收集范围。"},{"k":"add","t":""},{"k":"add","t":"## 规格"},{"k":"add","t":""},{"k":"add","t":"- 在支持该配置的 ATB 版本可用后，在根 package.json 声明 \u0060\"atb\": { \"language\": \"js\" }\u0060。"},{"k":"add","t":"- 验收时用支持该字段的 ATB 生成分析和开发提示，确认项目走 JS 路由，新增测试按仓库现有 .mjs 约定可由 npm test 收集。"},{"k":"add","t":"- 保留现有 TypeScript 支持、依赖和测试入口。上游依赖为 agent-team-board 的 REQ-20261218-014。"},{"k":"add","t":""},{"k":"add","t":"## 验收标准"},{"k":"add","t":""},{"k":"add","t":"- [ ] （待补充）"}]}]}},{"path":"agent-team-board/data/requirements/REQ-20261218-003/design.md","status":"A","lines":{"added":["# 设计 — REQ-20261218-003 在 package.json 显式声明 ATB 项目语言为 JS","","> 由 Agent 在 /dev 开发前补充，人可随时批注。","","## 背景","","## 方案","","（技术选型、接口设计、影响面）","","**开源选型（REQ-20260909-015）**：动手自研前先评估是否有成熟、维护中的开源库，优先复用——以依赖方式引入","（Node/Web 项目走 npm，Apple 平台走 SPM / CocoaPods），禁止复制开源库源码进项目仓库；仅当库无包分发渠道","且确需使用时才允许 vendor（内嵌源码），须在 licenses.md 标注复制范围与原因。License 只用开源友好白名单：","MIT / Apache-2.0 / BSD-2-Clause / BSD-3-Clause / ISC / 0BSD / Unlicense；GPL / LGPL / AGPL / SSPL 等","强传染许可及 License 不明的库禁止引入。自研须写明理由（三选一）：引用了哪些库 / 无合适库的原因 /","引入成本高于自研的原因。引入开源库须在条目目录维护 licenses.md（库名 / 版本 / 引入方式 / License / 仓库地址），","未使用开源库的条目不创建该文件。","","## 风险与边界"],"removed":[],"addedOmitted":0,"removedOmitted":0,"hunks":[{"start":1,"rows":[{"k":"add","t":"# 设计 — REQ-20261218-003 在 package.json 显式声明 ATB 项目语言为 JS"},{"k":"add","t":""},{"k":"add","t":"> 由 Agent 在 /dev 开发前补充，人可随时批注。"},{"k":"add","t":""},{"k":"add","t":"## 背景"},{"k":"add","t":""},{"k":"add","t":"## 方案"},{"k":"add","t":""},{"k":"add","t":"（技术选型、接口设计、影响面）"},{"k":"add","t":""},{"k":"add","t":"**开源选型（REQ-20260909-015）**：动手自研前先评估是否有成熟、维护中的开源库，优先复用——以依赖方式引入"},{"k":"add","t":"（Node/Web 项目走 npm，Apple 平台走 SPM / CocoaPods），禁止复制开源库源码进项目仓库；仅当库无包分发渠道"},{"k":"add","t":"且确需使用时才允许 vendor（内嵌源码），须在 licenses.md 标注复制范围与原因。License 只用开源友好白名单："},{"k":"add","t":"MIT / Apache-2.0 / BSD-2-Clause / BSD-3-Clause / ISC / 0BSD / Unlicense；GPL / LGPL / AGPL / SSPL 等"},{"k":"add","t":"强传染许可及 License 不明的库禁止引入。自研须写明理由（三选一）：引用了哪些库 / 无合适库的原因 /"},{"k":"add","t":"引入成本高于自研的原因。引入开源库须在条目目录维护 licenses.md（库名 / 版本 / 引入方式 / License / 仓库地址），"},{"k":"add","t":"未使用开源库的条目不创建该文件。"},{"k":"add","t":""},{"k":"add","t":"## 风险与边界"}]}]}}],"productDocs":[],"entryFields":[]},{"short":"3dfb662","subject":"doc: 在 package.json 显式声明 ATB 项目语言为 JS REQ-20261218-003","config":[],"tests":[],"api":[],"docs":[{"path":"agent-team-board/data/requirements/REQ-20261218-003/README.md","status":"M","lines":{"added":["本库（atb-eslint-plugin）的项目测试全部是 scripts/tests 下的 .mjs 文件，同时以 JavaScript 和 TypeScript 作为调用方与被检输入：依赖声明里有 typescript 5.9.3 与 typescript-eslint 8.55.0，TypeScript 调用方照常受支持。ATB 看板按「项目语言」决定分析与开发提示中的文件生成约定（例如新增测试文件的后缀与收集方式）。","本库是 npm 包且 package.json 带 TypeScript 工具链依赖，只看依赖信号可能被识别成 TypeScript 项目。ATB 支持在 package.json 的 \u0060atb\u0060 字段里显式声明项目语言；该字段属 agent-team-board 本体的能力（上游依赖：REQ-20261218-014）。","","不显式声明语言时，依赖或工具链信号可能把本仓库识别成 TypeScript 项目，分析与开发提示会按 TypeScript 约定生成 .ts 测试文件；这些文件脱离现有「.mjs 由 npm test 收集」的测试约定，新增用例实际跑不到，问题要到全量测试或人工检查才暴露。","**SPEC-01 声明项目语言**：在支持该配置的 ATB 版本可用后，在根 package.json 声明 \u0060\"atb\": { \"language\": \"js\" }\u0060（\u0060atb\u0060 对象内的 \u0060\"language\": \"js\"\u0060）。","**SPEC-02 提示走 JS 路由**：验收时用支持该字段的 ATB 生成分析和开发提示，确认项目走 JS 路由，新增测试按仓库现有 .mjs 约定可由 npm test 收集。","**SPEC-03 保留现有能力**：保留现有 TypeScript 支持、依赖和测试入口。上游依赖为 agent-team-board 的 REQ-20261218-014。","","### 异常流程","","- ATB 版本不支持 \u0060atb.language\u0060 字段时，按上游设计未知字段应被忽略、不影响现有命令；该行为属 agent-team-board（REQ-20261218-014）范围，本仓库不测。","- 字段取值写错（如写成 \"ts\"）会把提示路由回 TypeScript 约定：人工核对 package.json 时确认取值为 \"js\"（见验收条件第 1 条）。","","### 现状核实（2026-12-21，分析轮 run-20261221-093652-7ed1）","","- 规格 SPEC-01 已在 dev 满足：提交 9195fff（BUG-20261221-001 复验提交，2026-12-21 08:43 +0800）已在根 package.json 的 \u0060atb\u0060 对象写入 \u0060\"language\": \"js\"\u0060（现值 \u0060\"atb\": { \"language\": \"js\", \"envVars\": [\"ATB_DEBUG_CLEANUP\"] }\u0060），字段名、取值与放置位置与规格一致。","- 规格 SPEC-02 分析侧已实测：本轮领取回执由 ATB 生成，原文含「litenvi 引入判定：项目清单符合启用条件（v2 模式；技术栈：Node.js）」与「JS 项目规范」节，即本项目已按 JS/Node.js 路由；开发提示侧已由开发轮复核（2026-12-21 run-20261221-040 在项目根执行 \u0060atb loop prompt\u0060，输出同含「v2 模式；技术栈：Node.js」与「JS 项目规范」节，详见 design.md 开发轮实施记录）。","- 规格 SPEC-03 已在 dev 满足：package.json 仍保留 typescript 5.9.3、typescript-eslint 8.55.0 依赖，\u0060npm test\u0060 仍按 \u0060.mjs\u0060 通配收集，测试入口与源码未因声明改动。","","### 验收条件","","- [ ] 根 package.json 存在 \u0060\"atb\": { \"language\": \"js\" }\u0060（SPEC-01；已在 dev 提交 9195fff 中满足）。","- [ ] ATB 生成的分析提示走 JS/Node.js 路由（SPEC-02；本轮分析回执已实测确认，见「现状核实」）。","- [ ] ATB 生成的开发提示按 JS 约定生成 .mjs 测试且可由 npm test 收集（SPEC-02；开发轮 run-20261221-040 已复核通过，见 design.md 开发轮实施记录）。","- [ ] TypeScript 依赖与 .mjs 测试入口保持不变（SPEC-03；dev 现状已满足，收口时人工复核无意外改动）。"],"removed":["本库的项目测试使用 .mjs，同时支持 JavaScript 和 TypeScript 调用方或输入。ATB 的项目语言关系到分析与开发提示中的文件生成约定。","依赖或工具链信号可能把本仓库识别成 TypeScript 项目，使新增 .test.ts 文件脱离现有测试收集范围。","- 在支持该配置的 ATB 版本可用后，在根 package.json 声明 \u0060\"atb\": { \"language\": \"js\" }\u0060。","- 验收时用支持该字段的 ATB 生成分析和开发提示，确认项目走 JS 路由，新增测试按仓库现有 .mjs 约定可由 npm test 收集。","- 保留现有 TypeScript 支持、依赖和测试入口。上游依赖为 agent-team-board 的 REQ-20261218-014。","## 验收标准","- [ ] （待补充）"],"addedOmitted":0,"removedOmitted":0,"hunks":[{"start":7,"rows":[{"k":"ctx","t":""},{"k":"ctx","t":"## 背景"},{"k":"ctx","t":""},{"k":"del","t":"本库的项目测试使用 .mjs，同时支持 JavaScript 和 TypeScript 调用方或输入。ATB 的项目语言关系到分析与开发提示中的文件生成约定。"},{"k":"add","t":"本库（atb-eslint-plugin）的项目测试全部是 scripts/tests 下的 .mjs 文件，同时以 JavaScript 和 TypeScript 作为调用方与被检输入：依赖声明里有 typescript 5.9.3 与 typescript-eslint 8.55.0，TypeScript 调用方照常受支持。ATB 看板按「项目语言」决定分析与开发提示中的文件生成约定（例如新增测试文件的后缀与收集方式）。"},{"k":"ctx","t":""},{"k":"add","t":"本库是 npm 包且 package.json 带 TypeScript 工具链依赖，只看依赖信号可能被识别成 TypeScript 项目。ATB 支持在 package.json 的 \u0060atb\u0060 字段里显式声明项目语言；该字段属 agent-team-board 本体的能力（上游依赖：REQ-20261218-014）。"},{"k":"add","t":""},{"k":"ctx","t":"## 痛点"},{"k":"ctx","t":""},{"k":"del","t":"依赖或工具链信号可能把本仓库识别成 TypeScript 项目，使新增 .test.ts 文件脱离现有测试收集范围。"},{"k":"add","t":"不显式声明语言时，依赖或工具链信号可能把本仓库识别成 TypeScript 项目，分析与开发提示会按 TypeScript 约定生成 .ts 测试文件；这些文件脱离现有「.mjs 由 npm test 收集」的测试约定，新增用例实际跑不到，问题要到全量测试或人工检查才暴露。"},{"k":"ctx","t":""},{"k":"ctx","t":"## 规格"},{"k":"ctx","t":""},{"k":"del","t":"- 在支持该配置的 ATB 版本可用后，在根 package.json 声明 \u0060\"atb\": { \"language\": \"js\" }\u0060。"},{"k":"del","t":"- 验收时用支持该字段的 ATB 生成分析和开发提示，确认项目走 JS 路由，新增测试按仓库现有 .mjs 约定可由 npm test 收集。"},{"k":"del","t":"- 保留现有 TypeScript 支持、依赖和测试入口。上游依赖为 agent-team-board 的 REQ-20261218-014。"},{"k":"add","t":"**SPEC-01 声明项目语言**：在支持该配置的 ATB 版本可用后，在根 package.json 声明 \u0060\"atb\": { \"language\": \"js\" }\u0060（\u0060atb\u0060 对象内的 \u0060\"language\": \"js\"\u0060）。"},{"k":"ctx","t":""},{"k":"del","t":"## 验收标准"},{"k":"add","t":"**SPEC-02 提示走 JS 路由**：验收时用支持该字段的 ATB 生成分析和开发提示，确认项目走 JS 路由，新增测试按仓库现有 .mjs 约定可由 npm test 收集。"},{"k":"ctx","t":""},{"k":"del","t":"- [ ] （待补充）"},{"k":"add","t":"**SPEC-03 保留现有能力**：保留现有 TypeScript 支持、依赖和测试入口。上游依赖为 agent-team-board 的 REQ-20261218-014。"},{"k":"add","t":""},{"k":"add","t":"### 异常流程"},{"k":"add","t":""},{"k":"add","t":"- ATB 版本不支持 \u0060atb.language\u0060 字段时，按上游设计未知字段应被忽略、不影响现有命令；该行为属 agent-team-board（REQ-20261218-014）范围，本仓库不测。"},{"k":"add","t":"- 字段取值写错（如写成 \"ts\"）会把提示路由回 TypeScript 约定：人工核对 package.json 时确认取值为 \"js\"（见验收条件第 1 条）。"},{"k":"add","t":""},{"k":"add","t":"### 现状核实（2026-12-21，分析轮 run-20261221-093652-7ed1）"},{"k":"add","t":""},{"k":"add","t":"- 规格 SPEC-01 已在 dev 满足：提交 9195fff（BUG-20261221-001 复验提交，2026-12-21 08:43 +0800）已在根 package.json 的 \u0060atb\u0060 对象写入 \u0060\"language\": \"js\"\u0060（现值 \u0060\"atb\": { \"language\": \"js\", \"envVars\": [\"ATB_DEBUG_CLEANUP\"] }\u0060），字段名、取值与放置位置与规格一致。"},{"k":"add","t":"- 规格 SPEC-02 分析侧已实测：本轮领取回执由 ATB 生成，原文含「litenvi 引入判定：项目清单符合启用条件（v2 模式；技术栈：Node.js）」与「JS 项目规范」节，即本项目已按 JS/Node.js 路由；开发提示侧已由开发轮复核（2026-12-21 run-20261221-040 在项目根执行 \u0060atb loop prompt\u0060，输出同含「v2 模式；技术栈：Node.js」与「JS 项目规范」节，详见 design.md 开发轮实施记录）。"},{"k":"add","t":"- 规格 SPEC-03 已在 dev 满足：package.json 仍保留 typescript 5.9.3、typescript-eslint 8.55.0 依赖，\u0060npm test\u0060 仍按 \u0060.mjs\u0060 通配收集，测试入口与源码未因声明改动。"},{"k":"add","t":""},{"k":"add","t":"### 验收条件"},{"k":"add","t":""},{"k":"add","t":"- [ ] 根 package.json 存在 \u0060\"atb\": { \"language\": \"js\" }\u0060（SPEC-01；已在 dev 提交 9195fff 中满足）。"},{"k":"add","t":"- [ ] ATB 生成的分析提示走 JS/Node.js 路由（SPEC-02；本轮分析回执已实测确认，见「现状核实」）。"},{"k":"add","t":"- [ ] ATB 生成的开发提示按 JS 约定生成 .mjs 测试且可由 npm test 收集（SPEC-02；开发轮 run-20261221-040 已复核通过，见 design.md 开发轮实施记录）。"},{"k":"add","t":"- [ ] TypeScript 依赖与 .mjs 测试入口保持不变（SPEC-03；dev 现状已满足，收口时人工复核无意外改动）。"}]}]}},{"path":"agent-team-board/data/requirements/REQ-20261218-003/design.md","status":"M","lines":{"added":["本库测试全为 .mjs、TypeScript 仅作为依赖与调用方支持；ATB 按「项目语言」路由分析与开发提示里的文件生成约定。若被识别成 TypeScript 项目，新增测试会按 .ts 约定生成、脱离 npm test 收集范围（详见条目 README）。","","纯声明式配置，不新增脚本、不引入依赖：在根 package.json 既有 \u0060atb\u0060 对象内声明 \u0060\"language\": \"js\"\u0060。该字段的消费方是 ATB 本体（agent-team-board，上游需求 REQ-20261218-014），由它在生成分析与开发提示时按语言路由文件生成约定；本仓库源码不读取该字段，声明不改变测试收集（npm test 仍只收 .mjs），TypeScript 依赖与支持照旧保留。","实际落点（2026-12-21 分析轮核实）：dev 提交 9195fff（BUG-20261221-001 复验提交）已按 atb 核验提示在 \u0060atb\u0060 对象写入 \u0060\"language\": \"js\"\u0060，与本单规格逐字一致。本单没有剩余源码改动，余下工作是人工按 README 验收条件核对提示路由（开发侧待开发领取时复核）。","","**开源选型（REQ-20260909-015）**：本单不引入任何开源库，无需 licenses.md。","","## 开发轮实施记录（2026-12-21，run-20261221-040）","","结论：dev 已满足全部规格，本单**无源码改动**（不为产出而改码）；本轮工作是把验收条件逐项复核一遍并留痕。","","- **SPEC-01（声明项目语言）已满足**：工作区（与 dev 同基线）根 package.json 的 \u0060atb\u0060 对象现值为 \u0060{\"language\": \"js\", \"envVars\": [\"ATB_DEBUG_CLEANUP\"]}\u0060，字段名、取值、放置位置与规格一致。","- **SPEC-02（提示走 JS 路由）两侧均已复核**：分析侧（run-20261221-093652-7ed1 领取回执）此前已实测；开发侧本轮在项目根执行 \u0060atb loop prompt\u0060，输出含「litenvi 引入判定：项目清单符合启用条件（v2 模式；技术栈：Node.js）」与「JS 项目规范（任务创建时快照）」节，无 TypeScript 文件约定，确认开发提示按 JS/Node.js 路由；npm test 收集面仍为 .mjs 通配（\u0060scripts/tests/**/*.test.mjs\u0060 与 \u0060scripts/tests/**/*-tests.mjs\u0060），按 JS 约定新增的 .mjs 用例可被收集。","- **SPEC-03（保留现有能力）已满足**：typescript 5.9.3 与 typescript-eslint 8.55.0 仍在 dependencies（与 dev 一致，\u0060git diff dev -- package.json\u0060 为空），\u0060npm test\u0060 脚本未变；既有守护用例 \u0060scripts/tests/config/package.test.mjs\u0060 10 通过 0 失败。","- **lint 复核**：工作区重新 \u0060npm ci\u0060 后 \u0060npm run lint\u0060 → 0 错误 0 警告（退出码 0）。分析轮在 test-cases.md 记录的 \u0060atb/no-unused-runtime-dependencies-in-package\u0060 报 typescript 无导入一条，经复核 dev 基线无此错误（调度员在主仓 dev 240f3dc 复核同为 0 错），此前为工作区环境差异，已在 test-cases.md 该记录旁更正，无需后续单处理。","- **根目录文档**：本单与 dev 的差异只有 3 份条目文档（README / design / test-cases），无根第一层文档改动，条目 README 无需 \u0060atb:root-docs\u0060 登记标记。","","","- 旧版 ATB 不认识 \u0060atb.language\u0060 字段时应按未知字段忽略、不影响现有命令；该行为属上游（REQ-20261218-014）范围，本仓库不测。","- 字段取值写错（如 \"ts\"）会把提示路由回 TypeScript 约定；本单按规格固定为 \"js\"，人工核对 package.json 时一并确认取值。"],"removed":["**开源选型（REQ-20260909-015）**：动手自研前先评估是否有成熟、维护中的开源库，优先复用——以依赖方式引入","（Node/Web 项目走 npm，Apple 平台走 SPM / CocoaPods），禁止复制开源库源码进项目仓库；仅当库无包分发渠道","且确需使用时才允许 vendor（内嵌源码），须在 licenses.md 标注复制范围与原因。License 只用开源友好白名单：","MIT / Apache-2.0 / BSD-2-Clause / BSD-3-Clause / ISC / 0BSD / Unlicense；GPL / LGPL / AGPL / SSPL 等","强传染许可及 License 不明的库禁止引入。自研须写明理由（三选一）：引用了哪些库 / 无合适库的原因 /","引入成本高于自研的原因。引入开源库须在条目目录维护 licenses.md（库名 / 版本 / 引入方式 / License / 仓库地址），","未使用开源库的条目不创建该文件。"],"addedOmitted":0,"removedOmitted":0,"hunks":[{"start":4,"rows":[{"k":"ctx","t":""},{"k":"ctx","t":"## 背景"},{"k":"ctx","t":""},{"k":"add","t":"本库测试全为 .mjs、TypeScript 仅作为依赖与调用方支持；ATB 按「项目语言」路由分析与开发提示里的文件生成约定。若被识别成 TypeScript 项目，新增测试会按 .ts 约定生成、脱离 npm test 收集范围（详见条目 README）。"},{"k":"add","t":""},{"k":"ctx","t":"## 方案"},{"k":"ctx","t":""},{"k":"ctx","t":"（技术选型、接口设计、影响面）"},{"k":"ctx","t":""},{"k":"del","t":"**开源选型（REQ-20260909-015）**：动手自研前先评估是否有成熟、维护中的开源库，优先复用——以依赖方式引入"},{"k":"del","t":"（Node/Web 项目走 npm，Apple 平台走 SPM / CocoaPods），禁止复制开源库源码进项目仓库；仅当库无包分发渠道"},{"k":"del","t":"且确需使用时才允许 vendor（内嵌源码），须在 licenses.md 标注复制范围与原因。License 只用开源友好白名单："},{"k":"del","t":"MIT / Apache-2.0 / BSD-2-Clause / BSD-3-Clause / ISC / 0BSD / Unlicense；GPL / LGPL / AGPL / SSPL 等"},{"k":"del","t":"强传染许可及 License 不明的库禁止引入。自研须写明理由（三选一）：引用了哪些库 / 无合适库的原因 /"},{"k":"del","t":"引入成本高于自研的原因。引入开源库须在条目目录维护 licenses.md（库名 / 版本 / 引入方式 / License / 仓库地址），"},{"k":"del","t":"未使用开源库的条目不创建该文件。"},{"k":"add","t":"纯声明式配置，不新增脚本、不引入依赖：在根 package.json 既有 \u0060atb\u0060 对象内声明 \u0060\"language\": \"js\"\u0060。该字段的消费方是 ATB 本体（agent-team-board，上游需求 REQ-20261218-014），由它在生成分析与开发提示时按语言路由文件生成约定；本仓库源码不读取该字段，声明不改变测试收集（npm test 仍只收 .mjs），TypeScript 依赖与支持照旧保留。"},{"k":"ctx","t":""},{"k":"add","t":"实际落点（2026-12-21 分析轮核实）：dev 提交 9195fff（BUG-20261221-001 复验提交）已按 atb 核验提示在 \u0060atb\u0060 对象写入 \u0060\"language\": \"js\"\u0060，与本单规格逐字一致。本单没有剩余源码改动，余下工作是人工按 README 验收条件核对提示路由（开发侧待开发领取时复核）。"},{"k":"add","t":""},{"k":"add","t":"**开源选型（REQ-20260909-015）**：本单不引入任何开源库，无需 licenses.md。"},{"k":"add","t":""},{"k":"add","t":"## 开发轮实施记录（2026-12-21，run-20261221-040）"},{"k":"add","t":""},{"k":"add","t":"结论：dev 已满足全部规格，本单**无源码改动**（不为产出而改码）；本轮工作是把验收条件逐项复核一遍并留痕。"},{"k":"add","t":""},{"k":"add","t":"- **SPEC-01（声明项目语言）已满足**：工作区（与 dev 同基线）根 package.json 的 \u0060atb\u0060 对象现值为 \u0060{\"language\": \"js\", \"envVars\": [\"ATB_DEBUG_CLEANUP\"]}\u0060，字段名、取值、放置位置与规格一致。"},{"k":"add","t":"- **SPEC-02（提示走 JS 路由）两侧均已复核**：分析侧（run-20261221-093652-7ed1 领取回执）此前已实测；开发侧本轮在项目根执行 \u0060atb loop prompt\u0060，输出含「litenvi 引入判定：项目清单符合启用条件（v2 模式；技术栈：Node.js）」与「JS 项目规范（任务创建时快照）」节，无 TypeScript 文件约定，确认开发提示按 JS/Node.js 路由；npm test 收集面仍为 .mjs 通配（\u0060scripts/tests/**/*.test.mjs\u0060 与 \u0060scripts/tests/**/*-tests.mjs\u0060），按 JS 约定新增的 .mjs 用例可被收集。"},{"k":"add","t":"- **SPEC-03（保留现有能力）已满足**：typescript 5.9.3 与 typescript-eslint 8.55.0 仍在 dependencies（与 dev 一致，\u0060git diff dev -- package.json\u0060 为空），\u0060npm test\u0060 脚本未变；既有守护用例 \u0060scripts/tests/config/package.test.mjs\u0060 10 通过 0 失败。"},{"k":"add","t":"- **lint 复核**：工作区重新 \u0060npm ci\u0060 后 \u0060npm run lint\u0060 → 0 错误 0 警告（退出码 0）。分析轮在 test-cases.md 记录的 \u0060atb/no-unused-runtime-dependencies-in-package\u0060 报 typescript 无导入一条，经复核 dev 基线无此错误（调度员在主仓 dev 240f3dc 复核同为 0 错），此前为工作区环境差异，已在 test-cases.md 该记录旁更正，无需后续单处理。"},{"k":"add","t":"- **根目录文档**：本单与 dev 的差异只有 3 份条目文档（README / design / test-cases），无根第一层文档改动，条目 README 无需 \u0060atb:root-docs\u0060 登记标记。"},{"k":"add","t":""},{"k":"ctx","t":"## 风险与边界"},{"k":"add","t":""},{"k":"add","t":"- 旧版 ATB 不认识 \u0060atb.language\u0060 字段时应按未知字段忽略、不影响现有命令；该行为属上游（REQ-20261218-014）范围，本仓库不测。"},{"k":"add","t":"- 字段取值写错（如 \"ts\"）会把提示路由回 TypeScript 约定；本单按规格固定为 \"js\"，人工核对 package.json 时一并确认取值。"}]}]}}],"productDocs":[],"entryFields":[]}],"config":[],"deps":{"files":[],"added":[],"changed":[],"removed":[]},"tests":[],"api":[],"docs":[{"path":"agent-team-board/data/requirements/REQ-20261218-003/README.md","status":"A"},{"path":"agent-team-board/data/requirements/REQ-20261218-003/design.md","status":"A"}],"productDocs":[],"entryFields":[],"testCases":{"total":null,"invalidRefs":[]}}
```
