# 设计 — REQ-20261215-004 仓库扫描规则与测试命名约定支持 TypeScript

> 由 AI 分析（refine）阶段补充，人可随时批注。实现细节由 /dev 阶段按本方案落地。

## 背景

三个扫描分析库与多条规则的命名约定只认 JS 形态（详见 README 背景）。本单是「工厂接入 TypeScript」分两步的第二步：第一步（REQ-20261215-003）解决工厂受管范围与解析器接线；本单解决扫描面、命名约定与锚点识别对 TS 形态的支持。

## 方案

### 决策 1：扩展名集合与 sourceType

- 受管 TS 扩展集合：`ts`、`mts`、`cts`、`tsx`（与 REQ-20261215-003 的受管范围一致）。
- sourceType：`.cts` 视为 CommonJS（与 `.cjs` 同口径），其余 TS 扩展按 ESM module 解析。
- `.tsx` 需 jsx 解析支持，按 typescript-eslint 的要求在解析选项中启用，实现时验证。

### 决策 2：解析器一致性（对应 SPEC-01）

分析库按目标文件扩展名取解析器，不再一律沿用锚点文件的解析器：

- js 系目标：沿用现状（锚点 `context.languageOptions.parser`，默认 Espree）。
- TS 系目标：使用工厂给 .ts 文件配置的 typescript-eslint 解析器（REQ-20261215-003 引入的运行时依赖，单一来源；解析器实例与工厂共用，不做第二份）。
- 回退口径：TS 解析器不可用（依赖未安装）时回退传入解析器尝试，仍失败按现有显式报告口径（unresolvableMembers / binTestAnalysisFailed / configTestNoRead 等），不静默跳过。该回退保证本单可独立于 003 的依赖落地而不产生假绿。
- 实现载体建议：命名约定共享模块同层提供「按扩展名取解析器」的内部路由，三个分析库与三条锚定规则共用；不在每个规则里各写一份。

### 决策 3：命名约定单一来源（对应 SPEC-03）

新建共享模块（建议 `scripts/lib/naming-conventions.mjs`）统一定义：

| 约定 | 定义 |
| --- | --- |
| 根配置锚 | `eslint.config.mjs`、`eslint.config.ts` |
| 入口/bin 覆盖测试 | `<入口名去扩展名>-<后缀>-tests.(mjs\|ts\|mts\|cts)`，后缀段非空 |
| 配置守护测试 | `<配置名去扩展名>.test.(mjs\|ts\|mts\|cts)`；SKILL.md → `<技能目录名>.test.(...)` |
| 入口名去扩展名集合 | js/mjs/cjs/ts/mts/cts/tsx |
| 测试文件身份 | `.test.[cm]?js`、`.test.(ts\|mts\|cts)`、`-tests.(mjs\|ts\|mts\|cts)` |

改造点（现状 → 引用共享模块）：exports-test-analysis 的 `tail = '-tests.mjs'` 与 base 去尾正则、no-missing-bin-tests 的 `CANDIDATE_SUFFIX` 与 `ROOT_CONFIG`、no-missing-config-tests / no-missing-exports-tests 的 `ROOT_CONFIG`、config-test-analysis 的 `i_configTestName` 与根配置登记、test-entry-analysis 的 `i_resolveTestModule` 候选、no-undeclared-entry-in-test / no-test-case-imports-in-test 的识别正则、no-undeclared-dependencies-imports 的 `isDevFile`、attributions 的 `i_entryFacesOf` 根配置入口面、配置工厂根配置块 files、no-unused-exports / no-unused-runtime-dependencies-in-package 的 `JS_EXT` 扫描集合与 `f_resolveModule` 候选。

### 决策 4：TS 特有导入导出形态口径（README「待分析阶段决定」项）

- `import type { X }` / `import { type X }`：计入 X 的消费（类型消费是真实消费）。文本扫描正则天然命中；AST 消费路径同样按导入名计入。
- `export = <expr>`：视为 default 形态的整模块导出——no-unused-exports 按 default 导出面处理（不报具体成员名）；exports-test-analysis 成员识别把目标表达式按值形态展开。
- `namespace` 导出（TSNamespaceExportDeclaration）与 `declare namespace`：namespace 名计入导出面，消费按名字匹配。
- 重导出（`export { x } from './y.ts'`）：沿用既有 re-export 追踪，说明符解析按决策 5 扩展后对 TS 项目生效。
- 装饰器、枚举、类型注解：解析通过后不影响成员识别口径（类方法仍按 MethodDefinition 字面键识别）。

### 决策 5：模块目标解析（对应 SPEC-02）

- 无扩展名说明符：既有 js 系候选（`.js/.mjs/.cjs`、`index.*`）保持在前，补齐 `.ts/.mts/.cts/.tsx` 与对应 `index.*`。
- 显式 `.js/.mjs/.cjs` 说明符：同名目标存在时照旧直接命中；不存在时补齐同名 `.ts/.mts/.cts/.tsx`（TS NodeNext 口径，覆盖 `.js → .ts` 的 TS 项目惯用写法）。
- 纯 JS 项目：不存在同名 TS 文件，候选是超集、命中结果与现状一致，无行为变化。

### 开源选型

本单不新引入开源库；TS 解析器依赖 typescript-eslint 与 typescript，由 REQ-20261215-003 按运行时依赖引入并登记 licenses.md（Apache-2.0 / MIT，白名单内），本单复用同一依赖，不重复引入、不复制源码。

## 影响面（反查清单）

改动入口为「命名约定 + 模块解析 + 扫描扩展集合 + 锚点识别」，按 v2 要求反查全部调用方测试文件：

| 既有测试文件 | 是否受影响 | 核查依据 |
| --- | --- | --- |
| scripts/tests/export/no-missing-exports-tests.test.mjs | 不受影响 | 全部覆盖文件为 `-tests.mjs` 形态，尾集合扩展为超集，匹配结果不变 |
| scripts/tests/export/no-missing-bin-tests.test.mjs | 不受影响 | 候选全为 `-tests.mjs`；TS 变体是新增分支 |
| scripts/tests/export/no-missing-config-tests.test.mjs | 不受影响 | 守护测试全为 `.test.mjs` 名，主名保持不变 |
| scripts/tests/export/no-unused-exports.test.mjs | 不受影响 | 夹具均为纯 JS 项目，无同名 TS 文件，解析候选超集不影响命中 |
| scripts/tests/export/no-unused-runtime-dependencies-in-package.test.mjs | 不受影响 | 夹具源码全为 js 系 |
| scripts/tests/export/no-undeclared-dependencies-imports.test.mjs | 不受影响 | 夹具无 eslint.config.ts |
| scripts/tests/export/module-graph.test.mjs（no-import-cycles） | 不受影响 | 夹具边均显式 .mjs，解析候选超集不影响 |
| scripts/tests/export/no-undeclared-entry-in-test.test.mjs | 不受影响 | 既有识别形态 `.test.[cm]?js` / `-tests.mjs` 保留 |
| scripts/tests/export/config.test.mjs | **受影响（首轮漏查，复分析补录）** | 第 134 行对根配置规则块 `files` 的 deepEqual 旧锚定断言仅含 `eslint.config.mjs`，与已确认 SPEC-04 / SC-11（files 须含 `eslint.config.ts`，config.mjs 实现为双形态）直接冲突；按新规格更新为双形态断言，见 test-cases.md「修订记录」 |
| 本仓自身（npm run lint） | 不受影响 | 本仓测试与配置全为 js 系形态，锚点为 eslint.config.mjs |

开发实现后须全量跑 `npm test` 复核上表（本单红灯用例验证范围按 litenvi v2 只跑 lint 与本单关联用例）。

## 风险与边界

- **命名口径对齐**：REQ-20261214-003 未定稿；本单落地后若该单定出不同口径，由后做方对齐（README 已写明）。风险可控：约定收敛单一模块后，对齐只需改一处。
- **`.js → .ts` 补齐的误命中**：仅在同名 js 系目标不存在时才尝试 TS 候选，纯 JS 项目无同名 TS 文件，不会改变结论。
- **解析器回退**：003 依赖未就绪时 TS 目标走回退解析器；真 TS 语法此时仍显式报解析失败，不产生假绿（红灯用例以纯 JS 语法内容隔离了该依赖）。
- **`.tsx` 的 jsx 解析细节**、**TS 语法 AST 级行为**（export = / namespace / 装饰器）依赖 typescript-eslint 可用后验证，用例随 003 依赖就绪补充登记（见 test-cases.md 未覆盖范围）。

## 实施记录（dev，2026-12-15）

按本方案落地完成；命名约定收敛到新共享模块 `scripts/lib/naming-conventions.mjs`（根配置锚双形态、覆盖测试名 `i_isCoverTestName`、守护测试名 `i_configTestName/i_configTestNames`、测试文件身份 `i_isDotTestName/i_isSuffixTestsName/i_isTestFileName`、入口名去扩展名 `i_entryBaseName`、模块目标候选 `i_moduleCandidatesOf`、解析器路由 `i_parserOf/i_parseOptionsOf`——typescript-eslint 懒加载单例，未安装回退传入解析器）。

改造点：exports-test-analysis（f_indexModule 解析路由、.cts 同 CJS、base 去尾、i_exportsTestFiles）、test-entry-analysis（i_resolveTestModule 候选、f_load 解析路由）、config-test-analysis（根配置双形态登记、守护名、证据解析路由）、no-missing-bin-tests / no-missing-config-tests / no-missing-exports-tests（双锚点 + TS 变体候选）、no-unused-exports / no-unused-runtime-dependencies-in-package（扫描集合 + 候选）、no-undeclared-dependencies-imports（isDevFile 双形态）、no-undeclared-entry-in-test / no-test-case-imports-in-test（身份集合）、no-import-cycles（f_references 解析路由）、attributions i_entryFacesOf（双形态根配置入面）、config.mjs 根配置块 files。README 布局契约与命名约定说明已同步（SPEC-07）。

实现期修正两处自查问题（不涉及用例）：模块候选保持各既有实现的 js 系次序（i_resolveTestModule 交织次序、no-unused-exports 先文件后 index）并只认真实文件（isFile，防目录命中）；i_entryFacesOf 根配置登记沿既有无条件口径（虚拟文件名的既有用例依赖）。

验证：`npm run lint` 0 错误 0 警告；`npm test` 全量 1305 例，1301 通过，4 失败——全部为用例文档问题（见下节），无实现缺陷遗留。

## 用例文档问题清单（交回分析，2026-12-15 dev）

实施后实证以下已登记用例/既有用例自身有误，按流程交回分析修订，dev 不改用例：

1. **SC-03**（ts-scan-tests.mjs `test_valid_TS入口的覆盖锚去掉扩展名后命中约定命名`）：覆盖文件夹具名为 `greet-checks.mjs`，缺 `-tests` 尾段，不符合 SPEC-03 自身约定 `<入口名去扩展名>-<后缀>-tests.(mjs|ts|mts|cts)`（既有确认用例均为 `entry-core-tests.mjs` 形态）；「无报告」预期在该名下不可达成。应改为 `greet-checks-tests.mjs` 一类合规名。
2. **SC-04**（`test_valid_export覆盖文件接受TS变体命名`）：同上，夹具 `greet-checks.ts` 缺 `-tests` 尾段，应改为 `greet-checks-tests.ts` 一类 TS 变体合规名。
3. **SC-07**（`test_invalid_TS变体命名测试文件被入口纪律识别`）：预期 messageId `missingBinEntry`，但 bin 分区驱动「不在 bin 声明且不在 testDir 内」的目标按既有语义报 `undeclaredEntry`——既有确认用例 no-undeclared-entry-in-test.test.mjs「invalid：bin 分区非 bin 目标报告」对同形态断言 `undeclaredEntry`（该文件第 65 行）。实施后实测本例报 1 条 `undeclaredEntry`。预期应改为 `undeclaredEntry`，或改夹具（驱动 testDir 内目标）保留 `missingBinEntry` 预期。
4. **config.test.mjs「valid：最佳模板默认包含清单检查」**（既有用例，design 影响面反查清单遗漏该文件）：第 134 行 `assert.deepEqual(f_ruleBlock(config, 'atb/no-missing-config-tests').files, ['eslint.config.mjs'])` 与本单已确认规格 SPEC-04 / 已登记红灯用例 SC-11（files 须含 `eslint.config.ts`）直接冲突，属规格演进后未同步的旧锚定断言，需分析阶段按新规格更新（如改为含两形态的断言）。

其余 9 例（SC-01/02/05/06/08/09/10/11/12/13 中的通过项）与本单实现一致转绿；失败 4 例修复用例文档后无需改动实现即可通过（3 例由夹具/预期修正达成，1 例由既有断言按新规格更新达成）。

## 复分析修订记录（refine，2026-12-15，run-20261215-220039-1286）

逐条核实 dev 交回的 4 处用例缺陷，全部属实并完成修订（详表见 test-cases.md「修订记录」，逐条证据如下）：

1. **SC-03 夹具命名（属实，已修订）**：共享约定 `i_isCoverTestName`（scripts/lib/naming-conventions.mjs 第 42-45 行）要求 `<base>-<后缀>-tests.(mjs|ts|mts|cts)`，`greet-checks.mjs` 缺 `-tests` 尾不满足自身 SPEC-03，「无报告」预期不可达成。夹具改为 `greet-checks-tests.mjs`（base `greet` + 后缀 `checks` + `-tests` 尾），测试意图（入口名去 `.ts` 尾后命中覆盖锚）不变。
2. **SC-04 夹具命名（属实，已修订）**：同上，`greet-checks.ts` → `greet-checks-tests.ts`。SPEC-03 的 TS 变体指 `-tests` 尾的 TS 扩展变体，非去掉 `-tests` 尾。
3. **SC-07 预期 messageId（属实，已修订）**：规则实现（scripts/rules/no-undeclared-entry-in-test.mjs 第 163-170 行）中，bin 分区驱动目标「不在 bin 声明且不在 testDir 内」报 `undeclaredEntry`，`missingBinEntry` 仅在分区无任何有效入口证据时报出。本例场景驱动 `scripts/other.mjs` 属前者；既有确认用例 no-undeclared-entry-in-test.test.mjs 第 58-68 行对同形态断言 `undeclaredEntry`。预期改为 `undeclaredEntry`，夹具与测试意图（TS 变体命名被识别并受入口纪律检查）不变。
4. **config.test.mjs 第 134 行旧锚定（属实，已修订）**：首轮 design 影响面反查清单漏查该文件（已在上表补录）。实现根配置块 `files: ['eslint.config.mjs', 'eslint.config.ts']`（config.mjs 第 215 行）与已确认 SPEC-04 / 已登记红灯用例 SC-11 一致且实现后 SC-11 转绿；旧断言 `deepEqual(files, ['eslint.config.mjs'])` 属规格演进后未同步的旧锚定，按新规格更新为双形态断言，非迁就实现——规格与实现互相印证。

修订只涉及测试文件与夹具（ts-scan-tests.mjs、config.test.mjs:134）与条目文档，未改动 scripts/rules、scripts/lib 业务实现。验证：`npx eslint . --max-warnings 0` 0 错误 0 警告；`node --test scripts/tests/export/ts-scan-tests.mjs` 13 例全绿；`node --test scripts/tests/export/config.test.mjs` 51 例全绿；全量 `npm test` 1305 例全绿。
