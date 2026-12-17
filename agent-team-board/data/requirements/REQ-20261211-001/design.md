# 设计 — REQ-20261211-001 atb/no-blacklist-module-imports 检出受管代码里对全局定时器的直接调用

> 由 Agent 在 /dev 开发前补充，人可随时批注。

## 背景

`atb/no-blacklist-module-imports` 目前只查「模块加载」：import、export-from、动态 import、require 等加载路径上命中黑名单才报。源码只要不写 `import ... from 'node:timers'`，直接写裸名 `setTimeout(...)` 或 `globalThis.setTimeout(...)` 就不会被发现——测试侧的 lite-timer 虚拟时钟管不到这类真实等待（痛点实例：`agent-team-board` 的 `new Promise((r) => setTimeout(r, ms))` 使两条用例各真实等约 10/20 秒）。消费方 `agent-team-board` 已决定（2026-12-17，其 REQ-20261212-004 选甲）把 Node 一侧源码改为显式从 `litenvi-node/lite-timer.mjs` 导入并撤掉测试侧注入钩子，因此本单不需要「按文件豁免」配置。

## 方案

**结论：在既有规则里加一段「全局定时器直接调用」检查，规则新增 `browserDir` 选项；工厂把已有的 `browserDir` 参数透传给该规则。不新增规则、不新增 npm 依赖。**

### 检查口径（判定什么）

对全部受管 JS（含测试与工具代码）检查 CallExpression：

- 报错（messageId `globalTimer`）：
  - 裸名调用六种函数 `setTimeout` / `setInterval` / `setImmediate` / `clearTimeout` / `clearInterval` / `clearImmediate`，且该名字在本文件内没有任何绑定（局部变量、参数、import 都算绑定，有绑定即遮蔽、不报）；
  - 全局对象成员调用：`globalThis.<名>(...)`、`global.<名>(...)`，含方括号字面量取属性 `globalThis['setTimeout'](...)`（点访问与方括号同一口径，经 `i_testProperty` 取静态成员名）；`global` 与兄弟规则 `no-fixed-sleep-in-test` 的宿主成员口径一致（该规则已同时认 globalThis 与 global）。
- 放行：
  - 名字是本文件定义的局部函数、参数、局部变量（与全局同名不算）；
  - 名字来自任何 import 绑定——特别是 `litenvi-node/lite-timer.mjs` 的同名导入与本地别名导入（规格第 2 条「import 遮蔽」已天然覆盖第 3 条的 lite-timer 放行：按导入来源判断，别名导入的本地名同样有绑定）；
  - `window.<名>`、动态取属性 `globalThis[变量]` 等无法静态确认的写法：静态边界，不报（与规则现有「不猜测运行时形状」的边界一致）。
- 报错文案（一条 message 说清两件事：这是全局定时器直接调用；应改为从 lite-timer 导入）：

  ```
  直接调用了全局定时器 '{{name}}'：请从 litenvi-node/lite-timer.mjs 导入同名函数，测试才能控制时钟
  ```

### browserDir 豁免（检查哪里）

- 规则选项新增 `browserDir`（字符串，缺省 `''`，schema `additionalProperties: false` 保持 fail-loud）。
- 非 `''` 时按受检文件向上找最近 package.json 定项目根（`i_projectRootOf`，与 no-fixed-sleep-in-test 同法），`<root>/<browserDir>` 内的文件跳过本检查；`''` 时没有任何目录被豁免。
- 只豁免「定时器直接调用」这一段；既有「模块加载检查」范围不变，仍是全部受管 JS。
- 工厂把 `createConfig({ browserDir })` 的配置值透传给规则（JS 与 TS 两个家族块同参，经 `f_familyBlocks` 自动生效）；**缺省（browserDir 为空字符串）不带 `browserDir` 键**，规则选项对象保持既有的 `{ deniedModules }` 形态——与 `fixedSleepAllowedFiles` 的条件接线同款，既有调用方与既有断言零影响。

### 实现位置

- `scripts/rules/no-blacklist-module-imports.mjs`：新增定时器名集合与 `globalTimer` message，`create()` 里算好 browserDir 豁免开关，CallExpression 里加检查；绑定判断复用文件内既有 `f_binding`，成员名复用 `i_testProperty`，路径复用 `i_testPathInside`（scripts/lib/test-rule-context.mjs）与 `i_projectRootOf`（scripts/lib/attributions.mjs）。
- `scripts/config.mjs`：黑名单规则块选项改为 `{ deniedModules, browserDir }`。
- 测试：`scripts/tests/export/no-blacklist-module-imports.test.mjs` 新增 9 个具名用例（见 test-cases.md SC-01～SC-09）；既有护栏（含两条工厂接线断言）保持认领时原样全部通过，既有 f_CASES 模块加载用例全部保留。

**开源选型（REQ-20260909-015）**：本单不引入任何新库——全部能力（AST 遍历、作用域绑定、路径判断）用 ESLint 官方 API 与本仓库既有 lib 复用实现，无合适开源库可替代（规则本体即自研 ESLint 规则），不创建 licenses.md。

## 风险与边界

- **存量接入方会新增报错**：规则发版后，接入项目 Node 一侧未迁移的裸名调用会报 lint 错误。这是本单的目的（检出），迁移由配对单 `agent-team-board` REQ-20261212-004 承担，接入方需先迁移再升级插件。
- **本仓库自身不受影响**：已盘点本仓库 scripts/ 全部源码与测试，没有未遮蔽的裸名定时器调用（测试统一走 lite-timer），lint 保持 0 错误。
- **误报控制**：任何形式的本文件绑定（含解构、const 别名链的第一跳）都会遮蔽；规则不做跨函数值传播与运行时形状猜测，`f_binding` 沿作用域链查名即停，不追踪 `const wait = globalThis.setTimeout` 再调用 `wait()` 这类间接传播（该形态属静态边界，与既有模块加载检查的边界一致）。
- **TS 文件**：工厂同参透传，TS 家族块自动获得同一检查；本单用例以 JS 夹具验证（TS 解析面回归由 REQ-20261215-003 的既有用例守护）。

## 实施记录

**改动清单**（全部在本工作区，2026-12-17）：

- `scripts/rules/no-blacklist-module-imports.mjs`：新增全局定时器直接调用检查——`f_TIMERS` 六函数集合与 `f_HOST_GLOBALS`（globalThis/global）常量；schema 新增 `browserDir` 选项（缺省 `''`）；新增 `globalTimer` 诊断「直接调用了全局定时器 '{{name}}'：请从 litenvi-node/lite-timer.mjs 导入同名函数，测试才能控制时钟」；`create()` 里按受检文件向上找最近 package.json 定项目根（`i_projectRootOf`），`browserDir` 非空且文件在目录内时（`i_testPathInside`）跳过定时器检查；CallExpression 里裸名调用按 `f_binding` 作用域绑定判断遮蔽（有绑定即放行，覆盖 lite-timer 导入与本地别名）、成员调用只认未绑定的 globalThis/global 对象（静态成员名经 `i_testProperty`，方括号字面量同口径）。模块加载检查逻辑零改动。
- `scripts/config.mjs`：黑名单规则块选项改为条件透传——`browserDir` 配置时为 `{ deniedModules, browserDir }`，缺省保持 `{ deniedModules }`（JS 与 TS 家族块经 `f_familyBlocks` 同参生效）。
- `scripts/tests/export/no-blacklist-module-imports.test.mjs`：新增 `f_timerMessages` 私有夹具入口与 9 个具名用例（SC-01～SC-09，见 test-cases.md 引用块）；既有护栏全部保持认领时原样。
- `scripts/tests/export/config.test.mjs`：无改动（既有护栏「最佳模板默认包含清单检查」原样通过——条件透传保证缺省选项形态不变）。
- 文档中英文同步：`README.md` / `README_en.md`（规则一览表行、规则详情段、「原生环境能力统一入口」新增定时器检查说明段并删除「定时器全局对象不在本规则中全面封禁」表述、browserDir 配置键说明、接入示例注释）；`CHANGELOG.md` / `CHANGELOG_en.md`（未发布「新增」条目，含接入方先迁移再升级的提示）；`FEATURES.md` / `FEATURES_en.md`（规则行）；`API-export.md` / `API-export_en.md`（规则选项列）。
- 条目文档：`test-cases.md`（用例统计、规格逐项映射、8 个 SC 用例引用块、用例影响反查清单、未覆盖范围）；本 design.md。

**为什么这么做**：不新增规则、不新增依赖——定时器检出与既有模块检查同属「受管 JS 的原生能力约束」，放同一条规则下接入方零配置升级即得；遮蔽判定直接复用本文件既有的 `f_binding` 作用域绑定，lite-timer 放行不需要特判（任何 import 绑定都遮蔽裸名检查，天然满足规格第 3 条）；`global` 与 globalThis 同口径是为与兄弟规则 `no-fixed-sleep-in-test` 的宿主成员判定保持一致。

**过程插曲（上报拦截与修正）**：第一版实现让工厂「始终携带 `browserDir: ''` 键」，据此修订了两条既有工厂接线护栏断言并跑红跑绿；`atb report` 被用例保护确定性拦下（已确认用例不允许开发侧改动）。处理：两条护栏恢复认领时原样，工厂改为「配置了 browserDir 才透传该键」的条件接线（与 `fixedSleepAllowedFiles` 同款），透传覆盖改由新增用例 SC-09 承接——不删改已确认用例，兼容性也更好。已确认用例登记核对不受影响（9 个新用例全部登记）。

**验证结果**（命令与数字）：

- 红灯第一轮（规则实现前）：`node --test scripts/tests/export/no-blacklist-module-imports.test.mjs` → 7 失败 / 63 通过（SC-01/02/03/06/07/08 均为断言红灯，其中 SC-06 因 schema 尚不认 `browserDir` 选项而抛错）；`node --test scripts/tests/export/config.test.mjs` → 1 失败（当时的修订断言）。SC-04 / SC-05 为放行类用例，实现前天然通过（当时规则尚不检查任何调用）。
- 转绿第一轮（规则实现后）：规则测试 70/70 通过；config.test.mjs 51/51 通过；`npm run lint` 0 错误 0 警告；`npm test` 1349 通过 / 0 失败（基线 1341 + 新增 8）。
- 红灯第二轮（恢复护栏 + 新增 SC-09 后、条件透传实现前）：同规则测试文件 → 2 失败（恢复的护栏「工厂接线覆盖全部 JS 并传递边界登记」对上当时的「始终携带 browserDir 键」实现而红；SC-09 缺省键形态断言红）。
- 转绿最终轮（条件透传实现后）：规则测试 71/71 通过、0 失败（含恢复原样的护栏与 SC-09）；config.test.mjs 51/51 通过；`npm run lint` 0 错误 0 警告；`npm test` 1350 通过 / 0 失败（基线 1341 + 新增 9；含全部既有规则测试与 lint 前置）。
- 本仓库自身源码盘点：scripts/ 全部源码与测试无未遮蔽的裸名定时器调用，新检查不产生自伤报错。
