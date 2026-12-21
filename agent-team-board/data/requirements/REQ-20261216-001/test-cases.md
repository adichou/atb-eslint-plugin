# 测试用例 — REQ-20261216-001 在 createConfig 中统一启用 bin 与 exports 测试覆盖检查

> v2 分析（litenvi 已引入）：登记本单新行为的红灯用例，实现完成前保持红灯作为开发输入；护栏用例随文件存在但不登记。

## 用例统计

- 总数：44 例 = 分析登记 6 例（`scripts/tests/export/config.test.mjs`：登记红灯 5 例 SC-01～SC-05 + 随文件护栏 1 例 SC-04B 不登记）＋ 开发期迁移登记 38 例（SC-04-01～SC-04-38，`scripts/tests/export/<规则名>-create-tests.mjs`，开发期写绿登记，无需红灯；SC-04-36 为 REQ-20261213-001 合入的新规则补登记，SC-04-37 为 REQ-20261215-002 合入的新规则补登记，SC-04-38 为 REQ-20261217-003 合入的新规则补登记，见下文）。
- 规格维度分布：SPEC-01×2（SC-01 行为、SC-02 结构）、SPEC-02×2（SC-03 结构、SC-04 行为）＋护栏 1 例（SC-04B 放行半边）、SPEC-03×1（SC-05）、SPEC-04×38（SC-04-01～SC-04-38 迁移装配覆盖，实现期按 SCEN-01 实际诊断清单逐文件登记，SC-04-36 ～ SC-04-38 按合回前验证的实际诊断补登记）、SPEC-05×0（豁免专用用例）。
- 当前红绿（2026-12-21 上报轮合并树实测）：接线完成后 5 个登记红灯全部转绿，护栏 SC-04B 保持绿，`config.test.mjs` 61 例全绿；38 个迁移覆盖用例全绿（含 SC-04-36 ～ SC-04-38，`node --test "scripts/tests/**/*-create-tests.mjs"`）；全仓 `npm run lint` 0 错误 0 警告（35 条迁移诊断与 SC-04-36 ～ SC-04-38 增补诊断已全部清零）。
- 关联命令：`node --test scripts/tests/export/config.test.mjs`；迁移覆盖：`node --test "scripts/tests/**/*-create-tests.mjs"`；lint：`npm run lint`；AC-04 证据：`npm test`。
- 用例影响：既有用例零修改、零删除；分析登记新增 6 例全部对应本单新行为（接线前工厂不产出 exports 规则块）；开发期按 SPEC-04 另新增 35 例迁移装配覆盖（实现期写绿）。反查清单见「既有用例影响说明」。

## 具体用例

### SPEC-01 createConfig 缺省接线 exports 覆盖检查（error）

规格全文：调用 `createConfig()` 不传任何参数时，产出的 flat config 里 `atb/no-missing-exports-tests` 被接线为 `error`——接线块锚定根配置文件双形态 `['eslint.config.mjs', 'eslint.config.ts']`（与 `atb/no-missing-config-tests`、`atb/no-missing-bin-tests` 同一块）；该规则在全部产出中恰好接线一处（同一规则不出现在多个块，不产生覆盖语义）；缺省选项为透传形态 `['error', { testDir: 'scripts/tests', packageJsonPath: 'package.json' }]`；行为可验证：对内存夹具项目（`package.json` 的 `exports` 把 `.` 指到导出了公开方法 `create` 的入口文件、项目内无任何约定命名覆盖用例），用真实 ESLint 检查夹具根配置文件，`atb/no-missing-exports-tests` 报 `missingExportsMethod`、指出入口子路径与方法名。

#### 正常流程

##### SC-01 缺省接线真实报告无覆盖的公开方法

- 场景：仅调用 `createConfig()`（不手动注册任何规则），真实 ESLint 检查夹具项目根配置。
- 输入：内存夹具 `package.json` 声明 `exports '.' → './lib/entry.mjs'`，入口导出公开方法 `create`；项目内没有任何约定命名覆盖用例。
- 预期 1：`atb/no-missing-exports-tests` 恰好一条诊断（实现前工厂不接线、诊断为空，红灯）。
- 预期 2：诊断 `messageId` 为 `missingExportsMethod`，消息含方法 `'create'` 与入口 `'.'`。
- 独立观测：`Linter.verify` 返回的诊断列表按 ruleId 过滤后核对条数与文案；配置全部来自工厂产出，无任何手工接线。

```code-ref-js
{
  "path": "scripts/tests/export/config.test.mjs",
  "method": "testExportsWiringDefaultReportsUncoveredMethod"
}
```

##### SC-02 缺省接线结构形态

- 场景：无参调用 `createConfig()`，直接检查产出的配置数组结构。
- 输入：无参数工厂调用。
- 预期 1：含 `atb/no-missing-exports-tests` 的配置块恰好一个（实现前为 0，红灯）。
- 预期 2：该块 `files` 为 `['eslint.config.mjs', 'eslint.config.ts']`。
- 预期 3：规则值为 `['error', { testDir: 'scripts/tests', packageJsonPath: 'package.json' }]`。
- 独立观测：产出数组本身（公开工厂的返回合同），不依赖任何夹具。

```code-ref-js
{
  "path": "scripts/tests/export/config.test.mjs",
  "method": "testExportsWiringDefaultStructuralForm"
}
```

### SPEC-02 工厂入参透传目录与清单选项

规格全文：`createConfig({ testDir, packageJsonPath })` 把两个值原样透传给 exports 规则——结构上接线块内规则选项为 `['error', { testDir: <传入值>, packageJsonPath: <传入值> }]`；行为上读面真实生效：夹具项目用自定义布局（锚定 `package.json` 之外把 exports 声明放在自定义清单、覆盖用例分区用自定义 `testDir`），规则读自定义清单枚举入口、只认自定义分区里的覆盖证据：缺省分区里放再合规的覆盖用例也不算数，无覆盖时照报；自定义分区里放合规命名且实际调用该方法的用例时放行。边界澄清：`packageJsonPath` 只决定规则读哪份清单拿 exports；包根锚定是规则内置口径，夹具根仍须有 `package.json`。

#### 正常流程

##### SC-03 工厂入参透传结构形态

- 场景：自定义入参调用工厂，检查产出结构。
- 输入：`createConfig({ testDir: 'custom/tests', packageJsonPath: 'configs/manifest.json' })`。
- 预期 1：接线块恰好一个。
- 预期 2：规则值为 `['error', { testDir: 'custom/tests', packageJsonPath: 'configs/manifest.json' }]`（入参原样进入选项，实现前红灯）。
- 独立观测：产出数组本身。

```code-ref-js
{
  "path": "scripts/tests/export/config.test.mjs",
  "method": "testExportsWiringOptionsPassThroughStructural"
}
```

##### SC-04 自定义清单与分区真实生效且缺省分区不算

- 场景：自定义清单与自定义分区的行为鉴别——若实现退回缺省清单或缺省分区，本用例会因误放行而失败，因此能同时检出两种透传缺失。
- 输入：夹具根有锚定 `package.json`（无 exports）；exports 声明在自定义清单 `configs/manifest.json`（`'.' → './src/main.mjs'`，入口导出 `connect`）；缺省分区 `scripts/tests/export/` 放合规命名（`main-core-tests.mjs`）且实际调用 `connect` 的用例；调用 `createConfig({ testDir: 'custom/tests', packageJsonPath: 'configs/manifest.json' })` 检查夹具根配置。
- 预期 1：`atb/no-missing-exports-tests` 恰好一条诊断（规则读自定义清单、只认自定义分区，缺省分区证据不参与判定；实现前红灯）。
- 预期 2：诊断 `messageId` 为 `missingExportsMethod`，消息含方法 `'connect'`。
- 独立观测：诊断列表按 ruleId 过滤后核对条数与文案。

```code-ref-js
{
  "path": "scripts/tests/export/config.test.mjs",
  "method": "testExportsWiringHonorsCustomManifestAndTestDir"
}
```

#### 异常流程（护栏，随文件存在、不登记红灯）

##### SC-04B 自定义分区合规覆盖放行

- 场景：与 SC-04 同布局，覆盖用例改放自定义分区 `custom/tests/export/`（合规命名且实际调用 `connect`），验证放行半边——防止「接线后恒报」的实现回归。当前即绿（规则未接线时诊断恒空），故不作为红灯登记、不附 code-ref 引用。
- 输入 / 预期：`atb/no-missing-exports-tests` 无诊断。
- 位置：护栏用例随红灯用例同文件（`scripts/tests/export/config.test.mjs`，具名回调 `testExportsWiringCustomPartitionCoverSilences`），仅随文件存在、不登记核验。

### SPEC-03 bin 接线保持并与 exports 共存

规格全文：既有 bin 接线不变（`atb/no-missing-bin-tests` 接线为 `['error', { testDir }]`，与 config 守护同块）。一次 `createConfig()` 调用里两规则同时生效：夹具项目同时缺 bin 命令用例与 exports 方法覆盖时，用真实 ESLint 检查同一份产出配置，两条规则各自报告自己的缺口，互不挤占。

#### 正常流程

##### SC-05 exports 接线与既有 bin 接线共存

- 场景：一次工厂调用同时接线并真实触发两条覆盖检查。
- 输入：夹具 `package.json` 同时声明 `exports`（`'.' → './lib/entry.mjs'` 导出 `create`）与 `bin`（`fixture-cli → './bin/cli.mjs'`，入口文件存在），两者都无覆盖用例。
- 预期 1（护栏）：bin 接线块恰好一个，规则值保持 error 与 testDir 透传（现状已绿；2026-12-21 复工轮注：dev 侧已合入条目为 bin 报错文案接上出处目录，接线形态扩为 `['error', { testDir, referencesDir: <缺省目录> }]`，断言随合并后现状核对，护栏意图不变）。
- 预期 2：exports 接线块恰好一个且级别为 `error`（实现前红灯）。
- 预期 3：真实 ESLint 下 exports 恰好一条诊断、含 `'create'`（实现前红灯）。
- 预期 4：真实 ESLint 下 bin 恰好一条诊断、含命令名 `fixture-cli`（现状已绿，共存不挤占）。
- 独立观测：同一份工厂产出数组分别按两条规则的 ruleId 过滤诊断。

```code-ref-js
{
  "path": "scripts/tests/export/config.test.mjs",
  "method": "testExportsWiringCoexistsWithBinWiring"
}
```

### SPEC-04 本仓自检闭环

豁免专用用例：本仓 lint 诊断属「真实仓库状态」断言——接线实现前规则未接线、该断言恒绿，不是有效红灯，登记会违反红灯合同。验收落在 AC-04（开发收口时本仓 `npm run lint` 无该规则诊断、`npm test` 全绿、新覆盖用例被现有通配发现）；迁移覆盖用例的逐文件清单依赖实现时的规则集状态，开发期按实际诊断生成（UC-04）。

#### 开发期迁移用例登记（SPEC-04 / AC-04，2026-12-21 实施产出）

接线实现后按 SCEN-01 口径对本仓 lint 实测：恰好新增 35 条「公开方法 `create` 缺少测试证据」诊断，全部来自 `./rules/*.mjs` 通配入口（35 个规则文件各 1 条），与分析登记清单一致；`config.mjs` 入口由既有 `config-factory-tests.mjs` 覆盖，plugin.mjs 两个入口无可静态识别的可调用成员，均不报。迁移方式：为每个规则文件补一个出口分区约定命名覆盖文件（`<规则名>-create-tests.mjs`），用例在最小规则上下文桩上实际调用该规则默认导出对象的 `create` 方法（静态调用图证据口径），文件由 `npm test` 现有通配 `scripts/tests/**/*-tests.mjs` 发现。35 例登记如下（SC-04-36 为后续增补）：

增补说明（2026-12-21）：上一轮合回前验证发现 1 条新诊断——已合入的 REQ-20261213-001 新增规则 `no-undeclared-env-vars`，其既有行为用例 `no-undeclared-env-vars.test.mjs` 命名不符合出口分区约定（缺 `-<后缀>-tests` 形态），被本单新启用的 exports 覆盖检查点名。按同一迁移方式为该规则补一个约定命名覆盖文件（SC-04-36），不改动该单已合入的用例与文件。

增补说明二（2026-12-21 复工轮）：本轮认领同步 dev 后 lint 复验发现两类新差距——已合入的 REQ-20261215-005 使测试注释四要素成为 lint 要求，本单 36 个迁移覆盖用例的紧邻注释补齐「输入：」「预期：」「单号：」标注（只补注释，不改任何断言与用例体），`config.test.mjs` 护栏用例 SC-04B 的紧邻注释改为以「场景：」起头（原文内容不变）；已合入的 REQ-20261215-002 新增规则 `no-unregistered-eslint-disable` 被本单启用的 exports 覆盖检查点名，按同一迁移方式补一个约定命名覆盖文件（SC-04-37），不改动该单已合入的用例与文件。

增补说明三（2026-12-21 上报轮）：首次上报被已确认用例保护检查拦下——并发条目在检查前把新提交合进了 dev（REQ-20261217-003 等），工作树同步的还是旧 dev，缺 dev 新带入的用例被判为「本单删除」。经再次合并最新 dev（合并 5def8b9，无冲突）补齐后，新合入的 REQ-20261217-003 规则 `no-unasserted-page-click-in-test` 又被本单启用的 exports 覆盖检查点名，按同一迁移方式补一个约定命名覆盖文件（SC-04-38），不改动该单已合入的用例与文件。

##### SC-04-01 no-blacklist-module-imports 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-blacklist-module-imports-create-tests.mjs",
  "method": "testNoBlacklistModuleImportsCreateReturnsVisitor"
}
```

##### SC-04-02 no-business-imports-in-lib 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-business-imports-in-lib-create-tests.mjs",
  "method": "testNoBusinessImportsInLibCreateReturnsVisitor"
}
```

##### SC-04-03 no-business-replacement-in-test 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-business-replacement-in-test-create-tests.mjs",
  "method": "testNoBusinessReplacementInTestCreateReturnsVisitor"
}
```

##### SC-04-04 no-custom-timers-in-test 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-custom-timers-in-test-create-tests.mjs",
  "method": "testNoCustomTimersInTestCreateReturnsVisitor"
}
```

##### SC-04-05 no-direct-page-clock-in-test 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-direct-page-clock-in-test-create-tests.mjs",
  "method": "testNoDirectPageClockInTestCreateReturnsVisitor"
}
```

##### SC-04-06 no-external-reference-in-page-evaluate 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-external-reference-in-page-evaluate-create-tests.mjs",
  "method": "testNoExternalReferenceInPageEvaluateCreateReturnsVisitor"
}
```

##### SC-04-07 no-fake-page-interactions-in-test 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-fake-page-interactions-in-test-create-tests.mjs",
  "method": "testNoFakePageInteractionsInTestCreateReturnsVisitor"
}
```

##### SC-04-08 no-fixed-sleep-in-test 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-fixed-sleep-in-test-create-tests.mjs",
  "method": "testNoFixedSleepInTestCreateReturnsVisitor"
}
```

##### SC-04-09 no-import-cycles 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-import-cycles-create-tests.mjs",
  "method": "testNoImportCyclesCreateReturnsVisitor"
}
```

##### SC-04-10 no-invalid-test-assertions 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-invalid-test-assertions-create-tests.mjs",
  "method": "testNoInvalidTestAssertionsCreateReturnsVisitor"
}
```

##### SC-04-11 no-invalid-test-definition 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-invalid-test-definition-create-tests.mjs",
  "method": "testNoInvalidTestDefinitionCreateReturnsVisitor"
}
```

##### SC-04-12 no-loose-dependency-specs 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-loose-dependency-specs-create-tests.mjs",
  "method": "testNoLooseDependencySpecsCreateReturnsVisitor"
}
```

##### SC-04-13 no-missing-bin-tests 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests-create-tests.mjs",
  "method": "testNoMissingBinTestsCreateReturnsVisitor"
}
```

##### SC-04-14 no-missing-config-tests 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-config-tests-create-tests.mjs",
  "method": "testNoMissingConfigTestsCreateReturnsVisitor"
}
```

##### SC-04-15 no-missing-exports-tests 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests-create-tests.mjs",
  "method": "testNoMissingExportsTestsCreateReturnsVisitor"
}
```

##### SC-04-16 no-missing-test-comment 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-test-comment-create-tests.mjs",
  "method": "testNoMissingTestCommentCreateReturnsVisitor"
}
```

##### SC-04-17 no-observation-data-write-in-test 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-observation-data-write-in-test-create-tests.mjs",
  "method": "testNoObservationDataWriteInTestCreateReturnsVisitor"
}
```

##### SC-04-18 no-out-of-level-access 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-out-of-level-access-create-tests.mjs",
  "method": "testNoOutOfLevelAccessCreateReturnsVisitor"
}
```

##### SC-04-19 no-silent-catch 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-silent-catch-create-tests.mjs",
  "method": "testNoSilentCatchCreateReturnsVisitor"
}
```

##### SC-04-20 no-skip-test-exectution 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-skip-test-exectution-create-tests.mjs",
  "method": "testNoSkipTestExectutionCreateReturnsVisitor"
}
```

##### SC-04-21 no-test-case-imports-in-test 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-test-case-imports-in-test-create-tests.mjs",
  "method": "testNoTestCaseImportsInTestCreateReturnsVisitor"
}
```

##### SC-04-22 no-unawaited-test-operations 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-unawaited-test-operations-create-tests.mjs",
  "method": "testNoUnawaitedTestOperationsCreateReturnsVisitor"
}
```

##### SC-04-23 no-uncleanup-injection-in-test 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-uncleanup-injection-in-test-create-tests.mjs",
  "method": "testNoUncleanupInjectionInTestCreateReturnsVisitor"
}
```

##### SC-04-24 no-undeclared-dependencies-imports 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-undeclared-dependencies-imports-create-tests.mjs",
  "method": "testNoUndeclaredDependenciesImportsCreateReturnsVisitor"
}
```

##### SC-04-25 no-undeclared-entry-in-test 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-undeclared-entry-in-test-create-tests.mjs",
  "method": "testNoUndeclaredEntryInTestCreateReturnsVisitor"
}
```

##### SC-04-26 no-unmocked-litenvi-in-test 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-unmocked-litenvi-in-test-create-tests.mjs",
  "method": "testNoUnmockedLitenviInTestCreateReturnsVisitor"
}
```

##### SC-04-27 no-unregistered-browser-global-export 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-browser-global-export-create-tests.mjs",
  "method": "testNoUnregisteredBrowserGlobalExportCreateReturnsVisitor"
}
```

##### SC-04-28 no-unreset-onRun-hooks-in-test 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-unreset-onRun-hooks-in-test-create-tests.mjs",
  "method": "testNoUnresetOnRunHooksInTestCreateReturnsVisitor"
}
```

##### SC-04-29 no-unrestored-process-state-in-test 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-unrestored-process-state-in-test-create-tests.mjs",
  "method": "testNoUnrestoredProcessStateInTestCreateReturnsVisitor"
}
```

##### SC-04-30 no-unused-exports 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-unused-exports-create-tests.mjs",
  "method": "testNoUnusedExportsCreateReturnsVisitor"
}
```

##### SC-04-31 no-unused-file-private-codes 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-unused-file-private-codes-create-tests.mjs",
  "method": "testNoUnusedFilePrivateCodesCreateReturnsVisitor"
}
```

##### SC-04-32 no-unused-imports 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-unused-imports-create-tests.mjs",
  "method": "testNoUnusedImportsCreateReturnsVisitor"
}
```

##### SC-04-33 no-unused-runtime-dependencies-in-package 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-unused-runtime-dependencies-in-package-create-tests.mjs",
  "method": "testNoUnusedRuntimeDependenciesInPackageCreateReturnsVisitor"
}
```

##### SC-04-34 no-wrong-access-level 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-wrong-access-level-create-tests.mjs",
  "method": "testNoWrongAccessLevelCreateReturnsVisitor"
}
```

##### SC-04-35 no-wrong-exports-in-package 装配覆盖

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-wrong-exports-in-package-create-tests.mjs",
  "method": "testNoWrongExportsInPackageCreateReturnsVisitor"
}
```

##### SC-04-36 no-undeclared-env-vars 装配覆盖（REQ-20261213-001 合入增补）

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-undeclared-env-vars-create-tests.mjs",
  "method": "testNoUndeclaredEnvVarsCreateReturnsVisitor"
}
```

##### SC-04-37 no-unregistered-eslint-disable 装配覆盖（REQ-20261215-002 合入增补）

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-eslint-disable-create-tests.mjs",
  "method": "testNoUnregisteredEslintDisableCreateReturnsVisitor"
}
```

##### SC-04-38 no-unasserted-page-click-in-test 装配覆盖（REQ-20261217-003 合入增补）

- 分组：SPEC-04 本仓自检闭环（出口迁移证据，开发期写绿登记）。
- 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面）。
- 预期：实际调用该规则默认导出对象的 create 返回访客对象，且访客键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-unasserted-page-click-in-test-create-tests.mjs",
  "method": "testNoUnassertedPageClickInTestCreateReturnsVisitor"
}
```

### SPEC-05 使用方文档与变更记录同步

豁免专用用例：文档口径属人工核对项，没有可执行断言面；验收落在 AC-05（README / FEATURES / GUIDE / CHANGELOG 中英文与实际行为一致）。

## 场景登记

| 编号 | 场景 | 去向 |
| ---- | ---- | ---- |
| SCEN-01 | 本仓接线后新增 35 条 `create` 缺证据诊断（`./rules/*.mjs` 通配入口，35 个规则文件各 1 条），需迁移补足调用证据后 lint 才能全绿 | （对应：SPEC-04，豁免专用用例） |
| SCEN-02 | REQ-20261214-003（统一三分区命名）落地后，本单迁移覆盖文件的命名跟随其统一口径 | （处置：UC-01） |
| SCEN-03 | 下游使用项目升级工厂后 lint 新增 exports 诊断：此前手动注册的项目不受影响；未接线的项目新增报错属规则本意 | （处置：UC-02） |
| SCEN-04 | 无 exports 声明 / 清单不可读 / 入口目标缺失 / 成员无法静态识别的项目，接线后不误报、给可定位提示 | （处置：UC-03） |

## 既有用例影响说明

反查口径：本单改动入口是公开工厂 `createConfig` 与其根配置块；按「检索 createConfig / config.mjs 引用」反查全部测试文件（21 个文件命中，逐一核对），结论：**既有用例全部不受影响，零修改**。依据：

| 测试文件 | 是否受影响 | 核查依据 |
| -------- | ---------- | -------- |
| `scripts/tests/export/config.test.mjs` | 否（本单新增用例宿主） | 既有 51 例中仅 2 例对根配置跑 `lintText` 并断言精确条数（「根配置 devDependencies 放行」断零、「根配置未声明依赖命中」断一）：接线后 exports 规则对 beforeEach 夹具不产生诊断——夹具 `plugin.mjs` 默认导出对象唯一字面键 `rules` 的值是对象、非可调用成员，无 bin，config 守护用例在位。其余结构断言按规则 ID 定位或遍历全部规则断 error 级别：新接线为 error 且恰好一处，满足「同名块无覆盖语义」检查。2026-12-21 实测 51 例全绿。 |
| `scripts/tests/export/config-factory-tests.mjs` | 否 | 只调用 `createConfig()` 断言产出数组非空、插件注册与规则块在位，接线为增量。 |
| `scripts/tests/export/config-environments.test.mjs` / `config-item-number.test.mjs` / `config-typescript-tests.mjs` / `test-rule-categories.test.mjs` | 否 | 均按规则 ID（或过滤到目标规则块）定位断言，不枚举完整规则清单；config-typescript 的检查对象是 TS 测试文件，exports 规则锚点为根配置，不涉。 |
| `scripts/tests/export/no-missing-exports-tests.test.mjs` / `no-missing-bin-tests.test.mjs` / `no-missing-config-tests.test.mjs` / `ts-scan-tests.mjs` | 否 | 规则自身用例按单规则接线 Linter，不经工厂产出。 |
| `scripts/tests/config/eslint.config.test.mjs` / `package.test.mjs` | 否 | 断言「some 块」存在性（plugins / rules 关键字段在位），不枚举完整规则清单。 |
| 其余按文件名检索命中的文件（config-partition、hooks-entry 等） | 否 | 实际导入的是单规则模块或夹具文件，不经工厂。 |

## 未覆盖范围

- **UC-01 REQ-20261214-003 命名统一后的迁移文件重命名跟随**：该单（统一 bin、config、export 分区命名为 `<前缀>-<非空后缀>-test.mjs`）截至 2026-12-21 为 submitted 未落地；本单迁移文件按实现时 `naming-conventions.mjs` 现行约定命名，该单先行合入时跟随新命名。（结论：不处理——命名以实现时 naming-conventions.mjs 单一来源为准，不锁具体文件名；本单验收只约束 lint / test 结果，该单合入后由其统一口径自然覆盖，无需另立单。）
- **UC-02 下游真实使用仓库的升级回归**：升级后新增诊断属规则本意。（结论：不处理——不在本仓可测范围；升级影响已由 SPEC-05 要求记入 CHANGELOG 中英文，供下游自行评估。）
- **UC-03 两条覆盖规则自身的证据判定细节**（重导出、条件导出、CJS、通配展开、静态分析预算、绝对路径 fail-loud、无清单不设要求等）。（结论：不处理——由规则自身既有用例覆盖（`no-missing-exports-tests.test.mjs` / `no-missing-bin-tests.test.mjs`），本单只验收工厂接线，不重复建用例。）
- **UC-04 本仓 35 条迁移覆盖用例的逐文件清单**。（结论：不处理——清单依赖实现时的规则集状态，开发期按实际诊断生成；验收以 AC-04（本仓 lint / npm test 全绿）为准，不预写死。）
