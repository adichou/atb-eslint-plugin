# 测试用例 — REQ-20261211-001 atb/no-blacklist-module-imports 检出受管代码里对全局定时器的直接调用

> TDD 流程：先在这里列出用例并跑红，再实现代码跑绿。

## 用例统计

- 总数：新增 9 个具名用例（SC-01～SC-09，全部为本单新行为的红灯登记用例，经 code-ref-js 引用块登记）；既有模块加载用例（f_CASES 表驱动与既有具名护栏）全部保留认领时原样、原样重跑，作为「模块加载检查不回归」护栏（护栏用例不登记引用块）。
- 规格维度对应（README「规格」第 1～7 条逐项映射）：
  - 规格 1（检查范围：全部受管 JS 除 browserDir；模块加载检查范围不变）：SC-01～SC-08 覆盖定时器检查范围；模块加载「范围不变」由既有 f_CASES 护栏全量重跑证明
  - 规格 2（检查的调用写法：裸名 + globalThis/方括号）：SC-01、SC-02、SC-03
  - 规格 3（放行：lite-timer 导入含别名、本文件局部实现）：SC-04、SC-05
  - 规格 4（报错信息说两件事）：SC-08
  - 规格 5（README 规则说明同步）：文档验收项，见「未覆盖范围」第一行
  - 规格 6（测试放 scripts/tests/export/，覆盖第 2、3 条每种写法）：由 SC-01～SC-05 的实际位置与覆盖面落实
  - 规格 7（browserDir 豁免、缺省不豁免；工厂配置值透传）：SC-06、SC-07、SC-09
- 文件与方法：全部位于 `scripts/tests/export/no-blacklist-module-imports.test.mjs`，方法名见各用例引用块。
- 用例影响（v2 反查口径：按被改动入口检索全部调用它的测试文件，受影响的全部修订，不受影响的写明核查依据。开发初期曾把工厂缺省选项形态改为「始终携带 browserDir 键」，据此修订过下述两条既有护栏；上报被用例保护拦下后，最终实现改为「配置了 browserDir 才透传该键」的条件接线（与 fixedSleepAllowedFiles 同款），两条护栏恢复认领时原样且继续成立，透传覆盖改由新增用例 SC-09 承接，不删改已确认用例）：

| 用例编号与名称 | 实际文件/方法 | 对应规格变化 | 受影响输入、预期或副作用 | 修订动作及原因 | 本轮执行命令 |
| --- | --- | --- | --- | --- | --- |
| 工厂接线覆盖全部 JS 并传递边界登记（既有护栏） | scripts/tests/export/no-blacklist-module-imports.test.mjs / testBlacklistModuleFactory | 规格第 7 条：工厂向规则传 browserDir | 工厂缺省选项形态保持 `{ deniedModules }` 不变，原断言继续成立 | 保留（恢复认领时原样；曾因「始终携带 browserDir 键」的中间方案修改过，最终方案下不受影响） | `node --test scripts/tests/export/no-blacklist-module-imports.test.mjs` |
| 最佳模板默认包含清单检查（既有护栏） | scripts/tests/export/config.test.mjs / test_valid_最佳模板默认包含清单检查 | 同上 | 同上 | 保留（同上） | `node --test scripts/tests/export/config.test.mjs` |
| f_CASES 表全部模块加载用例（既有护栏，约 60 例） | scripts/tests/export/no-blacklist-module-imports.test.mjs / testBlacklistModuleImports | 无行为变化（规格第 1 条：模块加载检查范围不变） | 输入与预期均不变 | 保留：全量重跑证明不回归 | 同上 |
| ts 黑名单模块命中（既有护栏） | scripts/tests/export/config-typescript-tests.mjs / test_invalid_真实_ESLint_ts_黑名单模块命中 | 无行为变化 | 只断言 deniedModule 消息，与定时器检查互不干扰 | 保留（核查依据：仅断言消息存在，不涉及选项对象形态） | `node --test scripts/tests/export/config-typescript-tests.mjs` |
| 插件注册面守护（既有护栏） | scripts/tests/config/package.test.mjs / test_插件入口由真实清单导出且关键规则在注册面 | 无行为变化 | 只断言规则注册存在，不看选项 | 保留（核查依据：同上） | `node --test scripts/tests/config/package.test.mjs` |

- 场景登记说明：本单为单入口简单条目，推导出的可测场景与 SC-01～SC-08 一一对应（裸名六函数、Promise 夹具、globalThis/global 成员含方括号、lite-timer 导入含别名、本文件遮蔽、browserDir 豁免与缺省不豁免、报错文案），不另设 SCEN 编号段。

## 具体用例

### SPEC-01 全局定时器直接调用的检出（README 规格第 1、2 条）

#### 正常流程

##### SC-01 六种裸名定时器调用各报一条 globalTimer

对应规格：第 1、2 条（裸名调用、无遮蔽）。输入：夹具源码依次裸名调用 setTimeout / setInterval / setImmediate / clearTimeout / clearInterval / clearImmediate。操作：真实 Linter 按单一规则检查 `scripts/main.mjs`。预期：恰好 6 条消息，messageId 均为 `globalTimer`，ruleId 均为 `atb/no-blacklist-module-imports`。

```code-ref-js
{
  "path": "scripts/tests/export/no-blacklist-module-imports.test.mjs",
  "method": "testGlobalTimerBareNamesReport"
}
```

##### SC-02 定时 Promise 夹具报出其中的 setTimeout

对应规格：第 1、2 条；验收标准第 6 条（`new Promise((r) => setTimeout(r, ms))` 夹具）。输入：夹具源码 `const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));`。预期：恰好 1 条 `globalTimer` 消息（执行器里的 setTimeout，非整条声明）。

```code-ref-js
{
  "path": "scripts/tests/export/no-blacklist-module-imports.test.mjs",
  "method": "testGlobalTimerPromiseFixtureReport"
}
```

##### SC-03 globalThis / global 成员与方括号写法同样报错

对应规格：第 2 条（全局对象成员调用、方括号等价写法）。输入：`globalThis.setTimeout(...)`、`globalThis['clearTimeout']()`、`global.setInterval(...)` 三种写法（global 与兄弟规则 no-fixed-sleep-in-test 的宿主成员口径一致）。预期：恰好 3 条 `globalTimer` 消息。

```code-ref-js
{
  "path": "scripts/tests/export/no-blacklist-module-imports.test.mjs",
  "method": "testGlobalTimerMemberCallsReport"
}
```

### SPEC-02 放行口径（README 规格第 3 条）

#### 正常流程

##### SC-04 从 lite-timer 显式导入（含本地别名）不报错

对应规格：第 3 条（按导入来源放行，别名不影响）。输入：从 `litenvi-node/lite-timer.mjs` 具名导入 `setTimeout` 并直接调用；同时以别名 `setInterval as every` 导入并调用别名。预期：0 条消息。同名导入的本地名与别名都有 import 绑定，按规格第 2 条「import 遮蔽」天然放行。

```code-ref-js
{
  "path": "scripts/tests/export/no-blacklist-module-imports.test.mjs",
  "method": "testGlobalTimerFacadeImportAllowed"
}
```

##### SC-05 本文件局部函数、参数与局部变量遮蔽不报错

对应规格：第 3 条（与调用处同名的自定义实现不算全局定时器）。输入：本文件声明同名函数 `setTimeout` 并调用；函数参数 `setTimeout` 遮蔽后调用；局部 const `clearInterval` 遮蔽后调用。预期：0 条消息。

```code-ref-js
{
  "path": "scripts/tests/export/no-blacklist-module-imports.test.mjs",
  "method": "testGlobalTimerLocalShadowAllowed"
}
```

### SPEC-03 报错信息（README 规格第 4 条）

##### SC-08 报错信息说清「全局定时器直接调用」与「改从 lite-timer 导入」两件事

对应规格：第 4 条。输入：夹具源码一处裸名 `setTimeout` 调用。预期：1 条消息，messageId `globalTimer`，message 文本同时包含「全局定时器」（点名函数名）与 `litenvi-node/lite-timer.mjs` 指引。

```code-ref-js
{
  "path": "scripts/tests/export/no-blacklist-module-imports.test.mjs",
  "method": "testGlobalTimerMessageExplainsFix"
}
```

### SPEC-04 browserDir 豁免（README 规格第 7 条）

##### SC-06 配置 browserDir 时目录内放行、目录外照报

对应规格：第 7 条（配置了 browserDir 时该目录不检查定时器调用；模块加载检查范围不变）。输入：同一份含裸名 `setTimeout` 与 `globalThis.clearTimeout()` 的源码，分别以 `scripts/web/page.mjs`（browserDir='scripts/web'）与 `scripts/main.mjs`（同一选项）检查。预期：目录内 0 条消息；目录外 2 条 `globalTimer`。

```code-ref-js
{
  "path": "scripts/tests/export/no-blacklist-module-imports.test.mjs",
  "method": "testGlobalTimerBrowserDirExempt"
}
```

##### SC-07 未配置 browserDir 时没有目录被豁免

对应规格：第 7 条（browserDir 缺省空字符串时不豁免任何目录）。输入：与 SC-06 相同源码，选项为空对象，文件路径同为 `scripts/web/page.mjs`。预期：2 条 `globalTimer` 消息（浏览器目录文件在缺省下照报）。

```code-ref-js
{
  "path": "scripts/tests/export/no-blacklist-module-imports.test.mjs",
  "method": "testGlobalTimerNoBrowserDirNoExempt"
}
```

##### SC-09 工厂把 browserDir 配置值透传给规则，缺省不传该键

对应规格：第 7 条（配置工厂传入了 browserDir 时该目录豁免；未配置时没有任何目录被豁免——工厂缺省选项对象保持只有 deniedModules 键，既有调用方选项形态不变）。输入：`createConfig({ browserDir: 'scripts/web' })` 与无参 `createConfig` 的黑名单规则块选项。预期：配置值出现在规则选项对象；缺省选项对象只有 `deniedModules` 键。

```code-ref-js
{
  "path": "scripts/tests/export/no-blacklist-module-imports.test.mjs",
  "method": "testBlacklistFactoryBrowserDirPassthrough"
}
```

### 未覆盖范围

- **规格 5（README 规则说明同步）**：文档验收项，随本单 README/CHANGELOG/FEATURES/API-export 中英文修订落实，由人工评审核对，不设可执行用例。
- **规格 6（测试位置）**：由全部 8 个用例实际位于 `scripts/tests/export/` 落实，不单列用例。
- **TS 文件上的定时器检查**：工厂 JS 与 TS 家族同参透传，判定逻辑与解析器无关；本单用例以 JS 夹具验证，TS 解析面回归由 REQ-20261215-003 既有用例守护。
- **`window.<名>`、`globalThis[动态变量]`、跨函数别名传播（如 `const wait = globalThis.setTimeout` 后调用 `wait()`）**：静态边界，规则不猜测（与既有模块加载检查「不推断运行时形状」的边界一致），不设用例。
