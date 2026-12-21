# REQ-20261217-003 界面按钮点击后必须有结果断言的测试规则（atb/no-unasserted-page-click-in-test）

<!-- atb:root-docs README.md -->

- 状态：submitted（待人工接受）
- 创建：2026-12-17T02:24:18.012Z

## 描述

新增一条测试规则：UI 用例点击了界面按钮之后，同一用例内必须有针对点击结果的断言，否则报错。

规则名：atb/no-unasserted-page-click-in-test（2026-12-21 分析定案，沿测试规则「-in-test」命名家族；原登记建议名即此名）。

## 背景

agent-team-board 项目的任务设置「测试运行器」面板，保存按钮从 12-03 起一直点不了（报 `saveTaskSettingsFlow is not a function`，见该项目的 BUG-20261217-018）。但当时登记的用例 `SC-TR-03 项目声明的测试运行器设置保存后原样读回` 一直是绿的。原因是这条用例直接向后端发 HTTP 请求保存再读回，没有经过页面上的保存按钮。整个仓库里也没有任何用例点过这个按钮，所以按钮坏了两周没人发现。

## 痛点

现有规则各管一段，中间有一处没人管：

| 现有规则 | 管什么 | 不管什么 |
| --- | --- | --- |
| `atb/no-fake-page-interactions-in-test` | 点击不能是假点击（合成 click、force、直接发写请求） | 真点击之后有没有检查结果 |
| `atb/no-invalid-test-assertions` | 用例里得有断言，断言不能恒真 | 断言的是不是点击带来的结果 |

于是下面两种用例都能全绿通过：

- 点了按钮就结束，后面没有任何断言。
- 用例里有断言，但断言的是点击之前就已经成立的事实（比如点击前读到的旧值），点击本身没有被核对。

## 规格

- SPEC-01 检查范围与点击认定：新增规则 atb/no-unasserted-page-click-in-test 检查测试文件中的页面用例；受检文件由配置工厂的测试规则块按 testDir 划分，规则自身不设选项。检查对象是经真实页面句柄发出的点击类页面操作，句柄认定与 atb/no-fake-page-interactions-in-test 同口径（playwright 构造链、lite-browser 页面入口、用例参数解构 { page }、夹具对象的 page 成员如 f.page、helper 页面形参）；点击类操作清单为 click、dblclick、tap、check、uncheck、setChecked、fill、selectOption 八种。before/beforeEach/after/afterEach 等钩子里的点击、page.evaluate 回调内的 DOM 合成点击（元素 .click() 与 dispatchEvent('click')，归 no-fake-page-interactions-in-test 管）、非页面句柄上的同名方法（普通对象的 .click()）以及 hover 等清单外的页面操作不检查。
- SPEC-02 覆盖口径与报错：用例内一次点击算已被结果断言覆盖，当且仅当同一用例回调内、该点击执行位置之后存在至少一条实际断言（node:assert 系方法或 @playwright/test 的 expect 链，识别口径与 no-invalid-test-assertions 一致）；点击之前执行的断言不算。只有其后再无任何断言的点击报 unassertedPageClick——中间点击由其后的断言一并覆盖，断言无需与点击相邻。诊断定位在点击调用处，消息含点击调用的元素描述（点击表达式的源码文本）与「点击后缺少结果断言」。
- SPEC-03 helper 归因：写在模块级或用例外层 helper 函数体内的页面点击，沿本文件内的实际调用点归属调用它的用例，以调用点位置为覆盖基准；helper 被多个用例调用时逐个归属，各用例分别按「调用点之后是否有断言」判定；未被任何用例调用的 helper 里的点击不检查。跨文件 helper 的点击不追踪，属静态边界。
- SPEC-04 与相邻规则的分工：本规则不判断点击的真假——合成 click、dispatchEvent('click')、force 强制操作归 atb/no-fake-page-interactions-in-test；不判断断言本身的质量——断言缺失、非空诊断与恒真检查归 atb/no-invalid-test-assertions。本规则只核对「点击之后有没有断言」这一事实：点击后即使是恒真断言本规则也放行，质量由相邻规则把关；只点击不断言的用例会同时命中两条规则，属预期分工而非重复报错。
- SPEC-05 接入与文档：规则注册到插件注册面（plugin.rules 可按 atb/no-unasserted-page-click-in-test 取用）；createConfig 在 JS 与 TS 两个测试规则块以 error 同名接线（无规则选项）；README 规则一览收录本规则及检查目的；FEATURES、CHANGELOG 随发布流程同步。

边界定案（完善阶段确认，2026-12-21）：

1. 前置性点击采用宽松口径——点击之后同一用例内还有断言即算覆盖，不再逐个要求断言紧跟，也不区分「为进入页面而点的页签」与「被测操作本身」，由 SPEC-02 承接；原登记「是否需要更严格区分」在此定案为不区分。
2. 点击动词清单固定八种：与 no-fake-page-interactions-in-test 的交互动词清单一致，去掉不改变页面状态的 hover；press、type/pressSequentially、setInputFiles 等键盘与文件类操作本轮不纳入，记入用例文档「未覆盖范围」。
3. 收尾点击：after/afterEach 等钩子一律不检查（SPEC-01），原登记建议在此定案为「所有钩子都不检查」——钩子不是用例，「同一用例内」无从谈起。

## 界面展示

本单不涉及界面改动：新增的是 ESLint 静态检查规则、配置工厂接线与文档，全部产出为规则诊断文本、配置与说明文档，没有看板或任何产品页面的布局、控件、交互变化，因此不提供 ui-demo.html 演示。标题与正文中的「界面按钮」「页面」指被测项目的页面用例，本规则约束的是测试代码写法，不构成本包的界面调整。

## 验收标准

- [ ] 只点击不断言、断言全部在点击之前的用例被规则报 unassertedPageClick，诊断定位在点击调用处，消息含元素描述与「点击后缺少结果断言」
- [ ] 点击后有断言（assert 与 expect 形态）的用例不报；前置性点击由其后的断言覆盖，只有其后再无断言的点击报错
- [ ] 钩子里的点击、page.evaluate 内的合成点击、非页面句柄同名方法、hover 等清单外操作不误报
- [ ] helper 内点击沿本文件调用点归属用例；未被调用的 helper 不报
- [ ] 规则在插件注册面可用；createConfig 在 JS 与 TS 测试家族以 error 接线
- [ ] README 规则一览收录本规则；FEATURES、CHANGELOG 随发布流程同步
- [ ] agent-team-board「测试运行器」保存按钮的页面操作用例（打开任务设置 → 填测试目录 → 点保存 → 刷新后读回）由该项目 BUG-20261217-018 承接，修复前红灯（本单交付规则，不交付该用例）
- [ ] 本仓库 npm test 通过
