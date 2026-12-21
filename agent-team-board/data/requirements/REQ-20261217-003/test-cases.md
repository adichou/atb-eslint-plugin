# 测试用例 — REQ-20261217-003 界面按钮点击后必须有结果断言的测试规则（atb/no-unasserted-page-click-in-test）

> TDD 流程：先在这里列出用例并跑红，再实现代码跑绿。

## 用例统计

- 总数：新增 13 个具名用例（SC-01～SC-13），全部为本单新行为的红灯登记用例，经 code-ref-js 引用块登记，位于 `scripts/tests/export/no-unasserted-page-click-in-test.test.mjs`；实现合入前全部断言红灯（规则未在插件注册面、README 未收录规则），实现合入后转绿。
- 规格维度对应（README「规格」SPEC-01～SPEC-05 逐项映射）：
  - SPEC-01（检查范围与点击认定）：SC-01、SC-02、SC-03
  - SPEC-02（覆盖口径与报错）：SC-04、SC-05、SC-06、SC-07、SC-08
  - SPEC-03（helper 归因）：SC-09、SC-10
  - SPEC-04（与相邻规则的分工）：SC-11
  - SPEC-05（接入与文档）：SC-12、SC-13
- 文件与方法：全部用例位于 `scripts/tests/export/no-unasserted-page-click-in-test.test.mjs`，方法名见各用例引用块；用例经公开注册面（plugin.rules）取规则、以真实 Linter 检查内存夹具源码，不执行受检代码。
- 用例影响（v2 反查口径：本单为新规则，无既有用例直接调用本规则；按被改动入口——plugin.mjs 注册面、config.mjs 测试规则块、README 规则一览——反查调用方清单如下，全部不受影响，无需修订）：

| 用例编号与名称 | 实际文件/方法 | 对应规格变化 | 受影响输入、预期或副作用 | 修订动作及原因 | 本轮执行命令 |
| --- | --- | --- | --- | --- | --- |
| valid：配置工厂声明的所有规则均为 error（既有护栏） | scripts/tests/export/config.test.mjs / test_valid_配置工厂声明的所有规则均为_error | SPEC-05：测试规则块新增本规则 | 新接线以 error 级别落地，severity 扫描断言继续成立 | 保留（核查依据：新块为 error 裸接线，不引入非 error 级别） | `node --test scripts/tests/export/config.test.mjs` |
| valid：最佳模板默认包含清单检查（既有护栏） | scripts/tests/export/config.test.mjs / test_valid_最佳模板默认包含清单检查 | SPEC-05：同名规则块的覆盖语义护栏 | JS 与 TS 测试块同名规则 files 互不重叠，块间无覆盖语义 | 保留（核查依据：两家族测试块按既有同款 files 划分） | `node --test scripts/tests/export/config.test.mjs` |
| valid：exports 面加载与规则注册（既有护栏） | scripts/tests/config/package.test.mjs / test_valid_exports_面加载与规则注册 | SPEC-05：注册面新增一条规则 | 该护栏按关键规则存在性断言，新增规则不减损 | 保留（核查依据：presence 断言，无排他清单） | `node --test scripts/tests/config/package.test.mjs` |
| invalid：真实 ESLint ts_页面时钟与强制点击命中（既有护栏） | scripts/tests/export/config-typescript-tests.mjs / test_invalid_真实_ESLint_ts_页面时钟与强制点击命中 | SPEC-05：TS 测试块接线本规则 | 夹具 `page.click('#btn', { force: true })` 无后续断言，接线后新增一条 unassertedPageClick 诊断 | 保留（核查依据：断言为 `.some()` 存在性检查，不穷举消息清单，新增诊断不影响判定） | `node --test scripts/tests/export/config-typescript-tests.mjs` |
| no-fake-page-interactions 漏报补齐用例组 | scripts/tests/export/fake-page-interactions-gaps.test.mjs（f_CASES 表组） | SPEC-04：分工确认——夹具含无断言真实点击形态 | 自组配置只装配 no-fake-page-interactions 与 no-fixed-sleep，不含本规则，结果不变 | 保留（核查依据：单规则配置不受 plugin/config 改动影响） | `node --test scripts/tests/export/fake-page-interactions-gaps.test.mjs` |
| 测试质量回归用例组 | scripts/tests/export/test-quality-regression.test.mjs（f_CASES 表组） | SPEC-04：force 点击与普通对象 click 夹具 | i_qualitySettings 固定规则清单，不含本规则 | 保留（核查依据：装配数据 rule-groups.mjs 不穷举插件注册面） | `node --test scripts/tests/export/test-quality-regression.test.mjs` |
| lite-browser 页面创建入口用例组 | scripts/tests/export/lite-browser-entry.test.mjs（f_CASES 表组） | SPEC-01：夹具含 getByRole().click() 收尾无断言形态 | 仅装配 no-undeclared-entry-in-test 单规则 | 保留（核查依据：不含本规则，页面点击形态不参与判定） | `node --test scripts/tests/export/lite-browser-entry.test.mjs` |
| 公开方法覆盖守护（no-missing-exports-tests） | scripts/rules/no-missing-exports-tests.mjs（lint 规则，npm run lint 承载） | SPEC-05：plugin.mjs 新增具名规则导出 | 具名导出为规则对象（非函数），不进入公开方法识别面 | 保留（核查依据：与 REQ-20261217-001 合入后形态一致，lint 无新增报告） | `npx eslint scripts/plugin.mjs --max-warnings 0` |

- 场景登记说明：本单为单规则行为面条目，推导出的关键场景与 SC-01～SC-13 一一对应（页面句柄认定、范围外四类放行、八种点击动词、诊断定位与元素描述、点击前断言不算、点击后两种断言形态放行、前置性点击覆盖、多点击共享尾断言、helper 两形态归因、未调用 helper 放行、相邻规则分工、工厂与注册面接线、README 文档），不另设 SCEN 编号段。
- 执行命令：`node --test scripts/tests/export/no-unasserted-page-click-in-test.test.mjs`；lint 校验：`npx eslint scripts/tests/export/no-unasserted-page-click-in-test.test.mjs --max-warnings 0`（当前 0 错误 0 警告）。

## 具体用例

### SPEC-01 检查范围与点击认定

规格原文：SPEC-01 检查范围与点击认定：新增规则 atb/no-unasserted-page-click-in-test 检查测试文件中的页面用例；受检文件由配置工厂的测试规则块按 testDir 划分，规则自身不设选项。检查对象是经真实页面句柄发出的点击类页面操作，句柄认定与 atb/no-fake-page-interactions-in-test 同口径（playwright 构造链、lite-browser 页面入口、用例参数解构 { page }、夹具对象的 page 成员如 f.page、helper 页面形参）；点击类操作清单为 click、dblclick、tap、check、uncheck、setChecked、fill、selectOption 八种。before/beforeEach/after/afterEach 等钩子里的点击、page.evaluate 回调内的 DOM 合成点击（元素 .click() 与 dispatchEvent('click')，归 no-fake-page-interactions-in-test 管）、非页面句柄上的同名方法（普通对象的 .click()）以及 hover 等清单外的页面操作不检查。

#### 正常流程（受检）

##### SC-01 页面句柄的点击属于检查范围

对应规格：SPEC-01（页面句柄认定基线）。输入：夹具 page 定位器 #save 的 click，之后同用例无任何断言。预期：恰好 1 条消息，ruleId 为 atb/no-unasserted-page-click-in-test，messageId 为 unassertedPageClick。

```code-ref-js
{
  "path": "scripts/tests/export/no-unasserted-page-click-in-test.test.mjs",
  "method": "testPageHandleClickChecked"
}
```

##### SC-03 八种点击类操作逐个受检

对应规格：SPEC-01（点击动词清单）。输入：同一用例内 click、dblclick、tap、check、uncheck、setChecked、fill、selectOption 八种操作依次执行，之后无任何断言。预期：恰好 8 条 unassertedPageClick——清单上每种操作各报一条。

```code-ref-js
{
  "path": "scripts/tests/export/no-unasserted-page-click-in-test.test.mjs",
  "method": "testClickVerbListChecked"
}
```

#### 异常流程（范围外放行）

##### SC-02 范围外点击操作不检查

对应规格：SPEC-01（钩子、evaluate 合成点击、非页面句柄、hover 不检查）。输入：after 钩子里夹具 page 的 click、evaluate 回调内元素 .click()、普通对象 .click()、page.hover，均无后续断言。预期：恰好 0 条消息——四类形态都不受检。

```code-ref-js
{
  "path": "scripts/tests/export/no-unasserted-page-click-in-test.test.mjs",
  "method": "testOutOfScopeClicksAllowed"
}
```

### SPEC-02 覆盖口径与报错

规格原文：SPEC-02 覆盖口径与报错：用例内一次点击算已被结果断言覆盖，当且仅当同一用例回调内、该点击执行位置之后存在至少一条实际断言（node:assert 系方法或 @playwright/test 的 expect 链，识别口径与 no-invalid-test-assertions 一致）；点击之前执行的断言不算。只有其后再无任何断言的点击报 unassertedPageClick——中间点击由其后的断言一并覆盖，断言无需与点击相邻。诊断定位在点击调用处，消息含点击调用的元素描述（点击表达式的源码文本）与「点击后缺少结果断言」。

#### 正常流程（检出）

##### SC-04 报错定位在点击处且消息含元素描述

对应规格：SPEC-02（诊断定位与消息内容）。输入：夹具 page 定位器 #save 的 click 收尾（样例第 6 行）。预期：恰好 1 条 unassertedPageClick，行号落在点击调用行，消息含「点击后缺少结果断言」与元素描述 #save。

```code-ref-js
{
  "path": "scripts/tests/export/no-unasserted-page-click-in-test.test.mjs",
  "method": "testDiagnosticPointsAtClick"
}
```

##### SC-05 断言全部在点击之前时点击报错

对应规格：SPEC-02（点击之前的断言不算覆盖）。输入：用例先断言打开结果，再点击 #save 收尾，其后无断言。预期：恰好 1 条 unassertedPageClick 且消息含 #save。

```code-ref-js
{
  "path": "scripts/tests/export/no-unasserted-page-click-in-test.test.mjs",
  "method": "testAssertionsBeforeClickReported"
}
```

##### SC-07 前置性点击被覆盖只报最后一次点击

对应规格：SPEC-02（宽松覆盖口径，边界定案 1）。输入：点设置页签后断言切换结果，再点 #save 收尾无断言。预期：恰好 1 条 unassertedPageClick 且消息含 #save——页签点击被覆盖，只报收尾点击。

```code-ref-js
{
  "path": "scripts/tests/export/no-unasserted-page-click-in-test.test.mjs",
  "method": "testLeadingClickCoveredLastClickReported"
}
```

#### 正常流程（放行）

##### SC-06 点击后有结果断言的用例放行

对应规格：SPEC-02（assert 与 expect 两种断言口径）。输入：assert.equal 形态与 expect 链形态各一例，断言均位于点击之后。预期：恰好 0 条消息。

```code-ref-js
{
  "path": "scripts/tests/export/no-unasserted-page-click-in-test.test.mjs",
  "method": "testAssertionsAfterClickAllowed"
}
```

##### SC-08 多次点击由其后一次断言一并覆盖

对应规格：SPEC-02（中间点击由后续断言一并覆盖；对应 agent-team-board 保存按钮场景形态）。输入：点页签、填目录、点保存，最后一条断言核对落盘结果。预期：恰好 0 条消息——三次点击其后都有断言，无需逐点击断言。

```code-ref-js
{
  "path": "scripts/tests/export/no-unasserted-page-click-in-test.test.mjs",
  "method": "testMultipleClicksCoveredByTrailingAssertion"
}
```

### SPEC-03 helper 归因

规格原文：SPEC-03 helper 归因：写在模块级或用例外层 helper 函数体内的页面点击，沿本文件内的实际调用点归属调用它的用例，以调用点位置为覆盖基准；helper 被多个用例调用时逐个归属，各用例分别按「调用点之后是否有断言」判定；未被任何用例调用的 helper 里的点击不检查。跨文件 helper 的点击不追踪，属静态边界。

#### 正常流程（受检）

##### SC-09 helper 内点击按调用点归属用例

对应规格：SPEC-03（成员形态与页面形参形态两 helper；共用 helper 逐用例判定）。输入：f_clickSave(f) 被两个用例共用（一个调用后无断言、一个调用后有断言），f_click(page) 被一个无断言用例调用。预期：恰好 2 条 unassertedPageClick——归属无断言的两个用例各一条，有断言的用例放行。

```code-ref-js
{
  "path": "scripts/tests/export/no-unasserted-page-click-in-test.test.mjs",
  "method": "testHelperClicksAttributedToCallers"
}
```

#### 异常流程（放行）

##### SC-10 未被调用的 helper 内点击不报

对应规格：SPEC-03（无调用点不归属任何用例）。输入：模块级 helper 含页面点击但无调用点；唯一用例点击后自带 expect 断言。预期：恰好 0 条消息。

```code-ref-js
{
  "path": "scripts/tests/export/no-unasserted-page-click-in-test.test.mjs",
  "method": "testUncalledHelperIgnored"
}
```

### SPEC-04 与相邻规则的分工

规格原文：SPEC-04 与相邻规则的分工：本规则不判断点击的真假——合成 click、dispatchEvent('click')、force 强制操作归 atb/no-fake-page-interactions-in-test；不判断断言本身的质量——断言缺失、非空诊断与恒真检查归 atb/no-invalid-test-assertions。本规则只核对「点击之后有没有断言」这一事实：点击后即使是恒真断言本规则也放行，质量由相邻规则把关；只点击不断言的用例会同时命中两条规则，属预期分工而非重复报错。

#### 异常流程（分工边界）

##### SC-11 断言质量与点击真假不属本规则

对应规格：SPEC-04（本规则只认「点击后有断言」这一事实）。输入：force 强制点击后跟一条非常量 assert.ok。预期：恰好 0 条消息——force 归 no-fake-page-interactions-in-test，断言质量归 no-invalid-test-assertions。

```code-ref-js
{
  "path": "scripts/tests/export/no-unasserted-page-click-in-test.test.mjs",
  "method": "testAssertionQualityAndForceNotOurScope"
}
```

### SPEC-05 接入与文档

规格原文：SPEC-05 接入与文档：规则注册到插件注册面（plugin.rules 可按 atb/no-unasserted-page-click-in-test 取用）；createConfig 在 JS 与 TS 两个测试规则块以 error 同名接线（无规则选项）；README 规则一览收录本规则及检查目的；FEATURES、CHANGELOG 随发布流程同步。

#### 正常流程

##### SC-12 插件注册面与配置工厂接线

对应规格：SPEC-05（注册面与工厂接线）。输入：plugin.rules 注册面查找与无参 createConfig 产出。预期：规则在注册面可用；JS 测试块覆盖 scripts/tests 下 .mjs、TS 测试块覆盖 .ts，两块均为本规则的 error 裸接线。

```code-ref-js
{
  "path": "scripts/tests/export/no-unasserted-page-click-in-test.test.mjs",
  "method": "testPluginAndFactoryWiring"
}
```

##### SC-13 README 收录规则说明

对应规格：SPEC-05（README 文档）。输入：仓库根真实 README.md（lite-fs mock 排除仓库根，读取透传真实文件），工厂入口真实可用。预期：README 收录规则名 no-unasserted-page-click-in-test，并说明「点击后必须有结果断言」的检查目的。

```code-ref-js
{
  "path": "scripts/tests/export/no-unasserted-page-click-in-test.test.mjs",
  "method": "testReadmeDocumentsRule"
}
```

### 未覆盖范围

- **agent-team-board「测试运行器」保存按钮的页面操作用例**（验收条件 5）：落在 agent-team-board 项目，由该项目的 BUG-20261217-018 承接（修复保存按钮后补「打开任务设置 → 填测试目录 → 点保存 → 刷新后读回」的页面用例），本单交付规则，不交付该用例。
- **press、type/pressSequentially、setInputFiles 等键盘与文件类页面操作**：本轮不纳入点击清单（边界定案 2）；出现真实漏报案例再扩清单。
- **跨文件 helper 的点击**：静态不追踪（SPEC-03 静态边界）；点击藏进另一文件 helper 可绕过本规则，属静态边界如实声明，出现真实案例再立项。
- **点击后调用含断言的 helper**（断言不在点击之后的源码位置）：按位置口径仍会报错；断言的调用点归因暂无真实误报案例，出现后再立项。
- **条件分支内点击的路径分析**：按源码位置口径判定（点击其后有断言即覆盖），不做执行路径静态分析。
- **FEATURES、CHANGELOG 文档同步**：文档合入项随人工评审核对，不设可执行用例（README 部分已由 SC-13 红灯用例承接）。
