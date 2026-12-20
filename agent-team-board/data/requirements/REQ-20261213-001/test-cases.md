# 测试用例 — REQ-20261213-001 新增规则：检测代码读写的未声明环境变量

> TDD 流程：先在这里列出用例并跑红，再实现代码跑绿。

## 用例统计

- **总数：15**。已登记红灯用例 15（SC-01～SC-15，全部为本单新行为用例，实现完成前整组红灯）。SC-12 于 2026-12-21 续跑按人工确认的方案 A（工厂默认启用）补写登记。
- **用例文件**：`scripts/tests/export/no-undeclared-env-vars.test.mjs`（每例一个具名回调，方法名见各 SC 块）。规则经插件入口 `atb-eslint-plugin` 取用——实现前 `plugin.rules['no-undeclared-env-vars']` 为 undefined，每例先以 `f_rule()` 断言登记再驱动真实 Linter，红灯来源是断言失败而非加载错误；实现后整组转绿。
- **执行命令**（仓库根执行）：
  - 红灯 / 回归：`node --test scripts/tests/export/no-undeclared-env-vars.test.mjs`
  - lint：`npx eslint scripts/tests/export/no-undeclared-env-vars.test.mjs --max-warnings 0`
- **当前红绿结果**（2026-12-21 续跑登记 SC-12 后）：lint 0 错误 0 警告；15 例全部红灯（`AssertionError: 规则尚未在插件登记：atb/no-undeclared-env-vars`，红灯来自断言失败而非加载错误）。
- **环境边界**：夹具项目经 `i_createFixture` 落 lite-fs 内存卷，每例独立路径并在 finally 中 `fs.t_unmock()`；声明清单是夹具 package.json 的 `atb.envVars` 字段；受检代码以字符串传入真实 Linter，规则读清单走内存卷，不执行受检代码。
- **用例影响（既有用例核查）**：本单不修改任何既有用例，核查结论为零破坏。核查范围与依据：
  1. 工厂接线断言（config.test.mjs、config-factory-tests.mjs、eslint.config.test.mjs）均按规则点查（`f_ruleBlock(config, '<id>')` 精确点查或 `some(...)` 存在性断言），没有规则总数或穷举清单断言，新增规则块不触碰既有断言；唯一例外断言 `f_ruleBlock(config, 'atb/no-business-imports-in-lib') === undefined` 仍成立（本规则不是该规则）。
  2. 零诊断夹具（`assert.deepEqual(messages, [], ...)`）所在的 config.test.mjs / config-typescript-tests.mjs 夹具代码均不含 `process.env` 读写，工厂默认接线也不会给它们带来新诊断。
  3. 全仓唯一真实读环境变量的受管源码是 `scripts/lib/test-case-lifecycle.mjs`（读 `ATB_DEBUG_CLEANUP`）；既有测试文件中的 `process.env` 全部是字符串夹具（test-boundaries、per-case-test-policies、test-rule-categories、config-typescript-tests），仅其中 config-typescript-tests 的 TS 夹具经真实工厂 lint，且该例断言为 `some(...globalStateLeak...)` 存在性断言——工厂默认接线带来的额外诊断不影响断言成立。
   4. 实现阶段（非分析）需同步的清单改动：本仓 package.json 增加 `"atb": { "envVars": ["ATB_DEBUG_CLEANUP"] }`（启用方式已确认为工厂默认，本仓 eslint.config.mjs 无需追加规则块）；`scripts/tests/config/package.test.mjs` 守护关键字段为 name/exports，新增 `atb` 字段不触发其断言，无需修改。

## 具体用例

### SPEC-01 使用形态与判定

（对应 README 规格 SPEC-01 全文：规则 `atb/no-undeclared-env-vars`（type: problem）检查全部受管代码——生产、工具与测试，JS 与 TS 两个文件家族同参同判。凡可静态确定变量名的读取与写入都算使用，逐处报告：点访问读取与写入（含 `+=` 等复合赋值与 `??=` 等逻辑赋值）、方括号字面量（读写同口径）、可解析常量键（与依赖规则解析动态导入说明符同一口径）、解构读取、`delete`。每处未声明使用报一条 error，消息包含变量名（messageId `undeclaredEnvVar`）。局部同名绑定遮蔽 `process` 时不检查。检查只读受检源码与所属包清单，不执行受检代码。）

##### SC-01 未声明点访问读取报告且消息含变量名

- 对应规格：SPEC-01（点访问读取）
- 输入：夹具清单只登记 `ATB_KNOB`，代码读取清单外的 `ATB_FEATURE_FLAG`
- 预期：恰好 1 条 error，messageId `undeclaredEnvVar`，消息文本含 `ATB_FEATURE_FLAG`
- 实际文件/方法：`scripts/tests/export/no-undeclared-env-vars.test.mjs` → `test_未声明点访问读取报告`

```code-ref-js
{
  "path": "scripts/tests/export/no-undeclared-env-vars.test.mjs",
  "method": "test_未声明点访问读取报告"
}
```

##### SC-02 方括号字面量读写同口径报告

- 对应规格：SPEC-01（方括号字面量，读写同口径）
- 输入：清单未登记 `ATB_TOKEN`，代码先按字面量读再按字面量写同一变量
- 预期：读、写各报 1 条共 2 条，消息都含 `ATB_TOKEN`
- 实际文件/方法：`scripts/tests/export/no-undeclared-env-vars.test.mjs` → `test_方括号字面量读写报告`

```code-ref-js
{
  "path": "scripts/tests/export/no-undeclared-env-vars.test.mjs",
  "method": "test_方括号字面量读写报告"
}
```

##### SC-03 写入与复合逻辑赋值报告

- 对应规格：SPEC-01（写入含 `=`、`+=`、`??=`）
- 输入：清单未登记三个变量，代码分别以 `=`、`+=`、`??=` 写入
- 预期：3 条诊断，消息分别点名 `ATB_FLAG`、`ATB_COUNT`、`ATB_MODE`
- 实际文件/方法：`scripts/tests/export/no-undeclared-env-vars.test.mjs` → `test_写入与复合逻辑赋值报告`

```code-ref-js
{
  "path": "scripts/tests/export/no-undeclared-env-vars.test.mjs",
  "method": "test_写入与复合逻辑赋值报告"
}
```

##### SC-04 可解析常量键按解析结果报告

- 对应规格：SPEC-01（可解析常量键）
- 输入：`const KEY = 'ATB_INDEX_KEY'` 后经 `process.env[KEY]` 读取，清单未登记
- 预期：报 1 条，消息含解析出的 `ATB_INDEX_KEY`
- 实际文件/方法：`scripts/tests/export/no-undeclared-env-vars.test.mjs` → `test_可解析常量键报告`

```code-ref-js
{
  "path": "scripts/tests/export/no-undeclared-env-vars.test.mjs",
  "method": "test_可解析常量键报告"
}
```

##### SC-05 解构读取按属性名报告

- 对应规格：SPEC-01（解构读取）
- 输入：`const { ATB_TIMEOUT } = process.env`，清单未登记
- 预期：报 1 条，消息含 `ATB_TIMEOUT`
- 实际文件/方法：`scripts/tests/export/no-undeclared-env-vars.test.mjs` → `test_解构读取报告`

```code-ref-js
{
  "path": "scripts/tests/export/no-undeclared-env-vars.test.mjs",
  "method": "test_解构读取报告"
}
```

##### SC-06 delete 删除具名变量报告

- 对应规格：SPEC-01（delete）
- 输入：`delete process.env.ATB_CACHE`，清单未登记
- 预期：报 1 条，消息含 `ATB_CACHE`
- 实际文件/方法：`scripts/tests/export/no-undeclared-env-vars.test.mjs` → `test_删除具名变量报告`

```code-ref-js
{
  "path": "scripts/tests/export/no-undeclared-env-vars.test.mjs",
  "method": "test_删除具名变量报告"
}
```

##### SC-07 遮蔽 process 的影子对象不报告

- 对应规格：SPEC-01（遮蔽判定——影子对象不是真实进程环境，也不是豁免通道）
- 输入：文件内 `const process = { env: {} }` 后对影子对象赋值
- 预期：0 条诊断
- 实际文件/方法：`scripts/tests/export/no-undeclared-env-vars.test.mjs` → `test_遮蔽_process_不报告`

```code-ref-js
{
  "path": "scripts/tests/export/no-undeclared-env-vars.test.mjs",
  "method": "test_遮蔽_process_不报告"
}
```

### SPEC-02 声明清单

（对应 README 规格 SPEC-02 全文：清单放在所属包 package.json 的自定义字段 `atb.envVars`，形如 `"atb": { "envVars": ["ATB_BODY_LIMIT_BYTES"] }`，为字符串数组，逐名精确匹配；变量名在清单内即放行。锚定方式与依赖规则一致：受检文件向上找最近的 package.json 即所属包根，monorepo 各包按自身清单自查。清单缺失或没有 `atb` 字段视为空清单；清单存在但形态非法（非数组或含非字符串项）时，规则在装配时明确报错（抛错并点名 `atb.envVars` 的形态要求），不静默当作空清单。）

##### SC-08 清单内变量的各形态使用放行

- 对应规格：SPEC-02（清单内放行）＋验收「已声明不报告」
- 输入：清单登记五个变量，代码以点读、点写、方括号、常量键、解构、delete 分别使用它们
- 预期：0 条诊断
- 实际文件/方法：`scripts/tests/export/no-undeclared-env-vars.test.mjs` → `test_清单内变量放行`

```code-ref-js
{
  "path": "scripts/tests/export/no-undeclared-env-vars.test.mjs",
  "method": "test_清单内变量放行"
}
```

##### SC-09 加入清单后同一处代码不再报告

- 对应规格：SPEC-02（登记生效）＋验收「加入清单后报告消失」
- 输入：同一读取代码分别跑未登记与已登记两份夹具清单
- 预期：未登记报 1 条；登记后同一代码 0 条
- 实际文件/方法：`scripts/tests/export/no-undeclared-env-vars.test.mjs` → `test_加入清单后不再报告`

```code-ref-js
{
  "path": "scripts/tests/export/no-undeclared-env-vars.test.mjs",
  "method": "test_加入清单后不再报告"
}
```

##### SC-10 清单缺失视为空清单照常判定

- 对应规格：SPEC-02（缺失 = 空清单）
- 输入：夹具清单不含 `atb` 字段，代码读取 `ATB_ANY`
- 预期：报 1 条，不因清单缺失而放行或崩溃
- 实际文件/方法：`scripts/tests/export/no-undeclared-env-vars.test.mjs` → `test_清单缺失视为空清单`

```code-ref-js
{
  "path": "scripts/tests/export/no-undeclared-env-vars.test.mjs",
  "method": "test_清单缺失视为空清单"
}
```

##### SC-11 清单形态非法明确报错

- 对应规格：SPEC-02（形态非法 fail-loud）
- 输入：`atb.envVars` 写成字符串 `"ATB_X"`，代码读取任意变量
- 预期：verify 抛错，错误消息点名 `atb.envVars` 的形态要求
- 实际文件/方法：`scripts/tests/export/no-undeclared-env-vars.test.mjs` → `test_清单形态非法明确报错`

```code-ref-js
{
  "path": "scripts/tests/export/no-undeclared-env-vars.test.mjs",
  "method": "test_清单形态非法明确报错"
}
```

### SPEC-03 插件登记与工厂接线

（对应 README 规格 SPEC-03 全文：规则在 `scripts/plugin.mjs` 登记并具名导出，公开导出形态与既有规则一致；现有规则的 ID、选项与公开导出不变。启用方式经人工确认采用配置工厂默认启用，JS 与 TS 家族各接线 `'atb/no-undeclared-env-vars': 'error'`，现有接入方升级后须先把既有环境变量登记进各自清单；本仓自身随工厂默认自动生效并在 package.json 登记 `ATB_DEBUG_CLEANUP`。）

##### SC-12 工厂对 JS 与 TS 家族默认接线 error

- 对应规格：SPEC-03（启用范围与严重级别，验收「配置工厂测试覆盖启用范围与严重级别」；启用方式经人工确认采用方案 A 工厂默认启用）
- 输入：`createConfig()` 缺省产出，不传任何布局选项
- 预期：JS 家族块（js/mjs/cjs）与 TS 家族块（ts/tsx）各接线一次 `'atb/no-undeclared-env-vars': 'error'`；实现前规则未登记，红灯来自登记断言失败
- 实际文件/方法：`scripts/tests/export/no-undeclared-env-vars.test.mjs` → `test_工厂默认接线_error`（SC-12 与本单行为用例同置统一用例文件，便于整组核对红绿；config.test.mjs 的既有接线断言均为点查，不受影响）

```code-ref-js
{
  "path": "scripts/tests/export/no-undeclared-env-vars.test.mjs",
  "method": "test_工厂默认接线_error"
}
```

### SPEC-04 文档同步

豁免专用用例：README 规则一览、配置键说明与静态边界的同步属文档核对，由人工评审按验收条件逐条核对（对照实现的规则名、`atb.envVars` 键说明与 SPEC-05 边界清单），本单不为其设自动化用例；仓库也没有「README 规则一览 ↔ 插件登记」一致性守护测试的既有机制，不在本单新增护栏体系。

### SPEC-05 静态边界（如实声明）

（对应 README 规格 SPEC-05 全文：动态键且不可解析、整对象操作（`Object.keys/entries/values`、展开、整体传参、`for-in`）、别名链（`globalThis.process` / `global.process`、先存局部变量再访问）、经 `node:process` 导入产生的本地 `process` 绑定，均不报告，README 静态边界如实写明。这些形态是静态分析的如实边界，不是放行许可。）

##### SC-13 不可解析动态键不报告

- 对应规格：SPEC-05（动态键不可解析）
- 输入：`process.env[参数名]`，键在静态阶段无法求值
- 预期：0 条诊断
- 实际文件/方法：`scripts/tests/export/no-undeclared-env-vars.test.mjs` → `test_不可解析动态键不报告`

```code-ref-js
{
  "path": "scripts/tests/export/no-undeclared-env-vars.test.mjs",
  "method": "test_不可解析动态键不报告"
}
```

##### SC-14 整对象操作不报告

- 对应规格：SPEC-05（整对象操作）
- 输入：`Object.keys(process.env)`、展开副本、把 `process.env` 整体作为实参传递
- 预期：0 条诊断
- 实际文件/方法：`scripts/tests/export/no-undeclared-env-vars.test.mjs` → `test_整对象操作不报告`

```code-ref-js
{
  "path": "scripts/tests/export/no-undeclared-env-vars.test.mjs",
  "method": "test_整对象操作不报告"
}
```

##### SC-15 别名链访问不报告

- 对应规格：SPEC-05（别名链）
- 输入：`globalThis.process.env.ATB_ALIAS` 读取；`const env = process.env` 后按别名读取
- 预期：0 条诊断
- 实际文件/方法：`scripts/tests/export/no-undeclared-env-vars.test.mjs` → `test_别名链访问不报告`

```code-ref-js
{
  "path": "scripts/tests/export/no-undeclared-env-vars.test.mjs",
  "method": "test_别名链访问不报告"
}
```
