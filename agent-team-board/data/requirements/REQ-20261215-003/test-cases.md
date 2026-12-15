# 测试用例 — REQ-20261215-003 配置工厂接入 TypeScript，让 atb 规则检查 .ts 与 .tsx 文件

> v2（已引入 litenvi）：本单为「配置工厂接入 TypeScript」需求，分析阶段登记**本单新行为的红灯用例**
> （当前真实失败，开发实现后转绿）；护栏用例不登记。规格编号与完整规格文字见 README「规格」节，
> 按同一编号与完整规格文字逐项映射如下（每节「规格原文」后接「##### SC-数字」用例说明块）。

## 用例统计

- **总用例数：33** = 分析轮登记红灯用例 9（SC-01 ～ SC-09，开发后全部转绿）+ 开发阶段新增 24
  （逐规则 TS 矩阵 MX-01 ～ MX-24，写出即绿，开发后登记）。既有护栏用例（config.test.mjs 等）
  不属于本单登记面，随全量回归保持通过。
- 真实行为用例：33；未实现占位：0；未覆盖范围：见文末「未覆盖范围」（UC-01 ～ UC-04，UC-01 已在
  开发阶段落实为矩阵登记）。
- 规格维度与用例编号：
  | 规格 | 用例 | 数量 | 实际文件 / 方法 |
  | --- | --- | --- | --- |
  | SPEC-01 受管范围与 JS 兼容 | SC-01、SC-02 | 2 | scripts/tests/export/config-typescript-tests.mjs |
  | SPEC-02 TypeScript 解析器接线 | SC-03 | 1 | 同上 |
  | SPEC-03 规则在 TS 文件上正确判定 | SC-04、SC-05 | 2 | 同上 |
  | SPEC-04 布局约定对 TS 文件同样生效 | SC-06、SC-07 | 2 | 同上 |
  | SPEC-05 运行时依赖与许可 | SC-08 | 1 | scripts/tests/config/package.test.mjs |
  | SPEC-06 README 说明 TS 项目接入方式 | SC-09 | 1 | scripts/tests/export/config-typescript-tests.mjs |
  | SPEC-03 逐规则 TS 矩阵（开发补齐） | MX-01 ～ MX-24 | 24 | scripts/tests/export/config-typescript-tests.mjs（MX-01 ～ MX-20）、scripts/tests/export/no-unused-runtime-dependencies-in-package.test.mjs（MX-21 ～ MX-23）、scripts/tests/export/no-wrong-exports-in-package.test.mjs（MX-24） |
- SPEC-01 的「现有 js/mjs/cjs 项目的检查结果不变」为护栏子句：由既有 config.test.mjs /
  config-environments.test.mjs 全量用例覆盖（当前全绿），护栏用例不登记红灯；TS 受管面的红灯
  （SC-01 ～ SC-03）锁定受管范围扩大不破坏该护栏的实现前提（JS 块保持三扩展名与 Espree 解析面）。
- 执行命令（限定范围，可直接执行）：
  - `node --test scripts/tests/export/config-typescript-tests.mjs`（SC-01 ～ SC-07、SC-09）
  - `node --test scripts/tests/config/package.test.mjs`（SC-08；同文件既有 2 例护栏保持通过）
  - `npm run lint`（全仓真实 ESLint，当前 0 错误 0 警告）
- 开发后基线（开发轮实测）：`npm test` 全量 1328 例，通过 1327，失败 1——失败为 SC-09（README
  增补前）随文档合入转绿；`npm run lint` 0 错误 0 警告（typescript-eslint/typescript 以运行时
  依赖接线后自检通过）。测试环境：真实 ESLint（ESLint 类 lintText + 工厂产出 overrideConfig），
  项目夹具经 litenvi-node/lite-fs 内存卷装配，每例独立复位。
- 分析轮红绿基线（存档）：`npm test` 全量 1301 例，通过 1292，失败 9——失败即本单登记的
  SC-01 ～ SC-09。

### 用例影响与修订说明（规格影响既有用例的逐项清单）

| 用例编号与名称 | 实际文件/方法 | 对应规格变化 | 受影响输入、预期或副作用 | 修订动作及原因 | 本轮执行命令 |
| --- | --- | --- | --- | --- | --- |
| valid：最佳模板默认包含清单检查 | scripts/tests/export/config.test.mjs · test_valid_最佳模板默认包含清单检查 | SPEC-01：ts/tsx 由独立解析面块纳入受管范围 | 带 files 精确形态断言的块定位原用 first-match，TS 块插入位置会改变 first-match 结果 | 按规则 ID + JS 扩展名 glob 锚定到 JS 受管块（新增 f_jsRuleBlock 定位），三扩展名数组、解析面与规则参数断言原样保留，强度不变 | `node --test scripts/tests/export/config.test.mjs` |
| valid：真实 ESLint files 范围外不受管辖 | scripts/tests/export/config.test.mjs · test_valid_真实_ESLint_files_范围外不受管辖 | SPEC-01：.ts 从不受管改为受管 | 非管辖样本列表含 src/app.ts，实现后该断言与新行为直接冲突 | 样本收敛为 docs/guide.md 与 src/data.json（仍不受管），.ts 受管行为由 SC-01 ～ SC-03 覆盖 | 同上 |
| valid：默认启用 no-undef 并声明 Node 全局 | scripts/tests/export/config-environments.test.mjs · test_valid_默认启用_no_undef_并声明_Node_全局 | SPEC-04：TS 文件的全局声明由 TS 解析面块按同一约定生效 | no-undef 块定位原用 first-match，TS 基线块加入后返回值随块序漂移 | no-undef 基线断言锚定 JS 受管块（原 f_ruleBlock 因失去引用按死代码规则删除，由 f_jsRuleBlock 承接），Node 全局集合与 error 级别断言保留 | `node --test scripts/tests/export/config-environments.test.mjs` |
| valid：browserDir 目录声明浏览器全局 | scripts/tests/export/config-environments.test.mjs · test_valid_browserDir_目录声明浏览器全局 | SPEC-04：browserDir 对 TS 同样生效 | 「其余文件保持 Node 全局」断言原用 first-match 定位基线块 | 该断言改锚定 JS 基线块；浏览器目录块断言经 'scripts/web/**/*.mjs' 探针天然只命中 JS 块，未改 | 同上 |
| valid：最佳模板默认包含清单检查（规则 ID 唯一断言） | scripts/tests/export/config.test.mjs · test_valid_最佳模板默认包含清单检查 | SPEC-01：TS 家族以独立解析面块覆盖同一批规则 | 规则 ID 全局唯一断言（65 ≠ 35）与「同名块按家族分列」的实现形态直接冲突；同名块 files 无交集、基线与浏览器覆盖块靠 ignores 隔离，块间本就无覆盖语义 | 断言修订为同名块覆盖语义校验：同名块 files 有交集时交集必须被其中一块的 ignores 全量豁免（覆盖检测强度不减反增）；其余形态断言（三扩展名数组、解析面、规则参数）原样保留 | `node --test scripts/tests/export/config.test.mjs` |

不受影响的核查依据：config.test.mjs 其余 f_ruleBlock 断言均为规则参数（js/ts 两侧接线一致）或
package.json / eslint.config.mjs 专属块（无 TS 对应块）；`config[0]`/`config[1]` 固定序断言不受
规则块追加影响；config-factory-tests.mjs、config-partition.test.mjs、config-item-number.test.mjs
不含受管面 files 断言。

### 复分析核实记录（2026-12-15，refine-4 · run-20261215-222831-8398）

开发交回原因逐项核实属实：

- 冲突实测：工厂当前产出规则 ID 共 65 处、唯一仅 35 个（30 个规则 ID 由 JS 与 TS 家族同名块
  各声明一次，如 no-undef / no-restricted-syntax / no-unsafe-finally），dev 上原断言
  「规则 ID 不应重复声明」（65 ≠ 35）在 SPEC-01 独立解析面块形态下必然失败，无替代实现形态。
- 上表第 5 行修订（同名块覆盖语义校验）已按本节所写改法落实在
  scripts/tests/export/config.test.mjs 的 `test_valid_最佳模板默认包含清单检查`，与工厂的
  家族分列 + ignores 隔离机制（scripts/config.mjs `f_familyBlocks`）逐条对应；三扩展名数组、
  解析面与规则参数断言原样保留，强度未削弱。
- 其余已确认用例核对无需再动：config-environments.test.mjs 两处锚定修订、
  no-unused-runtime-dependencies-in-package / no-wrong-exports-in-package 两文件
  相对 dev 仅注释措辞与已登记矩阵用例的新增，无既有用例断言变化。
- 验证：`node --test` 于 config.test.mjs / config-environments.test.mjs / package.test.mjs
  61 例、config-typescript-tests.mjs 与两个清单面文件 44 例全部通过；`npm run lint`
  0 错误 0 警告。

## 复工合并验证记录（2026-12-15，dev 同步后 · run-20261215-007）

停放期间 REQ-20261215-004（仓库扫描规则 TS 支持）合入 dev，复工同步产生 6 文件冲突（解决口径见
design.md「复工合并记录」：取 REQ-004 的 naming-conventions 单一来源，本单 TS 能力全保留）。
合并态复测（同工作区实测）：

- `npm run lint`：0 错误 0 警告。
- 本单关联用例全绿：`node --test scripts/tests/export/config-typescript-tests.mjs` 28 例
  （SC-01 ～ SC-07、SC-09、MX-01 ～ MX-20）；`scripts/tests/config/package.test.mjs` 3 例
  （SC-08）；`scripts/tests/export/no-unused-runtime-dependencies-in-package.test.mjs` 8 例
  （MX-21 ～ MX-23）；`scripts/tests/export/no-wrong-exports-in-package.test.mjs` 8 例
  （MX-24）；护栏 config.test.mjs 51 例（含修订后的同名块覆盖语义校验）与
  config-environments.test.mjs 7 例。
- 两单兼容验证：REQ-004 的 `scripts/tests/export/ts-scan-tests.mjs` 13 例全绿；重叠规则自有
  用例（module-graph 6、no-unused-exports 12、no-undeclared-entry-in-test 30、
  no-missing-config-tests 11、no-missing-bin-tests 18、no-missing-exports-tests 20、
  config-factory-tests 1、config-partition 13、config-item-number 14、eslint.config.test 2）
  全绿，REQ-004 行为无回退。
- 免扩展名 TS 相对导入的循环图解析（原 UC-04 关联事项、MX-07 只断言不误报）经 REQ-004 的
  `i_moduleCandidatesOf` 已支持，MX-07 非循环样本零诊断断言在合并态下继续成立，用例无需修订。

## 场景登记

- SCEN-01（对应：SPEC-01 SC-01）TS 生产文件通道：src 目录 .ts 进入全部规则块与内置基线管辖。
- SCEN-02（对应：SPEC-01 SPEC-02 SC-02）TSX 通道：JSX 与 TS 语法同受管、可解析。
- SCEN-03（对应：SPEC-02 SC-03）TS 特有语法通道：七类语法无致命解析错误是解析面验收线。
- SCEN-04（对应：SPEC-03 SC-04）规则命中通道：代表性规则在 .ts 生产文件上该报的报。
- SCEN-05（对应：SPEC-03 SC-05）规则误报通道：类型化普通代码不触发任何误报。
- SCEN-06（对应：SPEC-04 SC-06）TS 测试文件通道：testDir 布局约定作用于 .ts 测试文件。
- SCEN-07（对应：SPEC-04 SC-07）browserDir / 全局声明通道：目录内外 TS 文件的全局范围差异。
- SCEN-08（对应：SPEC-05 SC-08）依赖声明通道：typescript-eslint 与 typescript 在 dependencies。
- SCEN-09（处置：UC-01）逐规则矩阵通道：每条规则的 TS 源码用例矩阵由开发阶段补齐登记。
- SCEN-10（处置：UC-04）扫描分析库通道：Espree 直解析与 .mjs 命名约定归下一条需求。
- SCEN-11（对应：SPEC-06 SC-09）消费方文档通道：README 增补 TS 项目接入说明供消费方照做。

## 具体用例

### SPEC-01 受管范围与 JS 兼容

规格原文：受管范围与 JS 兼容：工厂把 **/*.ts 与 **/*.tsx 纳入受管范围——对这些文件的检查返回受管结果对象（不再「连结果对象都不产」），全部 atb 规则块与内置基线规则（如 no-restricted-syntax 通配符导入禁令）对它们生效，受管范围扩大不改变规则本身对代码的判定口径；现有 js/mjs/cjs 项目的检查结果不变——JS 受管范围、解析面与规则接线保持现状。

护栏说明：「现有 js/mjs/cjs 项目的检查结果不变」由既有 config.test.mjs / config-environments.test.mjs
全量用例覆盖（当前全绿），护栏用例不登记红灯；SC-01 ～ SC-03 同时锁定实现前提——JS 块保持三扩展名
与 Espree 解析面不被 TS 接线破坏。

##### SC-01 .ts 生产文件受管并命中基线规则

- 对应规格：SPEC-01（受管范围扩大）。
- 前置：无参工厂产出配置，真实 ESLint 执行。
- 输入：`import * as util from 'node:util'` 的通配符导入源码，文件路径 `src/app.ts`。
- 操作：`eslint.lintText(code, { filePath: 'src/app.ts', warnIgnored: false })`。
- 预期：返回受管结果对象（不再「连结果对象都不产」）且仅命中 `no-restricted-syntax` 一条、
  文案为工厂定义的通配符导入禁令；当前实现 .ts 不受管，断言失败（红灯）。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_受管并命中通配符导入禁令"
}
```

##### SC-02 .tsx 受管且 JSX + TS 语法可解析

- 对应规格：SPEC-01（受管范围）、SPEC-02（解析器接线）。
- 前置：无参工厂产出配置，真实 ESLint 执行。
- 输入：含 JSX 元素与参数类型注解的 .tsx 源码，文件路径 `src/greeting.tsx`。
- 操作：`eslint.lintText(..., { filePath: 'src/greeting.tsx', warnIgnored: false })`。
- 预期：返回受管结果且无致命解析错误（.tsx 解析须启用 JSX）；当前 .tsx 不受管，受管断言失败
  （红灯）。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_valid_真实_ESLint_tsx_受管且无致命解析错误"
}
```

### SPEC-02 TypeScript 解析器接线

规格原文：TypeScript 解析器接线：`.ts` 与 `.tsx` 文件接 typescript-eslint 解析器；类型注解、import type、枚举、非空断言、类字段访问修饰符（private/public/protected/readonly）、旧式装饰器（@ccclass/@property 形态）、resolveJsonModule 式 JSON 导入七类语法必须可解析（无致命解析错误）；`.tsx` 的 JSX 语法同样可解析。js/mjs/cjs 保持既有 Espree 解析面不变（含 .cjs 按 commonjs 推断、.mjs/.js 按清单 type 推断）。

##### SC-03 七类 TS 特有语法全样本可解析

- 对应规格：SPEC-02（类型注解、import type、枚举、非空断言、类字段访问修饰符、旧式装饰器、
  resolveJsonModule 式 JSON 导入）。
- 前置：无参工厂产出配置；夹具含 `src/game-types.ts`（interface 声明）与 `src/config.json`
  供 import type / JSON 导入解析。
- 输入：七类语法齐备的 .ts 源码（本地装饰器 `@f_dec` 模拟消费方 @ccclass/@property 形态），
  文件路径 `src/hero.ts`。
- 操作：`eslint.lintText(..., { filePath: 'src/hero.ts', warnIgnored: false })`。
- 预期：受管且无致命解析错误。规则级诊断（如 import type 引用计数）不属解析错误，由 SPEC-03 与
  开发阶段的逐规则矩阵把关，不在本用例断言范围；当前 .ts 不受管，受管断言失败（红灯）。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_valid_真实_ESLint_ts_特有语法全样本可解析"
}
```

### SPEC-03 规则在 TS 文件上正确判定

规格原文：规则在 TS 文件上正确判定：atb 规则在 TS 文件上该报的报、不该报的不报——TS 语法本身不构成误报源。对 TS 语法存在误报或漏报的规则，在本单内逐条修正，或在 design.md 记明原因归到下一步；每条规则至少一组 TS 源码用例（普通写法 + TS 特有语法）由开发阶段补齐并登记。

##### SC-04 .ts 空 catch 命中吞错检查（该报的报）

- 对应规格：SPEC-03（该报的报）。
- 前置：无参工厂产出配置，真实 ESLint 执行。
- 输入：空 catch 块的 .ts 源码，文件路径 `src/app.ts`。
- 操作：`eslint.lintText(..., { filePath: 'src/app.ts', warnIgnored: false })`。
- 预期：仅命中 `atb/no-silent-catch` 一条；当前 .ts 不受管，断言失败（红灯）。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_空_catch_命中吞错检查"
}
```

##### SC-05 类型化普通代码零误报（不该报的不报）

- 对应规格：SPEC-03（不该报的不报）。
- 前置：无参工厂产出配置，真实 ESLint 执行。
- 输入：仅含类型注解变量与 console.log 的 .ts 源码，文件路径 `src/app.ts`。
- 操作：`eslint.lintText(..., { filePath: 'src/app.ts', warnIgnored: false })`。
- 预期：受管且消息为空——类型注解本身不得成为任何规则的误报源；当前 .ts 不受管，受管断言失败
  （红灯）。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_valid_真实_ESLint_ts_类型化代码零误报"
}
```

### SPEC-04 布局约定对 TS 文件同样生效

规格原文：布局约定对 TS 文件同样生效：全局声明（no-undef 与 Node/浏览器 globals）、testDir、browserDir、depsDir 对 `.ts`/`.tsx` 同一约定——testDir 下 TS 测试文件受测试纪律规则管辖；browserDir 下 TS 文件声明浏览器内置全局 + 语言内置，目录外 TS 文件保持 Node 全局（未声明名字照报）；depsDir 下 TS 文件随全局忽略层豁免。

##### SC-06 testDir 布局约定作用于 .ts 测试文件

- 对应规格：SPEC-04（testDir 布局约定）。
- 前置：无参工厂产出配置，真实 ESLint 执行。
- 输入：注册无断言用例的 .ts 测试源码，文件路径 `scripts/tests/export/ts-sample.test.ts`。
- 操作：`eslint.lintText(..., { filePath: 'scripts/tests/export/ts-sample.test.ts', warnIgnored: false })`。
- 预期：受管且命中 `atb/no-invalid-test-assertions`（测试纪律规则对 .ts 测试文件生效）；当前 .ts
  不受管，断言失败（红灯）。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_testDir_下_ts_测试缺断言命中"
}
```

##### SC-07 browserDir 与全局声明作用于 .ts

- 对应规格：SPEC-04（全局声明、browserDir）。
- 前置：`createConfig({ browserDir: 'assets/scripts' })`，真实 ESLint 执行。
- 输入：引用 `window.document.title` 的 .ts 源码，分别落在 `assets/scripts/ui.ts` 与 `src/app.ts`。
- 操作：两次 lintText 对比目录内外结果。
- 预期：browserDir 内 .ts 声明浏览器全局（window 放行、零消息）；目录外 .ts 保持 Node 全局基线，
  window 未声明报 `no-undef`；当前 .ts 不受管，目录外无诊断，断言失败（红灯）。depsDir 豁免为
  护栏行为（与八层内置忽略层同机制），不单独登记红灯。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_valid_真实_ESLint_browserDir_的_ts_声明浏览器全局"
}
```

### SPEC-05 运行时依赖与许可

规格原文：运行时依赖与许可：typescript-eslint 与 typescript 以运行时依赖（dependencies）引入，License 在开源友好白名单内（MIT / Apache-2.0），按开源选型规则在条目 licenses.md 登记；是否为项目配置启用类型感知解析（projectService/tsconfig），在 design.md 给出耗时对比后决定。

##### SC-08 typescript-eslint 与 typescript 以运行时依赖声明

- 对应规格：SPEC-05（运行时依赖与许可）。
- 前置：仓库根真实清单（lite-fs mock 排除仓库根，读取透传）。
- 输入：`package.json` 的 `dependencies` 字段。
- 操作：config 分区守护用例真实读取清单并断言字段。
- 预期：`typescript-eslint` 与 `typescript` 均在 `dependencies`（运行时依赖；测试期 devDependencies
  可用不能代替声明）；当前清单无这两个依赖，断言失败（红灯）。licenses.md 的登记内容由人工核对
  （UC-03），不进自动化断言。

```code-ref-js
{
  "path": "scripts/tests/config/package.test.mjs",
  "method": "test_valid_TS_支持依赖以运行时依赖声明"
}
```

### SPEC-06 README 说明 TS 项目接入方式

规格原文：README 说明 TS 项目接入方式：消费方按 README 即可完成 TS 项目接入（依赖、配置调用与布局约定说明）。

##### SC-09 README 含 TypeScript 接入说明

- 对应规格：SPEC-06（README 说明 TS 项目接入方式）。
- 前置：仓库根真实 README.md（i_createFixture 的 lite-fs mock 已排除仓库根，读取透传真实文件）。
- 输入：README.md 全文。
- 操作：断言其说明 typescript-eslint 依赖接入并含「TypeScript 项目接入 / TS 项目接入」说明，
  同时验证接入说明指向的工厂入口真实可用（createConfig 调用返回配置数组）。
- 预期：README 含 TS 接入说明；当前 README 无任何 TypeScript 内容，断言失败（红灯），开发阶段
  增补接入说明后转绿。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_README_说明_TS_项目接入方式"
}
```

## 开发阶段新增用例（逐规则 TS 矩阵，SPEC-03 / UC-01）

按 design.md 风险清单与受管序列逐规则补齐的 TS 源码用例：普通写法 + TS 特有语法各取其形，
断言该报的报、不该报的不报。全部经真实 ESLint（工厂产出 overrideConfig / Linter.verify）
执行，写出即绿；跨文件形态使用显式扩展名 `./x.ts`（免扩展名 TS 相对导入的循环图解析归下一条
需求，见 design.md）。每例的触发形态与断言目标在场景行说明。

逐规则覆盖对照（受管序列 + 测试块 + 清单面）：

| 规则 | 覆盖用例 | 方向 |
| --- | --- | --- |
| no-restricted-syntax | SC-01 | .ts 通配符导入报 |
| no-undef（基线环境） | SC-05、SC-07 | 类型化代码零误报；browserDir 内外全局差异 |
| no-unsafe-finally | MX-01 | finally 内 return 报 / 清理型放行 |
| atb/no-silent-catch | SC-04 | 空 catch 报 |
| atb/no-unused-exports | MX-02 | interface/enum 导出被 .ts 消费放行 / 死导出报 |
| atb/no-unused-file-private-codes | MX-03 | 装饰器与类型引用的 f_ 放行 / 零引用 f_ 报 |
| atb/no-unused-imports | MX-04 | import type 类型注解使用放行 / 死导入报 |
| atb/no-undeclared-dependencies-imports | MX-05 | 声明依赖放行 / undeclared 与 devOnly 报 |
| atb/no-blacklist-module-imports | MX-06 | node:fs 导入报 |
| atb/no-import-cycles | MX-07 | 显式扩展名循环报 / JSON 叶子与免扩展名不误报 |
| atb/no-wrong-access-level | MX-08 | 非导出函数无 f_ 报 / 类与 enum 形态零误报 |
| atb/no-out-of-level-access | MX-09 | 跨文件 f_ 导入报 / 无前缀名放行 |
| atb/no-undeclared-entry-in-test | MX-10 | .test.ts 无入口报 / 有入口放行 |
| atb/no-missing-test-comment | MX-11 | 缺紧邻注释报 |
| atb/no-skip-test-exectution | MX-12 | skip 缩减报 |
| atb/no-invalid-test-definition | MX-13 | 空标题报 |
| atb/no-invalid-test-assertions | SC-06 | 缺断言报 |
| atb/no-unawaited-test-operations | MX-14 | 丢弃 async Promise 报 |
| atb/no-fixed-sleep-in-test | MX-15 | 真实定时器报 |
| atb/no-custom-timers-in-test | MX-15 | TestContext 虚拟时钟报 |
| atb/no-direct-page-clock-in-test | MX-16 | 页面时钟直接 install 报 |
| atb/no-fake-page-interactions-in-test | MX-16 | force 点击报 |
| atb/no-external-reference-in-page-evaluate | MX-17 | evaluate 引用外部变量报 |
| atb/no-observation-data-write-in-test | MX-17 | 类型化普通用例零误报（该报方向由规则自身 JS 用例覆盖） |
| atb/no-unmocked-litenvi-in-test | MX-18 | 未装配门面报 |
| atb/no-unrestored-process-state-in-test | MX-18 | 进程状态未恢复报 |
| atb/no-uncleanup-injection-in-test | MX-19 | 只存移除句柄报 |
| atb/no-unreset-onRun-hooks-in-test | MX-19 | 命令钩子缺复位报 |
| atb/no-test-case-imports-in-test | MX-20 | 测试文件互导报 |
| atb/no-business-replacement-in-test | MX-20 | 业务模块成员替换报 |
| atb/no-unused-runtime-dependencies-in-package | MX-21 ～ MX-23 | TS 导入计数 / peer 伴生放行 / 伴生缺失照报 |
| atb/no-wrong-exports-in-package | MX-24 | 入口面指向 .test.ts 报 |
| 豁免专用用例：no-missing-config-tests、no-missing-bin-tests、no-loose-dependency-specs | — | JSON / 根配置专属块，无 TS 解析面对应（package.json 与 eslint.config.mjs 不是 TS 家族文件）；TS 项目沿用 .mjs 约定守护（design.md 已记明约定不随 TS 扩展） |

##### MX-01 ts_finally 内 return 命中

- 对应规格：SPEC-03（no-unsafe-finally）。
- 输入：带类型注解的 finally return 形态与清理形态，路径 src/flow.ts。
- 预期：return 形态命中 no-unsafe-finally 一条；清理形态零消息。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_finally_内_return_命中"
}
```

##### MX-02 ts_消费图放行被导 Interface 与枚举

- 对应规格：SPEC-03（no-unused-exports）。
- 输入：src/lib.ts 导出 interface/enum/函数，src/main.ts 经显式扩展名与 import type 消费（夹具预置）；src/dead.ts 无消费导出。
- 预期：lib.ts 零死导出诊断；dead.ts 报 unusedExport。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_消费图放行被导_Interface_与枚举"
}
```

##### MX-03 ts_装饰器引用的私有函数不误报

- 对应规格：SPEC-03（no-unused-file-private-codes）。
- 输入：@f_dec 双形态装饰器 + f_Shape 类型注解的存活样本；f_dead 零引用样本。
- 预期：存活样本零诊断；f_dead 报文件私有死代码。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_装饰器引用的私有函数不误报"
}
```

##### MX-04 ts_import_type_引用计数

- 对应规格：SPEC-03（no-unused-imports；风险清单第一项）。
- 输入：import type 在类型注解使用；未使用 import type；未使用值导入。
- 预期：类型注解使用放行；两种未使用形态各报死导入。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_import_type_引用计数"
}
```

##### MX-05 ts_依赖三级链同口径

- 对应规格：SPEC-03（no-undeclared-dependencies-imports）。
- 输入：.ts 生产文件分别导入 litenvi-node（dependencies）、not-a-pkg（未声明）、eslint（devDependencies）。
- 预期：声明依赖放行；undeclared 与 devOnly 各按原口径报告。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_依赖三级链同口径"
}
```

##### MX-06 ts_黑名单模块命中

- 对应规格：SPEC-03（no-blacklist-module-imports）。
- 输入：.ts 导入 node:fs 并使用。
- 预期：命中 deniedModule 一条。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_黑名单模块命中"
}
```

##### MX-07 ts_模块图循环与 JSON 叶子

- 对应规格：SPEC-03（no-import-cycles）。
- 输入：src/one.ts ↔ src/two.ts 显式扩展名循环；config.json 导入；免扩展名 TS 相对导入。
- 预期：循环报 dependencyCycle 一条；JSON 与免扩展名形态零诊断。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_模块图循环与_JSON_叶子"
}
```

##### MX-08 ts_访问级别类与枚举形态

- 对应规格：SPEC-03（no-wrong-access-level）。
- 输入：非导出无前缀函数；interface/type alias/enum/类形态集合。
- 预期：前者报 notFilePrivate；后者零诊断。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_访问级别类与枚举形态"
}
```

##### MX-09 ts_越级访问同口径

- 对应规格：SPEC-03（no-out-of-level-access）。
- 输入：src/api.ts 导入 ./secret.ts 的 f_secret；./plain.ts 的 helper。
- 预期：f_ 跨文件报 filePrivateAccess；普通名放行。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_越级访问同口径"
}
```

##### MX-10 ts_测试分区入口纪律

- 对应规格：SPEC-04（no-undeclared-entry-in-test 对 .test.ts 生效）。
- 输入：仅驱 node:test 的 TS 测试文件；经包名自引用使用 exports 入口的 TS 测试文件。
- 预期：无入口报 missingExportEntry；有入口零诊断。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_测试分区入口纪律"
}
```

##### MX-11 ts_测试缺紧邻注释命中

- 对应规格：SPEC-04（no-missing-test-comment 对 .test.ts 生效）。
- 输入：无紧邻注释用例的 TS 测试文件。
- 预期：报 missingScenario。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_测试缺紧邻注释命中"
}
```

##### MX-12 ts_skip_缩减命中

- 对应规格：SPEC-04（no-skip-test-exectution 对 .test.ts 生效）。
- 输入：test.skip 的 TS 测试文件。
- 预期：命中跳过禁令。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_skip_缩减命中"
}
```

##### MX-13 ts_空标题用例命中

- 对应规格：SPEC-04（no-invalid-test-definition 对 .test.ts 生效）。
- 输入：空标题 + 具名回调的 TS 测试文件。
- 预期：报 missingTestName。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_空标题用例命中"
}
```

##### MX-14 ts_未消费异步操作命中

- 对应规格：SPEC-04（no-unawaited-test-operations 对 .test.ts 生效）。
- 输入：本地 async 函数定义后调用未消费的 TS 测试文件。
- 预期：报 unawaitedOperation。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_未消费异步操作命中"
}
```

##### MX-15 ts_定时器纪律命中

- 对应规格：SPEC-04（no-fixed-sleep-in-test、no-custom-timers-in-test 对 .test.ts 生效）。
- 输入：globalThis.setTimeout 用例；t.mock.timers.enable() 用例（行内对象类型注解）。
- 预期：realTimer 与 customTimers 各命中一条。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_定时器纪律命中"
}
```

##### MX-16 ts_页面时钟与强制点击命中

- 对应规格：SPEC-04（no-direct-page-clock-in-test、no-fake-page-interactions-in-test 对 .test.ts 生效）。
- 输入：page.clock.install 用例；page.click force 用例（页面句柄经用例参数解构）。
- 预期：directInstall 与 forcedInteraction 各命中一条。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_页面时钟与强制点击命中"
}
```

##### MX-17 ts_page_evaluate_外部引用与观察数据

- 对应规格：SPEC-04（no-external-reference-in-page-evaluate 报；no-observation-data-write-in-test 不误报）。
- 输入：evaluate 引用外部变量用例；含 interface 与类型注解的普通用例。
- 预期：外部引用命中；普通形态零观察数据诊断。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_page_evaluate_外部引用与观察数据"
}
```

##### MX-18 ts_litenvi_装配与进程恢复命中

- 对应规格：SPEC-04（no-unmocked-litenvi-in-test、no-unrestored-process-state-in-test 对 .test.ts 生效）。
- 输入：liteFs 直接使用的 TS 用例；process.env 修改不恢复的 TS 用例。
- 预期：missingSwitch 与 globalStateLeak 各命中一条。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_litenvi_装配与进程恢复命中"
}
```

##### MX-19 ts_注入清理与命令钩子命中

- 对应规格：SPEC-04（no-uncleanup-injection-in-test、no-unreset-onRun-hooks-in-test 对 .test.ts 生效）。
- 输入：t_inject 只存句柄用例；t_onRun 登记不复位用例。
- 预期：unregisteredInject 与 missingHookReset 各命中一条。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_注入清理与命令钩子命中"
}
```

##### MX-20 ts_测试互导与业务替换命中

- 对应规格：SPEC-04（no-test-case-imports-in-test、no-business-replacement-in-test 对 .test.ts 生效）。
- 输入：导入 sibling.test.ts 的 TS 用例；对包入口对象成员赋值替换的 TS 用例。
- 预期：testFileDependency 与 businessReplacement 各命中一条。

```code-ref-js
{
  "path": "scripts/tests/export/config-typescript-tests.mjs",
  "method": "test_invalid_真实_ESLint_ts_测试互导与业务替换命中"
}
```

##### MX-21 TS_源码导入计入使用且死依赖照报

- 对应规格：SPEC-03（no-unused-runtime-dependencies-in-package 扫描 TS 源码）。
- 输入：dependencies 声明 used-pkg 与 dead-pkg，used-pkg 仅由 src/main.ts 消费。
- 预期：仅 dead-pkg 报一条；.ts 导入消费放行。

```code-ref-js
{
  "path": "scripts/tests/export/no-unused-runtime-dependencies-in-package.test.mjs",
  "method": "test_invalid_TS_源码导入计入使用且死依赖照报"
}
```

##### MX-22 解析器伴生_peer_依赖放行

- 对应规格：SPEC-05（typescript 伴生认定）。
- 输入：dependencies 声明 typescript 与 typescript-eslint，源码仅导入 typescript-eslint；node_modules/typescript-eslint/package.json 带 peerDependencies.typescript。
- 预期：无诊断。

```code-ref-js
{
  "path": "scripts/tests/export/no-unused-runtime-dependencies-in-package.test.mjs",
  "method": "test_valid_解析器伴生_peer_依赖放行"
}
```

##### MX-23 伴生清单缺失时_peer_死依赖照报

- 对应规格：SPEC-05（伴生认定不猜测）。
- 输入：同 MX-22 形态但 node_modules 无伴生清单。
- 预期：typescript 报一条死依赖。

```code-ref-js
{
  "path": "scripts/tests/export/no-unused-runtime-dependencies-in-package.test.mjs",
  "method": "test_invalid_伴生清单缺失时_peer_死依赖照报"
}
```

##### MX-24 入口面指向_ts_测试文件报告

- 对应规格：SPEC-04（测试文件识别扩展 .test.ts）。
- 输入：bin 与 exports 指向 scripts/tests 内 .test.ts 文件。
- 预期：两个入口各报一条 faceTargetInternal。

```code-ref-js
{
  "path": "scripts/tests/export/no-wrong-exports-in-package.test.mjs",
  "method": "test_invalid_入口面指向_ts_测试文件报告"
}
```

## 未覆盖范围

- UC-01：逐规则 TS 用例矩阵（每条规则至少一组 TS 源码用例；重点实测 no-unused-imports 的 import type 引用计数、no-wrong-access-level / no-unused-file-private-codes 的类与 enum 形态、no-import-cycles 的 .ts 模块图与 JSON 导入、no-undeclared-dependencies-imports 的 .ts 路径解析）。（结论：已答复——本单验收标准 2 已明确要求逐规则补 TS 用例；落实：AI 开发阶段逐规则补齐并在本文件登记，误报/漏报按验收标准 2 修正或在 design.md 记明归到下一步。）
- UC-02：类型感知解析（projectService/tsconfig）的耗时对比与是否开放为可选能力。（结论：已答复——验收标准 4 已定流程：是否启用需项目配置的类型感知解析，在 design.md 给出耗时对比后决定；落实：开发阶段在 design.md 记录耗时对比与结论，未决定前不接线。）
- UC-03：licenses.md 登记内容核对（typescript-eslint / MIT、typescript / Apache-2.0、版本、引入方式、仓库地址），不进自动化断言。（结论：已答复——验收标准 4 已要求以运行时依赖引入并按开源选型规则登记 licenses.md；落实：开发阶段创建条目 licenses.md，人工验收时核对。）
- UC-04：三个仓库扫描分析库（exports-test-analysis、test-entry-analysis、config-test-analysis）的 TS 支持（Espree 直解析与写死的 .mjs 命名约定）。（结论：另立单——README 已写明由下一条需求处理，属用户确认的本单范围外事项；落实：本单不改 scripts/lib/，后续需求承接。）
- depsDir 豁免 TS 文件为护栏行为（与八层内置忽略层同机制，忽略层行为由既有 config.test.mjs 用例覆盖；当前 .ts 全域不受管时该观察面无区分度，不单独登记红灯）。（结论：不处理——护栏机制已有既有用例覆盖，且 SPEC-04 红灯已锁定 TS 受管前提，无独立新行为可断言。）
