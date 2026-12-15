# 设计 — REQ-20261215-003 配置工厂接入 TypeScript，让 atb 规则检查 .ts 与 .tsx 文件

> 由 Agent 在 /dev 开发前补充，人可随时批注。本稿为分析侧记录：方案要点、影响面与风险清单；
> 实现细节由开发阶段补充，实施要点同步写入本文件作为实施记录。

## 背景

- 配置工厂（`scripts/config.mjs`）各规则块 `files` 写死 js/mjs/cjs 三扩展名 glob，无 TS 解析器，
  atb 规则在 TS 项目里静默失效。规格与验收条件见 README 的 SPEC-01 ～ SPEC-06。
- 本单只扩大受管面与接线 TS 解析器；三个仓库扫描分析库的 Espree 直解析与 .mjs 命名约定归下一条
  需求，本单不改 `scripts/lib/`。

## 方案

（技术选型、接口设计、影响面）

**开源选型（REQ-20260909-015）**：动手自研前先评估是否有成熟、维护中的开源库，优先复用——以依赖方式引入
（Node/Web 项目走 npm，Apple 平台走 SPM / CocoaPods），禁止复制开源库源码进项目仓库；仅当库无包分发渠道
且确需使用时才允许 vendor（内嵌源码），须在 licenses.md 标注复制范围与原因。License 只用开源友好白名单：
MIT / Apache-2.0 / BSD-2-Clause / BSD-3-Clause / ISC / 0BSD / Unlicense；GPL / LGPL / AGPL / SSPL 等
强传染许可及 License 不明的库禁止引入。自研须写明理由（三选一）：引用了哪些库 / 无合适库的原因 /
引入成本高于自研的原因。引入开源库须在条目目录维护 licenses.md（库名 / 版本 / 引入方式 / License / 仓库地址），
未使用开源库的条目不创建该文件。

### 选型结论（分析侧）

- 解析器用 typescript-eslint（`typescript-eslint` 统一入口包，MIT），TypeScript 编译器用 `typescript`
  （Apache-2.0），均在 License 白名单；两者以 runtime dependencies 引入并在条目 licenses.md 登记
  （库名 / 版本 / 引入方式 / License / 仓库地址）。
- 「类型感知解析」（projectService / tsconfig 绑定）不默认启用：消费方（idiom-defense）只要求语法
  可解析；是否开放为可选能力由开发阶段在 design.md 给出耗时对比后决定，未决定前不接线。

### 接线要点（分析侧建议）

- js/mjs/cjs 块保持现状（Espree + 三扩展名 glob），这是 SPEC-01「现有 js/mjs/cjs 项目的检查结果
  不变」的硬约束：`.cjs` 按 commonjs 推断、
  `.mjs`/`.js` 按清单 type 推断等行为不得改变，因此不能把 ts/tsx 直接并进现有块的 `files`（块级
  `languageOptions.parser` 会波及 JS 文件）。
- ts/tsx 以独立解析面块覆盖同一批规则（files 为 `**/*.ts`、`**/*.tsx` 及 testDir/browserDir 对应
  glob 形态），`languageOptions.parser` 用 typescript-eslint 解析器；`.tsx` 需启用 JSX。内置忽略
  八层与插件注册块不动。
- 依赖声明注意：`no-unused-runtime-dependencies-in-package` 按裸导入扫描依赖使用，`typescript` 若
  无任何导入会被清单规则报「无用运行时依赖」，开发时需让依赖扫描认定其已使用（如在工厂内显式引用）
  或在规则内处理解析器伴生依赖的认定，避免清单自检误报。

## 风险与边界

- **规则级误报风险清单（SPEC-03 逐规则矩阵重点核对）**：
  - `atb/no-unused-imports`：`import type` 的使用位置在类型注解里，引用计数是否计入类型引用需实测；
  - `atb/no-wrong-access-level` / `no-unused-file-private-codes`：类声明、类方法、enum、declare 字段
    等形态是否按既有级别口径判定；
  - `atb/no-import-cycles`：模块图对 `.ts` 相对导入的解析与 `resolveJsonModule` JSON 导入的处理；
  - `atb/no-undeclared-dependencies-imports`：`.ts` 相对导入与包导入的路径解析同口径。
  - 上述规则如存在误报/漏报：本单内逐条修正，或在 design.md 记明原因归到下一步。
- **分析已登记红灯用例只锁解析面与代表性规则**（受管、可解析、代表规则的报与不报），逐规则行为由
  开发阶段的 TS 用例矩阵覆盖登记；不得因矩阵扩充放宽本单登记用例的断言。
- **既有用例影响**：受管面扩大影响的既有用例与修订动作见 test-cases.md「用例影响与修订说明」；
  JS 块形态断言已锚定 JS 侧，TS 块的插入位置不再影响既有断言。
- **边界**：本单允许并预期修正 atb 规则对 TS 语法的误报/漏报（属验收标准 2）；`scripts/lib/` 的三个
  仓库扫描分析库（exports-test-analysis、test-entry-analysis、config-test-analysis）不在本单范围，
  归下一条需求处理。

## 实施记录（开发阶段）

### 工厂与解析面（scripts/config.mjs）

- 新增 `f_familyBlocks(globs, roleGlobs, languageOptions)` 受管规则序列生成器：同一批规则块对
  JS 与 TS 两个文件家族各产出一份，家族间块级 `languageOptions` 隔离。JS 家族传
  `jsLanguage = { ecmaVersion: 'latest' }`，产出与改造前逐块同形（files 三扩展名、解析面、
  规则参数原样），`config.test.mjs` 51 例全绿证明 JS 侧行为未变（SPEC-01 硬约束）。
- TS 家族传 `tsLanguage = { ecmaVersion: 'latest', parser: tsEslint.parser }`（typescript-eslint
  8.55.0 统一入口的 parser）。`.tsx` 的 JSX 由 typescript-estree 按文件名自动启用，不额外传
  `ecmaFeatures.jsx`，`.ts` 不开放 JSX。基线 no-undef 块与 browserDir 覆盖块的 ignores/globals
  形态与 JS 家族逐块同构；testDir 的两个测试规则块（入口纪律 + 测试质量）也产出 TS 家族镜像块
  （files 为 `testDir/**/*.ts`、`testDir/**/*.tsx`）。
- 规则 ID 由「全局唯一」改为「家族内唯一」：同名块按家族分列、files 无交集（基线与浏览器覆盖块
  靠 ignores 隔离），块间无覆盖语义。`config.test.mjs` 的唯一性断言同步修订为同名块覆盖语义校验
  （同名块 files 有交集时交集必须被其中一块的 ignores 全量豁免），强度不减反增；修订已登记到
  test-cases.md「用例影响与修订说明」。
- TS 解析实测（开发期）：七类 TS 语法（类型注解 / import type / 枚举 / 非空断言 / 类字段访问
  修饰符 / 旧式装饰器 / resolveJsonModule 式 JSON 导入）与 .tsx JSX 全部无 fatal（SC-01 ～ SC-03
  锁定）；作用域分析对 import type 的类型注解引用、装饰器引用、枚举成员引用均计入，
  no-unused-vars 交叉验证一致。

### 规则级 TS 修正（SPEC-03 / design 风险清单逐项）

| 规则 | 修正 | 归因 |
| --- | --- | --- |
| no-unused-imports | 无需修正：scope-manager 对 import type 的类型注解引用计数准确（矩阵用例锁定） | 风险清单第一项，实测无误报 |
| no-unused-file-private-codes | 无需修正：装饰器引用与 interface 类型引用计入引用计数（矩阵用例锁定） | 类/enum 形态实测无误报 |
| no-wrong-access-level | 无需修正：类、enum、interface、type alias 形态按既有口径判定（矩阵用例锁定） | 同上 |
| no-undeclared-dependencies-imports | 无需修正：.ts 的裸导入三级链与 JS 同口径（矩阵用例锁定） | .ts 路径解析实测同口径 |
| no-unused-runtime-dependencies-in-package | 依赖扫描扩展 .ts/.tsx（此前 TS 项目依赖只被 TS 文件导入会误报死依赖）；新增 peer 伴生认定——已使用依赖的安装清单 peerDependencies 视为已使用（typescript-eslint 消费 typescript 的伴生形态），伴生清单缺失不猜测照报 | 扫描面漏 TS 源码 + typescript 无直接导入会被自检误报（design 接线要点预告的开发提示） |
| no-unused-exports | 消费图扫描与相对说明符解析认 .ts/.tsx（此前 TS 跨文件消费不可见，整面误报死导出） | 消费图漏 TS 源码 |
| no-import-cycles | 非 JS/TS 目标（resolveJsonModule 式 JSON 导入）按数据叶子处理返回空引用集，不再解析 JSON 文本报「无法分析依赖」；模块图直解析时按扩展名给 .tsx 开 JSX | JSON 导入误报 graphAnalysisFailed + .tsx 建图解析 |
| no-undeclared-entry-in-test / no-test-case-imports-in-test / no-wrong-exports-in-package | 测试文件识别 `\.[cm]?[jt]s` 扩展 `.test.ts`/`.test.tsx`，TS 测试文件与 JS 同分区、同入口纪律与同禁令 | `.test.ts` 静默逃逸测试纪律属漏报 |

### 归到下一步的事项（本单不改 scripts/lib/）

- ~~依赖循环图对**免扩展名** TS 相对导入（`./game-types`）不建边~~：**已被 REQ-20261215-004
  合并解决**（复工同步后 `i_resolveTestModule` 经 naming-conventions 的 `i_moduleCandidatesOf`
  认 TS 系候选，免扩展名 TS 相对导入参与循环检测；本单 MX-07 的免扩展名非循环样本仍零诊断，
  两单行为兼容）。
- ~~配置守护测试约定命名（`package.test.mjs` / `eslint.config.test.mjs`，config-test-analysis.mjs）
  与 bin 覆盖守护的 `<入口名>-<后缀>-tests.mjs` 固定命名不随 TS 扩展名变体扩展~~：**已被
  REQ-20261215-004 合并解决**（`i_configTestNames` 认 `*.test.(mjs|ts|mts|cts)` 变体、
  `i_isCoverTestName` 认 TS 系 `-tests.` 命名）。
- `module-access.mjs` 的 `testTarget` 识别正则未扩 TS（`.test.[cm]?js`）：testDir 路径判定分支
  对 TS 测试文件仍生效（生产导入 TS 测试文件照报 productionDependsOnTests），仅 testDir 外
  `.test.ts` 目标不受该正则覆盖；随下一条需求统一处理。（REQ-20261215-004 未触及该文件，事项保留。）

### 类型感知解析（projectService/tsconfig）耗时对比与结论（UC-02）

- 实测形态：真实文件系统微项目（40 个 TS 文件 × 40 行，tsconfig 全量 include），Linter.verify
  逐文件单次解析。语法解析（本单接线形态）总耗时 96ms、均摊 2.4ms/文件；类型感知
  （projectService）总耗时 225ms、均摊 5.6ms/文件，约 **2.3 倍**。附加成本：projectService 要求
  消费方 tsconfig 覆盖全部受检文件（`allowDefaultProject` 有 5 文件上限），内存文件世界
  （litenvi lite-fs 夹具）对 TS 自身的模块解析不可见，类型感知在夹具环境无法运行。
- **结论：不接线类型感知解析。** 消费方（idiom-defense）只要求语法可解析；本包全部规则按 AST 与
  作用域判定，无一消费类型信息——类型感知在当前规则面下是纯开销（2.3 倍解析耗时 + tsconfig
  覆盖要求）。后续若有规则需要类型信息，再以「可选能力」立项开放，工厂缺省保持语法解析。
- 依赖版本：typescript-eslint 8.55.0 + typescript 5.9.3（精确版本）。未取更高版本的原因：
  visitor-keys 8.56.0 起依赖树引入 eslint-visitor-keys@5（engines 要求 node ≥22.13），与本包
  Node ≥ 22.12 下限冲突；8.55.0 依赖树与现有下限兼容，22.12.0 实机安装无 EBADENGINE。详见条目
  licenses.md。

### 用例矩阵登记

开发阶段新增 23 个矩阵用例（config-typescript-tests.mjs 20 例 + no-unused-runtime-dependencies-in-package.test.mjs 3 例），逐条登记于 test-cases.md 的「开发阶段新增用例（逐规则 TS 矩阵）」节；config.test.mjs 的同名块覆盖语义断言修订登记于「用例影响与修订说明」表。

### 上报拦截说明（交回分析）

`atb report` 被用例保护检查拦下：工作区对目标分支（dev）逐用例对照时，「valid：最佳模板默认包含
清单检查」的规则 ID 全局唯一断言与「valid：真实 ESLint files 范围外不受管辖」的样本收敛修订被记为
本单改动。原因：分析轮对既有用例的修订只存在于停放的工作区分支（停放提交 3c77f2c），未合入 dev，
用例保护按「工作区对目标分支」口径把两处差异都归到本单。其中唯一性断言的修订是实现 SPEC-01 的
必然改动（TS 家族独立解析面块使规则 ID 必然跨家族重复，原断言 65≠35 必失败，无替代实现形态），
属已确认用例的正文变化，须由分析侧修订后开发再上报——按流程交回分析，工作区停放保留现场，
修订办法已登记于 test-cases.md「用例影响与修订说明」（后续开发轮无需再改任何已确认用例正文）。

### 复工合并记录（2026-12-15，run-20261215-007）

本单停放期间来源分支 dev 前进（REQ-20261215-004 仓库扫描规则 TS 支持、REQ-20261215-005 文档路径
配置项已合入）。复工同步 dev 时 6 个文件冲突，逐文件解决口径——**保留 REQ-004 已合入行为，本单
TS 能力全部保留**：

| 文件 | 解决方式 |
| --- | --- |
| scripts/config.mjs | 功能改动（守护块 files 认 eslint.config.ts）已干净合并；仅 options 注释冲突，合并两侧文案（REQ-004 的守护命名 TS 变体说明 + 本单的 browserDir 受管 JS 与 TS 说明） |
| scripts/rules/no-test-case-imports-in-test.mjs | 取 REQ-004 的 naming-conventions 单一来源（`i_isDotTestName`/`i_isSuffixTestsName`）：`.test.(ts|mts|cts)` 与 `-tests.(mjs|ts|mts|cts)` 认定是本单 `.test.ts` 行为的超集 |
| scripts/rules/no-undeclared-entry-in-test.mjs | 同上，取 `i_isTestFileName`；本单 SPEC-04「TS 测试文件同分区同纪律」由 lib 承接 |
| scripts/rules/no-import-cycles.mjs | 保留本单 GRAPH_EXT 与 JSON 叶子早退（合并基无此逻辑）；解析段取 REQ-004 的 `i_parseOptionsOf`/`i_parserOf`——.tsx 显式开 JSX、TS 系走 typescript-eslint、未安装回退传入解析器，与本单内联实现等价且多认 mts/cts |
| scripts/rules/no-unused-exports.mjs | 取 REQ-004 命名（JS_EXT/f_walkJs）与 `i_moduleCandidatesOf` 候选解析（TS 系候选超集）；本单「扫描面与相对说明符认 TS 扩展名」的意图由超集承接 |
| scripts/rules/no-unused-runtime-dependencies-in-package.mjs | 取 REQ-004 命名与扩展集（ts|mts|cts|tsx）；本单的 peer 伴生认定整段保留 |

合并态验证（2026-12-15 实测）：`npm run lint` 0 错误 0 警告；本单关联用例 config-typescript-tests
28 例（SC-01 ～ SC-07、SC-09、MX-01 ～ MX-20）、config.test 51 例（含同名块覆盖语义校验）、
config-environments 7 例、package.test 3 例（SC-08）、no-unused-runtime-dependencies-in-package
8 例（MX-21 ～ MX-23）、no-wrong-exports-in-package 8 例（MX-24）全绿；REQ-004 的 ts-scan-tests
13 例与两单重叠规则自有用例（module-graph 6、no-unused-exports 12、no-undeclared-entry-in-test
30、no-missing-config-tests 11、no-missing-bin-tests 18、no-missing-exports-tests 20、
config-factory-tests 1、config-partition 13、config-item-number 14、eslint.config.test 2）全绿——
两单改动兼容，REQ-004 行为无回退。
