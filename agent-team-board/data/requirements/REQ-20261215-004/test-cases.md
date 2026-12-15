# 测试用例 — REQ-20261215-004 仓库扫描规则与测试命名约定支持 TypeScript

> 本单为 AI 分析（refine v2）产出：以下用例均为本轮新登记的**红灯用例**（登记时实现缺失对应行为，真实运行断言失败；实现后转绿）。夹具全部落入 lite-fs 内存卷，经真实 `Linter.verify` 执行；`.ts` 等扩展名夹具内容采用纯 JS 语法子集，用于隔离「扫描面与命名约定」行为本身，不依赖 typescript-eslint 解析器（真 TS 语法夹具的依赖与缺口见「未覆盖范围」）。

## 用例统计

- 总数：13（全部为本轮新增红灯用例）。另有 1 处既有守护测试断言按已确认规格演进修订（见下方「用例影响」与「修订记录」，非删除、非弱化）。
- 执行命令：`node --test scripts/tests/export/ts-scan-tests.mjs`（登记时 13 例全红；实现就位并完成修订后 13 例全绿）；lint：`npx eslint . --max-warnings 0`（0 错误 0 警告）。
- 规格维度与用例分布（每例只计一次主分组，关联不重复计数）：

| 规格 | 主分组用例 | 关联用例 | 测试文件与方法 |
| --- | --- | --- | --- |
| SPEC-01 分析库 TS 解析通路 | SC-01 | SC-03、SC-06 | ts-scan-tests.mjs |
| SPEC-02 模块目标解析识别 TS | SC-02 | SC-01 | ts-scan-tests.mjs |
| SPEC-03 测试命名约定 TS 变体且单一来源 | SC-03、SC-04、SC-05、SC-06、SC-07 | — | ts-scan-tests.mjs |
| SPEC-04 ESLint 配置入口支持 eslint.config.ts | SC-08、SC-09、SC-10、SC-11 | — | ts-scan-tests.mjs |
| SPEC-05 七条规则能发现 TS 文件参与的违规 | SC-12、SC-13 | SC-01、SC-02、SC-03、SC-04、SC-05、SC-06、SC-08、SC-09、SC-10 | ts-scan-tests.mjs |
| SPEC-06 TS 变体命名的测试文件身份 | SC-07 | — | ts-scan-tests.mjs |
| SPEC-07 仓库布局契约同步 | 豁免专用用例：纯文档规格，无独立可测行为；其内容正确性随 README 与实现一致性评审，本单不设专用用例 | — | — |

- SPEC-05 与七条规则的逐条对应：no-missing-bin-tests → SC-05、SC-09；no-missing-exports-tests → SC-03、SC-04；no-missing-config-tests → SC-06、SC-08；no-unused-exports → SC-02、SC-12；no-unused-runtime-dependencies-in-package → SC-13；no-undeclared-dependencies-imports → SC-10；no-import-cycles → SC-01。
- 用例影响：本单登记用例全部为新增；未删除、未弱化任何既有用例。既有用例受规格影响 1 处：`scripts/tests/export/config.test.mjs`「valid：最佳模板默认包含清单检查」（`test_valid_最佳模板默认包含清单检查`）第 134 行根配置规则块 `files` 锚定断言——SPEC-04 确认后根配置块须覆盖 `eslint.config.ts`（对应 SC-11），旧断言 deepEqual 仅含 `eslint.config.mjs` 与新规格直接冲突，按新规格更新为双形态断言（修订留痕见「修订记录」）。按被改入口反查既有测试文件的核查结论见 design.md「影响面（反查清单）」——既有夹具均为 js 系形态，命名尾集合与解析候选的扩展是超集，行为不变。

## 修订记录（复分析，2026-12-15）

开发按 TDD 实现后交回分析 4 处已确认用例自身缺陷（design.md「用例文档问题清单」），复分析逐条核实属实并修订如下；均是对缺陷用例的勘误或规格演进后的同步，不迁就错误实现、不弱化断言：

| 编号 | 用例名称 | 文件与方法 | 修订内容与原因 | 核实依据 |
| --- | --- | --- | --- | --- |
| SC-03 | valid：TS 入口的覆盖锚去掉扩展名后命中约定命名 | ts-scan-tests.mjs `test_valid_TS入口的覆盖锚去掉扩展名后命中约定命名` | 夹具 `greet-checks.mjs` → `greet-checks-tests.mjs`：原夹具缺 `-tests` 尾段，不符合 SPEC-03 自身约定 `<入口名去扩展名>-<后缀>-tests.(mjs\|ts\|mts\|cts)`，「无报告」预期在该名下不可达成 | 共享约定 `i_isCoverTestName`（scripts/lib/naming-conventions.mjs）要求 `-tests` 尾；既有确认用例覆盖文件均为 `entry-core-tests.mjs` 形态 |
| SC-04 | valid：export 覆盖文件接受 TS 变体命名 | ts-scan-tests.mjs `test_valid_export覆盖文件接受TS变体命名` | 夹具 `greet-checks.ts` → `greet-checks-tests.ts`：同 SC-03，TS 变体命名指 `-tests` 尾的 TS 扩展变体，不是去掉 `-tests` 尾 | 同上 |
| SC-07 | invalid：TS 变体命名测试文件被入口纪律识别 | ts-scan-tests.mjs `test_invalid_TS变体命名测试文件被入口纪律识别` | 预期 messageId `missingBinEntry` → `undeclaredEntry`：bin 分区测试驱动「不在 bin 声明且不在 testDir 内」的目标按既有语义报 `undeclaredEntry`，用例场景（驱动 `scripts/other.mjs`）正属该形态；`missingBinEntry` 仅在分区无任何有效入口证据时报出 | 规则实现 no-undeclared-entry-in-test.mjs 第 165 行；既有确认用例 no-undeclared-entry-in-test.test.mjs 第 58-68 行（bin 分区非 bin 目标）同形态断言 `undeclaredEntry` |
| （规格演进同步） | valid：最佳模板默认包含清单检查（既有守护用例） | config.test.mjs `test_valid_最佳模板默认包含清单检查` | 第 134 行 `files` 锚定断言 `['eslint.config.mjs']` → `['eslint.config.mjs', 'eslint.config.ts']`：首轮 design 影响面反查清单漏查该文件，旧锚定断言与已确认 SPEC-04 / SC-11（根配置规则块 files 须含 `eslint.config.ts`）直接冲突，按新规格更新 | config.mjs 根配置块 `files: ['eslint.config.mjs', 'eslint.config.ts']`（第 215 行）；SC-11 为已登记红灯用例且实现后转绿 |

## 未覆盖范围

1. **真 TS 语法的 AST 级夹具**（类型注解、`import type`、枚举、装饰器、`export =`、namespace、`.tsx`）：依赖 REQ-20261215-003 引入的 typescript-eslint 运行时依赖与解析器路由实现后才能真实运行；本单红灯用例以「TS 扩展名 + 纯 JS 语法内容」隔离扫描面与命名约定行为。解析器路由实现后随开发补登记（按「开发新增的用例必须登记」执行）。
2. **`export =` / namespace 在死导出与覆盖判定的 AST 级行为验证**：口径已在 design.md 决策 4 定稿，可执行用例同第 1 条依赖解析器，暂未覆盖。
3. **配置工厂对 TS 文件的受管范围与解析器接线**（files glob、languageOptions 的 TS 块）：属 REQ-20261215-003 范围，本单不重复登记；本单只覆盖根配置规则块 files 需覆盖 eslint.config.ts（SC-11）。
4. **no-test-case-imports-in-test 对 TS 变体互导禁令的独立用例**：其识别开关与 SPEC-06 同源（SC-07 已覆盖识别行为本身）；实现若分离形态再补。
5. **与 REQ-20261214-003 的命名口径对齐**：该单未定稿，按 README「谁先做由后做的对齐」处理，本单不预设其终态用例。

## 具体用例

### SPEC-01 分析库 TS 解析通路

规格原文：「exports-test-analysis、test-entry-analysis、config-test-analysis 三个分析库对扩展名为 .ts/.mts/.cts/.tsx 的文件按与工厂给文件配置的一致的解析器完成解析与成员识别；js 系文件（.js/.mjs/.cjs）的现有解析行为不变。TS 解析器不可用时回退传入解析器，仍失败才按现有『解析失败显式报告』口径给出可定位提示，不静默跳过。」

#### 正常流程

##### SC-01 无扩展名说明符解析到 .ts 目标后依赖环被检出

- 对应规格：SPEC-01（test-entry-analysis 解析与建图通路）；关联 SPEC-02、SPEC-05（no-import-cycles）。
- 前置数据：夹具包 `src/a.mjs` 导入 `./b`（无扩展名），仅存在 `src/b.ts`（纯 JS 内容）导回 `./a.mjs`。
- 真实入口操作：对 `src/a.mjs` 运行 no-import-cycles（真实 Linter.verify）。
- 预期：报告 1 条 `dependencyCycle`，环路展示含 `b.ts`（模块目标解析补齐 TS 候选后建图可达）。
- 独立观测：消息数组长度与 messageId；当前实现解析不到 `.ts` 目标、环漏检（红灯）。

```code-ref-js
{
  "path": "scripts/tests/export/ts-scan-tests.mjs",
  "method": "test_invalid_无扩展名说明符解析到ts目标后依赖环被检出"
}
```

### SPEC-02 模块目标解析识别 TS

规格原文：「模块说明符解析（test-entry-analysis 的 i_resolveTestModule 及 no-unused-exports 等同口径实现）识别 TS 目标：无扩展名说明符在既有 js 系候选之外补齐 .ts/.mts/.cts/.tsx（含 index.*）候选；显式 .js/.mjs/.cjs 说明符在同名目标不存在时按 TS NodeNext 语义补齐同名 .ts/.mts/.cts/.tsx 候选。纯 JS 项目（不存在同名 TS 文件）的解析结果与现状完全一致。」

#### 正常流程

##### SC-02 .js 说明符按 NodeNext 口径补齐 .ts 消费

- 对应规格：SPEC-02；关联 SPEC-05（no-unused-exports）。
- 前置数据：夹具包 `lib/util.ts`（纯 JS 内容）导出 `i_greet`，`app/main.ts` 以 `import { i_greet } from '../lib/util.js'` 引用（`util.js` 不存在）。
- 真实入口操作：对 `lib/util.ts` 运行 no-unused-exports。
- 预期：无报告（`.js` 说明符在目标缺失时补齐同名 `.ts` 候选，消费计入）。
- 独立观测：消息数组为空；当前实现解析不到目标、误报死导出（红灯）。

```code-ref-js
{
  "path": "scripts/tests/export/ts-scan-tests.mjs",
  "method": "test_valid_js说明符按NodeNext口径补齐ts消费"
}
```

### SPEC-03 测试命名约定 TS 变体且单一来源

规格原文：「命名约定收敛到一处共享定义，各规则与分析库引用，不在多个文件重复写尾巴：入口/bin 覆盖测试 `<入口名去扩展名>-<后缀>-tests.(mjs|ts|mts|cts)`，后缀段非空；配置守护测试 `<配置名去扩展名>.test.(mjs|ts|mts|cts)`，SKILL.md 按技能目录名；入口名去扩展名集合 js/mjs/cjs/ts/mts/cts/tsx；测试文件身份识别 `.test.[cm]?js`、`.test.(ts|mts|cts)`、`-tests.(mjs|ts|mts|cts)`。」

#### 正常流程

##### SC-03 TS 入口的覆盖锚去掉扩展名后命中约定命名

- 对应规格：SPEC-03（入口名去扩展名集合含 TS 扩展）；关联 SPEC-01、SPEC-05（no-missing-exports-tests）。
- 前置数据：exports 声明 `./lib/greet.ts`（纯 JS 内容），export 分区提供按去扩展名锚 + 约定 `-tests` 尾命名的 `greet-checks-tests.mjs` 且实际调用 `greet`。
- 真实入口操作：对包根 eslint.config.mjs 运行 no-missing-exports-tests。
- 预期：无报告（覆盖文件被认定，调用证据成立）。
- 独立观测：消息数组为空；当前 base 未去 `.ts` 尾、覆盖无法认定（红灯）。

```code-ref-js
{
  "path": "scripts/tests/export/ts-scan-tests.mjs",
  "method": "test_valid_TS入口的覆盖锚去掉扩展名后命中约定命名"
}
```

##### SC-04 export 覆盖文件接受 TS 变体命名

- 对应规格：SPEC-03（覆盖测试 `-tests.(mjs|ts|mts|cts)`）；关联 SPEC-05。
- 前置数据：exports 声明 `./lib/greet.mjs`，export 分区提供 TS 变体命名的 `greet-checks-tests.ts`（纯 JS 内容，`-tests` 尾 + `.ts` 扩展）且实际调用 `greet`。
- 真实入口操作：对包根 eslint.config.mjs 运行 no-missing-exports-tests。
- 预期：无报告。
- 独立观测：消息数组为空；当前只认 `-tests.mjs` 尾（红灯）。

```code-ref-js
{
  "path": "scripts/tests/export/ts-scan-tests.mjs",
  "method": "test_valid_export覆盖文件接受TS变体命名"
}
```

##### SC-05 bin 分区用例接受 TS 变体命名

- 对应规格：SPEC-03；关联 SPEC-05（no-missing-bin-tests）。
- 前置数据：bin 声明 `cli → scripts/cli.mjs`，bin 分区提供 `cli-run-tests.ts`（纯 JS 内容）并经 `spawnSync('node', ['scripts/cli.mjs', …])` 真实驱动入口。
- 真实入口操作：对包根 eslint.config.mjs 运行 no-missing-bin-tests。
- 预期：无报告（TS 变体候选被认定，并按静态调用图核对驱动证据）。
- 独立观测：消息数组为空；当前只认 `-tests.mjs` 尾（红灯）。

```code-ref-js
{
  "path": "scripts/tests/export/ts-scan-tests.mjs",
  "method": "test_valid_bin分区用例接受TS变体命名"
}
```

##### SC-06 配置守护测试接受 TS 变体命名

- 对应规格：SPEC-03（守护测试 `.test.(mjs|ts|mts|cts)`）；关联 SPEC-01（config-test-analysis 对 `.ts` 守护测试的证据解析通路）。
- 前置数据：常规 js 系项目；config 分区提供 `eslint.config.test.ts`（纯 JS 内容）实际导入根配置并断言 `rules` 关键字段，`package.test.mjs` 已守护清单。
- 真实入口操作：对包根 eslint.config.mjs 运行 no-missing-config-tests。
- 预期：无报告（TS 变体守护测试被认定，读取与字段断言证据成立）。
- 独立观测：消息数组为空；当前只认 `.test.mjs` 名（红灯）。

```code-ref-js
{
  "path": "scripts/tests/export/ts-scan-tests.mjs",
  "method": "test_valid_配置守护测试接受TS变体命名"
}
```

##### SC-07 TS 变体命名测试文件被入口纪律识别

- 对应规格：SPEC-06（主）；SPEC-03（测试文件身份集合）。
- 前置数据：bin 声明 `cli`，bin 分区 `cli-help-tests.ts`（纯 JS 内容）驱动不在 bin 声明内的 `scripts/other.mjs`。
- 真实入口操作：对 `scripts/tests/bin/cli-help-tests.ts` 运行 no-undeclared-entry-in-test。
- 预期：报告 1 条 `undeclaredEntry`（文件被识别为 bin 分区测试并逐例核对入口；驱动目标不在 bin 声明且不在 testDir 内，按既有 bin 分区语义报 `undeclaredEntry`，与既有确认用例「bin 分区非 bin 目标报告」同口径）。
- 独立观测：消息长度与 messageId；当前不识别 TS 变体命名、检查静默失效（红灯）。

```code-ref-js
{
  "path": "scripts/tests/export/ts-scan-tests.mjs",
  "method": "test_invalid_TS变体命名测试文件被入口纪律识别"
}
```

### SPEC-04 ESLint 配置入口支持 eslint.config.ts

规格原文：「根配置入口识别 eslint.config.mjs 与 eslint.config.ts 两种形态：no-missing-bin-tests、no-missing-config-tests、no-missing-exports-tests 三条锚定规则在 .ts 锚上照常激活并报告；配置守护登记仓库中实际存在的根配置文件（存在才要求）；no-undeclared-dependencies-imports 把 eslint.config.ts 与 .mjs 同口径识别为开发代码；attributions 入口面登记把实际存在的根配置计入导入面；配置工厂的根配置规则块 files 同步覆盖 eslint.config.ts。」

#### 正常流程

##### SC-08 eslint.config.ts 锚点激活并报告缺失守护

- 对应规格：SPEC-04（锚点激活 + 存在才要求）；关联 SPEC-05（no-missing-config-tests）。
- 前置数据：夹具项目根配置为 `eslint.config.ts`、无其守护测试；`package.test.mjs` 已守护清单（隔离单一行为）。
- 真实入口操作：对 `eslint.config.ts` 锚运行 no-missing-config-tests。
- 预期：报告 1 条 `missingConfigTestFile` 且消息指出 `eslint.config.ts`。
- 独立观测：消息长度、messageId 与内容；当前锚点不识别 `.ts`、规则静默失效（红灯）。

```code-ref-js
{
  "path": "scripts/tests/export/ts-scan-tests.mjs",
  "method": "test_invalid_eslint_config_ts_锚点激活并报告缺失守护"
}
```

##### SC-09 eslint.config.ts 锚点激活 bin 守护

- 对应规格：SPEC-04；关联 SPEC-05（no-missing-bin-tests）。
- 前置数据：根配置为 `eslint.config.ts`，bin 声明 `cli`、入口存在、无任何 bin 用例。
- 真实入口操作：对 `eslint.config.ts` 锚运行 no-missing-bin-tests。
- 预期：报告 1 条 `missingBinTestFile`。
- 独立观测：消息长度与 messageId；当前锚点不识别 `.ts`（红灯）。

```code-ref-js
{
  "path": "scripts/tests/export/ts-scan-tests.mjs",
  "method": "test_invalid_eslint_config_ts_锚点激活bin守护"
}
```

#### 异常流程

##### SC-10 eslint.config.ts 识别为开发代码放行 dev 依赖

- 对应规格：SPEC-04（开发代码同口径认定）；关联 SPEC-05（no-undeclared-dependencies-imports）。
- 前置数据：devDependencies 声明 `dev-tool`，`eslint.config.ts` 导入 `dev-tool`。
- 真实入口操作：对 `eslint.config.ts` 运行 no-undeclared-dependencies-imports。
- 预期：无报告（开发路径 + devDependencies 组合放行；识别不是豁免，未声明依赖仍照抓，由既有用例保障）。
- 独立观测：消息数组为空；当前开发代码认定不含 `.ts` 根配置、误报 devOnly（红灯）。

```code-ref-js
{
  "path": "scripts/tests/export/ts-scan-tests.mjs",
  "method": "test_valid_eslint_config_ts_识别为开发代码放行dev依赖"
}
```

##### SC-11 工厂根配置规则块接线 eslint.config.ts

- 对应规格：SPEC-04（工厂接线）。
- 前置数据：调用真实配置工厂 `createConfig()`。
- 真实入口操作：定位根配置规则块（挂接 no-missing-bin-tests 的块）。
- 预期：该块 `files` 包含 `eslint.config.ts`。
- 独立观测：对工厂产出的结构断言；当前 files 仅 `eslint.config.mjs`（红灯）。

```code-ref-js
{
  "path": "scripts/tests/export/ts-scan-tests.mjs",
  "method": "test_invalid_工厂根配置规则块接线eslint_config_ts"
}
```

### SPEC-05 七条规则能发现 TS 文件参与的违规

规格原文：「no-missing-bin-tests、no-missing-exports-tests、no-missing-config-tests、no-unused-exports、no-unused-runtime-dependencies-in-package、no-undeclared-dependencies-imports、no-import-cycles 逐条提供 TS 项目夹具用例：bin/export 覆盖命名、配置守护、死导出消费图、依赖使用扫描、开发代码认定、依赖环建图均把 TS 文件与 TS 目标解析计入，确认该报的报、已覆盖的不误报。」

七条规则与用例的逐条对应见「用例统计」表；本组列两个主分组用例（消费扫描两条），其余经关联用例覆盖。

#### 正常流程

##### SC-12 死导出消费方为 .ts 文件时计入消费图

- 对应规格：SPEC-05（no-unused-exports）；关联 SPEC-01（扫描集合）。
- 前置数据：`lib/util.mjs` 导出 `i_greet`，唯一消费方 `app/main.ts` 以显式 `.mjs` 说明符导入并使用。
- 真实入口操作：对 `lib/util.mjs` 运行 no-unused-exports。
- 预期：无报告（`.ts` 文件进入消费扫描，导入计入消费图）。
- 独立观测：消息数组为空；当前消费扫描不含 `.ts`、误报死导出（红灯）。

```code-ref-js
{
  "path": "scripts/tests/export/ts-scan-tests.mjs",
  "method": "test_valid_死导出消费方为ts文件时计入消费图"
}
```

##### SC-13 运行时依赖被 .ts 文件使用时不报未使用

- 对应规格：SPEC-05（no-unused-runtime-dependencies-in-package）。
- 前置数据：dependencies 声明 `ts-dep`，唯一使用点 `src/logic.ts` 导入并使用。
- 真实入口操作：对夹具 package.json（JSON parser 接线）运行 no-unused-runtime-dependencies-in-package。
- 预期：无报告。
- 独立观测：消息数组为空；当前使用扫描不含 `.ts`、误报未使用依赖（红灯）。

```code-ref-js
{
  "path": "scripts/tests/export/ts-scan-tests.mjs",
  "method": "test_valid_运行时依赖被ts文件使用时不报未使用"
}
```

### SPEC-06 TS 变体命名的测试文件身份

规格原文：「测试目录内以 TS 变体命名（-tests.ts、.test.ts 等，按 SPEC-03 集合）的文件按测试文件对待：no-undeclared-entry-in-test 的分区入口纪律逐例生效，no-test-case-imports-in-test 的测试互导禁令覆盖它们；不因扩展名不同而绕过检查。」

主分组用例：SC-07（见 SPEC-03 组内的 SC-07 块，同时承载本规格的识别行为验证）。

### SPEC-07 仓库布局契约同步

豁免专用用例：纯文档规格，无独立可测行为；其内容正确性随 README 与实现一致性评审。
