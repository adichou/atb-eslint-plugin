# REQ-20261215-004 仓库扫描规则与测试命名约定支持 TypeScript

- 状态：accepted（AI 分析已完善，待人工排期）
- 创建：2026-12-15T02:04:41.298Z
- 依赖：REQ-20261215-003（配置工厂接入 TypeScript，第一步；其 typescript-eslint 运行时依赖同时是本单 TS 解析器的来源）

## 背景

工厂接入 TS 解析器（REQ-20261215-003，第一步）之后，仍有一批规则看不到 TS 文件。核实代码现状：

- 三个仓库扫描分析库不经 ESLint 配置的解析器管线取目标文件语法，而是拿锚点文件（eslint.config.mjs，JS）上挂的解析器去直读源码：`exports-test-analysis`（入口成员识别与覆盖证据）、`test-entry-analysis`（测试入口静态调用分析、模块目标解析）、`config-test-analysis`（配置守护证据）。遇到 .ts 入口、.ts 守护测试或 .ts 辅助模块时解析失败，按「解析失败」显式提示或直接跳过。
- 测试文件命名尾巴在多处写死：`-tests.mjs`（exports-test-analysis 的覆盖定位、no-missing-bin-tests 的候选过滤、no-undeclared-entry-in-test 与 no-test-case-imports-in-test 的测试文件识别）、`.test.mjs`（config-test-analysis 的守护测试命名）、`eslint.config.mjs`（三条锚定规则、no-undeclared-dependencies-imports 的开发代码认定、attributions 的入口面登记、配置工厂的根配置块接线）。入口名去扩展名只剥 `.js/.mjs/.cjs`。
- 受影响的检查面：no-missing-bin-tests、no-missing-exports-tests、no-missing-config-tests、no-unused-exports、no-unused-runtime-dependencies-in-package、no-undeclared-dependencies-imports、no-import-cycles，以及 no-undeclared-entry-in-test / no-test-case-imports-in-test 的测试文件身份识别。

首个消费方：idiom-defense（Cocos Creator 3.8 微信小游戏，TypeScript，见 REQ-20261215-003）。它的组件脚本、配置与测试都在 TS 形态下，本单覆盖的扫描与命名能力对它直接可见。

## 痛点

TS 项目接入本插件后：

1. bin 命令、公开导出、关键配置即使完全没有测试覆盖，规则也查不出来（锚点不激活、入口解析失败、覆盖文件命名对不上），守护形同虚设——这正是这些规则要防的「新增后没有用例也全绿」。
2. 反向误报：导出实际被 .ts 文件消费、运行时依赖实际被 .ts 文件使用，规则仍报死导出 / 未使用依赖，逼用户删代码或加豁免。
3. 命名尾巴散落多处，将来每改一次约定（如本次扩展 TS 变体）都要逐处找、逐处改，漏一处就出现「同一份夹具这条规则认、那条规则不认」的口径漂移。
4. 用 eslint.config.ts 的项目（TypeScript 项目常见形态）三条锚定规则整体静默失效，且没有任何提示。

## 规格

以下编号同时用于验收标准与用例映射；每条写明适用条件、用户可见结果与数据结果。

### SPEC-01 分析库 TS 解析通路

exports-test-analysis、test-entry-analysis、config-test-analysis 三个分析库对扩展名为 `.ts`/`.mts`/`.cts`/`.tsx` 的文件按与工厂给文件配置的一致的解析器完成解析与成员识别；js 系文件（`.js`/`.mjs`/`.cjs`）的现有解析行为不变。TS 解析器（typescript-eslint，随 REQ-20261215-003 以运行时依赖引入）不可用时回退传入解析器，仍失败才按现有「解析失败显式报告」口径给出可定位提示（unresolvable / analysisFailed），不静默跳过。

### SPEC-02 模块目标解析识别 TS

模块说明符解析（test-entry-analysis 的 `i_resolveTestModule` 及 no-unused-exports 等同口径实现）识别 TS 目标：无扩展名说明符在既有 js 系候选之外补齐 `.ts`/`.mts`/`.cts`/`.tsx`（含 `index.*`）候选；显式 `.js`/`.mjs`/`.cjs` 说明符在同名目标不存在时按 TS NodeNext 语义补齐同名 `.ts`/`.mts`/`.cts`/`.tsx` 候选。纯 JS 项目（不存在同名 TS 文件）的解析结果与现状完全一致。

### SPEC-03 测试命名约定 TS 变体且单一来源

命名约定收敛到一处共享定义，各规则与分析库引用，不在多个文件重复写尾巴：

- 入口 / bin 覆盖测试：`<入口名去扩展名>-<后缀>-tests.(mjs|ts|mts|cts)`，后缀段非空；
- 配置守护测试：`<配置名去扩展名>.test.(mjs|ts|mts|cts)`，SKILL.md 按技能目录名（沿用现状）；
- 入口名去扩展名集合：js/mjs/cjs/ts/mts/cts/tsx；
- 测试文件身份识别（no-undeclared-entry-in-test 分区纪律、no-test-case-imports-in-test 互导禁令）：`.test.[cm]?js`、`.test.(ts|mts|cts)`、`-tests.(mjs|ts|mts|cts)`。

### SPEC-04 ESLint 配置入口支持 eslint.config.ts

根配置入口识别 `eslint.config.mjs` 与 `eslint.config.ts` 两种形态：no-missing-bin-tests、no-missing-config-tests、no-missing-exports-tests 三条锚定规则在 `.ts` 锚上照常激活并报告；配置守护登记仓库中实际存在的根配置文件（存在才要求）；no-undeclared-dependencies-imports 把 eslint.config.ts 与 .mjs 同口径识别为开发代码（devDependencies 合法，未声明依赖照抓）；attributions 入口面登记把实际存在的根配置计入导入面；配置工厂的根配置规则块 files 同步覆盖 eslint.config.ts。

### SPEC-05 七条规则能发现 TS 文件参与的违规

no-missing-bin-tests、no-missing-exports-tests、no-missing-config-tests、no-unused-exports、no-unused-runtime-dependencies-in-package、no-undeclared-dependencies-imports、no-import-cycles 逐条提供 TS 项目夹具用例：bin/export 覆盖命名、配置守护、死导出消费图、依赖使用扫描、开发代码认定、依赖环建图均把 TS 文件与 TS 目标解析计入，确认该报的报、已覆盖的不误报。真 TS 语法（类型注解、装饰器等）的 AST 级夹具依赖 REQ-20261215-003 的解析器接线，归入其范围（见未覆盖范围）。

### SPEC-06 TS 变体命名的测试文件身份

测试目录内以 TS 变体命名（`-tests.ts`、`.test.ts` 等，按 SPEC-03 集合）的文件按测试文件对待：no-undeclared-entry-in-test 的分区入口纪律逐例生效，no-test-case-imports-in-test 的测试互导禁令覆盖它们；不因扩展名不同而绕过检查。

### SPEC-07 仓库布局契约同步

README 的仓库布局契约与命名约定说明同步更新为含 TS 形态（解析扩展集合、测试文件命名变体、根配置入口形态），与实现口径一致。

### 界面展示

不涉及界面改动：本条目是 ESLint 插件的仓库扫描规则与命名约定改造，全部改动为开发期静态检查能力，无任何界面、控件或交互变化。文中「布局」一词仅指仓库布局契约（目录结构与文件命名约定），与界面布局无关。

## 验收标准

- [ ] SPEC-01 三个分析库按统一扩展集合（ts/mts/cts/tsx）解析 TS 文件，解析器与工厂一致，js 系行为不变；解析器不可用时回退并显式报告。
- [ ] SPEC-02 模块说明符解析补齐 TS 候选（无扩展名 + .js→.ts NodeNext 口径），纯 JS 项目行为不变。
- [ ] SPEC-03 测试命名约定扩展出 TS 变体并收敛单一来源（覆盖测试、守护测试、测试文件识别、去扩展名集合）。
- [ ] SPEC-04 eslint.config.ts 作为根配置入口被三条锚定规则、配置守护、开发代码认定、入口面登记与工厂接线识别。
- [ ] SPEC-05 七条规则逐条有 TS 项目夹具用例，能发现 TS 文件参与的违规且不误报已覆盖场景。
- [ ] SPEC-06 TS 变体命名的测试文件受入口纪律与互导禁令约束。
- [ ] SPEC-07 README 仓库布局契约同步更新。

## 待确认与对齐

- 与 REQ-20261214-003（统一 bin、config 和 export 分区的测试文件命名与递归校验）的最终命名口径保持一致：该单尚未定稿，本单按上文 SPEC-03 先行落地 TS 变体，REQ-20261214-003 后做时以其定稿口径为准对齐（两条需求谁先做由后做的对齐）。
- TS 特有的导入与导出形态口径已在 design.md 定稿（import type 计入消费、`export =` 按 default 面处理、namespace 导出名计入导出面、重导出沿既有追踪）；其 AST 级可执行用例依赖 REQ-20261215-003 的解析器依赖可用后补充登记。
