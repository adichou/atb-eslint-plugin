# 测试用例 — REQ-20261216-002 默认模块黑名单加入 playwright，并移除 no-unmanaged-js 规则 zcode-new-req

> TDD 流程：先在这里列出用例并跑红，再实现代码跑绿。

## 用例统计

- 总数：新增/修订 9 个具名红灯登记用例（SC-01～SC-09，全部经 code-ref-js 引用块登记，均为本单新行为的断言红灯——实现未完成时失败，实现完成后转绿）；既有护栏用例全部保留认领时原样、原样重跑，不登记引用块。
- 规格维度对应（README「规格」第 1～8 条逐项映射）：
  - 规格 1（playwright 进入固定环境组，任何配置关不掉）：SC-01、SC-02、SC-03
  - 规格 2（子路径连带）：SC-02（`playwright/chromium` 与裸名同一用例）
  - 规格 3（加载通道覆盖）：SC-04（require 与 getBuiltinModule 通道）；静态导入通道由 SC-01～SC-03 覆盖；再导出/动态 import 通道与原生模块共用同一 `check()` 入口，由既有表驱动护栏证明机制有效（见「豁免」说明）
  - 规格 4（唯一例外 litenvi 浏览器门面）：SC-05、SC-06（例外边界两侧照报）；放行侧由既有表驱动护栏「litenvi 浏览器门面可加载 Playwright」证明（绿灯，不登记）
  - 规格 5（工厂缺省值回归五模块）：SC-07、SC-08、SC-09
  - 规格 6（既有行为不变）：豁免专用用例——无本单新行为，由既有护栏全量重跑证明：黑名单表驱动约 66 例（模块加载、加载器通道、litenvi 例外边界）、REQ-20261211-001 的 8 个定时器具名用例、「统一规则拒绝已移除参数」、「越界软链接不能借用内置权限」，修订后实跑全部保持通过
  - 规格 7（no-unmanaged-js 移除，已完成）：豁免专用用例——改动已随提交 d334e6b（2026-12-16）合入 dev：`scripts/rules/no-unmanaged-js.mjs` 文件不存在、`plugin.mjs` 无 `unmanagedJs` 导出、注册面守护 `scripts/tests/config/package.test.mjs` 实跑通过；本轮无新行为可测，仅核对现状
  - 规格 8（文档中英文同步）：豁免专用用例——纯文档验收项，不作可执行用例，人工按 README 验收标准核对
- 文件与方法：SC-01～SC-08 位于 `scripts/tests/export/no-blacklist-module-imports.test.mjs`，SC-09 位于 `scripts/tests/export/config.test.mjs`，方法名见各引用块。
- 执行命令：`node --test scripts/tests/export/no-blacklist-module-imports.test.mjs`；`node --test scripts/tests/export/config.test.mjs`；`npm run lint`（0 错误 0 警告）。
- 当前红绿结果（分析阶段实跑，2026-12-21）：`no-blacklist-module-imports.test.mjs` 75 例中 8 红（SC-01～SC-08 对应方法，红灯原因均为「断言目标行为尚未实现」，可作为开发输入）；`config.test.mjs` 51 例中 1 红（SC-09）；其余全部通过（护栏保持绿）。lint 0 错误 0 警告。
- 场景登记说明：本单为单入口简单条目（一条规则 + 工厂缺省值），推导出的可测场景与 SC-01～SC-09 一一对应（缺省拦、空清单关不掉、自定义清单关不掉、加载器通道、例外两侧边界、工厂缺省值三处断言），不另设 SCEN 编号段。
- 用例影响（v2 反查口径：按被改动入口检索全部调用它的测试文件——`grep` 命中 `no-blacklist-module-imports` / `deniedModules` 的测试文件共 4 个：`no-blacklist-module-imports.test.mjs`、`config.test.mjs`、`config-typescript-tests.mjs`、`scripts/config/package.test.mjs`，逐个核对如下；受影响的全部修订，不受影响的写明核查依据）：

| 用例编号与名称 | 实际文件/方法 | 对应规格变化 | 受影响输入、预期或副作用 | 修订动作及原因 | 本轮执行命令 |
| --- | --- | --- | --- | --- | --- |
| 表驱动用例「litenvi 浏览器门面可加载 Playwright」 | scripts/tests/export/no-blacklist-module-imports.test.mjs / testBlacklistModuleImports | 规格第 1、4 条 | 选项 `{ deniedModules: ['playwright'] }` 表达「拦截靠调用方清单」，与新规格矛盾 | 修订：选项改 `{}`，保留在表内作放行侧护栏（固定组命中后经 f_LITENVI 例外放行，绿灯不登记） | `node --test scripts/tests/export/no-blacklist-module-imports.test.mjs` |
| 表驱动用例「litenvi 其他文件不能加载 Playwright」 | 同上 | 规格第 1、4 条 | 同上（旧选项下拦截依赖清单） | 修订：移出表驱动，改写为独立具名用例 testPlaywrightDeniedInOtherLitenviFiles（SC-05），选项改缺省，以便逐例登记红灯 | 同上 |
| 表驱动用例「普通项目同名浏览器文件不能加载 Playwright」 | 同上 | 规格第 1、4 条 | 同上 | 修订：同上，改写为 testPlaywrightDeniedForSameNameFileInOrdinaryProject（SC-06） | 同上 |
| 工厂接线覆盖全部 JS 并传递边界登记 | scripts/tests/export/no-blacklist-module-imports.test.mjs / testBlacklistModuleFactory | 规格第 5 条 | 缺省 `deniedModules` 断言含 `playwright`（六项） | 修订：断言改五项原生模块（SC-07），注明 playwright 由规则固定组承担 | 同上 |
| 工厂把 browserDir 配置值透传给统一规则 | scripts/tests/export/no-blacklist-module-imports.test.mjs / testBlacklistFactoryBrowserDirPassthrough | 规格第 5 条 | 同上（透传形态断言含 `playwright`） | 修订：断言改五项原生模块 + browserDir（SC-08）；「缺省不传 browserDir 键」的选项形态断言不变 | 同上 |
| 最佳模板默认包含清单检查 | scripts/tests/export/config.test.mjs / test_valid_最佳模板默认包含清单检查 | 规格第 5 条 | 同上 | 修订：断言改五项原生模块（SC-09） | `node --test scripts/tests/export/config.test.mjs` |
| 黑名单表驱动其余约 66 例（模块加载、加载器通道、litenvi 例外边界） | scripts/tests/export/no-blacklist-module-imports.test.mjs / testBlacklistModuleImports | 规格第 6 条（既有行为不变） | 断言对象为原生环境组与加载器机制，固定组追加 playwright 不改变其输入输出 | 保留原样（核查依据：修订后实跑全绿） | 同上 |
| 全局定时器 8 个具名用例（REQ-20261211-001） | scripts/tests/export/no-blacklist-module-imports.test.mjs / testGlobalTimer* | 规格第 6 条 | 定时器检查与模块黑名单内容互不影响 | 保留原样（核查依据：实跑全绿） | 同上 |
| 统一规则拒绝已移除参数、越界软链接不能借用内置权限 | scripts/tests/export/no-blacklist-module-imports.test.mjs / testRemovedBlacklistOptions、testBuiltinSymlinkBoundary | 规格第 6 条 | schema 与软链接边界不涉及 playwright | 保留原样（核查依据：实跑通过） | 同上 |
| ts 黑名单模块命中 | scripts/tests/export/config-typescript-tests.mjs / test_invalid_真实_ESLint_ts_黑名单模块命中 | 规格第 6 条 | 断言 `node:fs` 在 .ts 照报（原生组不变） | 保留原样（核查依据：TS 家族块与 JS 同名同参，固定组随规则内部生效，无独立分支） | `node --test scripts/tests/export/config-typescript-tests.mjs` |
| 项目不能配置原生模块例外或冒用对照文件名 | scripts/tests/export/config.test.mjs / test_valid_项目不能配置原生模块例外或冒用对照文件名 | 规格第 6 条 | 断言 `node:child_process` 经工厂缺省配置照报（缺省值五模块仍含它） | 保留原样（核查依据：实跑通过） | `node --test scripts/tests/export/config.test.mjs` |
| 插件注册面守护 | scripts/tests/config/package.test.mjs / 插件入口由真实清单导出且关键规则在注册面 | 规格第 6、7 条 | 只断言规则注册存在；`unmanagedJs` 已随 d334e6b 移除 | 保留原样（核查依据：实跑通过） | `node --test scripts/tests/config/package.test.mjs` |

## 具体用例

### SPEC-01 playwright 进入规则固定环境组，任何配置关不掉（README 规格第 1 条）

#### 正常流程

##### SC-01 缺省选项拦截 playwright

对应规格：第 1 条。输入：普通项目生产文件（`scripts/main.mjs`）静态导入 `playwright`，规则不传任何选项。操作：内存卷夹具 + 真实 Linter 按单一规则检查。预期：恰好 1 条诊断——ruleId `atb/no-blacklist-module-imports`、severity `2`（error）、messageId `deniedModule`。

```code-ref-js
{
  "path": "scripts/tests/export/no-blacklist-module-imports.test.mjs",
  "method": "testPlaywrightDeniedByDefault"
}
```

#### 异常流程（配置尝试关闭固定组）

##### SC-02 空黑名单关不掉 playwright，子路径连带拦截

对应规格：第 1、2 条。输入：`deniedModules: []`，同一文件静态导入 `playwright` 与子路径 `playwright/chromium`。预期：恰好 2 条 `deniedModule`——固定环境组不受 deniedModules 清空影响，子路径按前缀连带命中。

```code-ref-js
{
  "path": "scripts/tests/export/no-blacklist-module-imports.test.mjs",
  "method": "testPlaywrightNotDisablableByEmptyDeniedModules"
}
```

##### SC-03 自定义黑名单不含 playwright 也关不掉

对应规格：第 1 条。输入：`deniedModules: ['blocked']`（只追加自己的包名），静态导入 `playwright`。预期：恰好 1 条 `deniedModule`——固定环境组独立于调用方清单存在，追加清单既不清空也顶不掉固定组。

```code-ref-js
{
  "path": "scripts/tests/export/no-blacklist-module-imports.test.mjs",
  "method": "testPlaywrightNotDisablableByCustomDeniedModules"
}
```

### SPEC-02 加载通道覆盖（README 规格第 3 条）

#### 正常流程

##### SC-04 require 与 getBuiltinModule 加载 playwright 照拦

对应规格：第 3 条。输入：`deniedModules: []`，`require('playwright')` 与 `process.getBuiltinModule('playwright')` 各一处。预期：恰好 2 条 `deniedModule`——固定组对所有加载器通道生效，目标静态明确时不降级为 `unknownBuiltin`。静态导入通道由 SC-01～SC-03 覆盖。

```code-ref-js
{
  "path": "scripts/tests/export/no-blacklist-module-imports.test.mjs",
  "method": "testPlaywrightDeniedViaRequireAndBuiltinLoader"
}
```

### SPEC-03 唯一例外：litenvi 内置浏览器门面（README 规格第 4 条）

#### 异常流程（例外边界两侧照报）

##### SC-05 litenvi 其他内置文件不能加载 playwright

对应规格：第 4 条。输入：litenvi 身份（真实包名 + exports 形态匹配）的 `scripts/lite-fs.mjs` 导入 `playwright`，规则不传任何选项。预期：恰好 1 条 `deniedModule`——例外只登记给 `scripts/lite-browser.mjs`。放行侧（`scripts/lite-browser.mjs` 导入 `playwright` 不报错）由既有表驱动护栏证明，不登记。

```code-ref-js
{
  "path": "scripts/tests/export/no-blacklist-module-imports.test.mjs",
  "method": "testPlaywrightDeniedInOtherLitenviFiles"
}
```

##### SC-06 普通项目同名浏览器文件不能加载 playwright

对应规格：第 4 条。输入：普通项目（非 litenvi-node 包）的同名 `scripts/lite-browser.mjs` 导入 `playwright`，规则不传任何选项。预期：恰好 1 条 `deniedModule`——例外按真实包身份认定，同名文件不能借用。

```code-ref-js
{
  "path": "scripts/tests/export/no-blacklist-module-imports.test.mjs",
  "method": "testPlaywrightDeniedForSameNameFileInOrdinaryProject"
}
```

### SPEC-04 工厂缺省值回归五个原生模块（README 规格第 5 条）

#### 正常流程

##### SC-07 工厂缺省黑名单恰为五个原生模块

对应规格：第 5 条。输入：无参 `createConfig()`，定位黑名单规则块。预期：选项 `deniedModules` 深度相等 `['node:fs', 'node:http', 'node:https', 'node:child_process', 'node:process']`，不含 `playwright`；同时核对规则块覆盖 JS 三扩展名、旧规则名不在缺省配置重复接线。

```code-ref-js
{
  "path": "scripts/tests/export/no-blacklist-module-imports.test.mjs",
  "method": "testBlacklistModuleFactory"
}
```

##### SC-08 配置 browserDir 透传时缺省值同样回归五模块

对应规格：第 5 条。输入：`createConfig({ browserDir: 'scripts/web' })`。预期：黑名单块选项为五模块缺省值 + `browserDir: 'scripts/web'`；无参工厂选项仅含 `deniedModules` 键（既有选项形态不变）。

```code-ref-js
{
  "path": "scripts/tests/export/no-blacklist-module-imports.test.mjs",
  "method": "testBlacklistFactoryBrowserDirPassthrough"
}
```

##### SC-09 config 守护断言缺省值回归五模块

对应规格：第 5 条。输入：无参 `createConfig()`，按 config 守护口径定位 JS 家族黑名单块。预期：规则设置深度相等 `['error', { deniedModules: [五个原生模块] }]`。

```code-ref-js
{
  "path": "scripts/tests/export/config.test.mjs",
  "method": "test_valid_最佳模板默认包含清单检查"
}
```

### SPEC-05 既有行为不变（README 规格第 6 条）

豁免专用用例：本规格没有新行为，由既有护栏全量重跑证明——黑名单表驱动约 66 例（原生模块、加载器通道、litenvi 例外边界）、REQ-20261211-001 的 8 个定时器具名用例、「统一规则拒绝已移除参数」「越界软链接不能借用内置权限」、TS 家族 `ts 黑名单模块命中`、config 守护其余断言，修订后实跑全部保持通过（见用例统计的当前红绿结果）。

### SPEC-06 no-unmanaged-js 移除（README 规格第 7 条）

豁免专用用例：该改动已随提交 d334e6b（2026-12-16）合入 dev——规则文件已不存在、`plugin.mjs` 无 `unmanagedJs` 具名导出、CHANGELOG 1.3.0「移除」已记录，注册面守护实跑通过；本轮无新行为可测，仅核对现状。

### SPEC-07 文档中英文同步（README 规格第 8 条）

豁免专用用例：README、API-export、FEATURES、CHANGELOG 的中英文同步是纯文档验收项，不作可执行用例，由人工按 README 验收标准逐份核对（重点：`deniedModules` 说明写明 `playwright` 属不可关闭固定组、升级迁移指引、「未发布」记入行为变化）。
