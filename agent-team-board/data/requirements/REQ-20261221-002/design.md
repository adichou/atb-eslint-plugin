# 设计 — REQ-20261221-002 修正 REQ-20261217-003 的归属与文档：点击后断言规则不覆盖没点击的用例

> 由 Agent 在 /dev 开发前补充，人可随时批注。

## 背景

REQ-20261217-003 登记时被当作「保存按钮点不了却用例全绿」这个问题的修复，实际它解决不了：它新增的 atb/no-unasserted-page-click-in-test 只检查有点击的用例，而出问题的用例 SC-TR-03 没有任何点击、直接经测试环境句柄发 HTTP 请求。本单改正它文档里两处不成立的表述，规则实现与规则测试保持不变。

## 方案

（技术选型、接口设计、影响面）

纯文档改正，不改任何 `.mjs` 源码与测试。改动基于对规则源码 `scripts/rules/no-fake-page-interactions-in-test.mjs` 的核实：

1. `banDirectHttp` 不在规则默认选项里（默认仅 `routeStub` / `fetchWriteInEvaluate` / `syntheticClick` 为 true），`directHttp` 诊断（只识别全局 `fetch` 调用与 `XMLHttpRequest` 构造）默认不触发；`scripts/config.mjs` 两处测试规则块都以裸 `'error'` 接线、不传选项，交付配置里同样关闭。
2. `fetchWrite`（写请求）诊断只在 `page.evaluate` 回调内命中，经句柄（如 `f.environment.http.request('POST', …)`）发出的写请求两条路径都看不到。

### 实施记录（2026-12-22，zcode-fix-rule-docs）

- **REQ-20261217-003/README.md（SPEC-01）**，三处：
  1. 痛点责任表：`no-fake-page-interactions-in-test` 一行的「管什么」由「合成 click、force、直接发写请求」改为「合成 click、force；`page.evaluate` 回调内的 fetch 写请求」，表后新增一段更正说明——directHttp 只识别全局 `fetch` 与 `XMLHttpRequest`、`banDirectHttp` 默认关闭，「界面用例没有页面请求断言」由本仓库 REQ-20261221-001 的规则承接拦截。
  2. SPEC-04：在相邻规则分工中补写写请求归属的如实划分（evaluate 内 fetch 写请求归它管；directHttp 只认两个全局 API 且需显式开 `banDirectHttp`，经句柄发出的写请求不检查），点明原「直接发写请求归 no-fake-page-interactions-in-test 管」的说法不成立。
  3. 验收标准：「修复前红灯」一条改为「本单不交付该用例；SC-TR-03 的修正由 agent-team-board REQ-20261221-014 承接」，并注明原条目未经用例验证。
- **根目录文档（同款表述排查与改正）**：README.md 与 README_en.md 规则一览、FEATURES.md 与 FEATURES_en.md「测试要像真实使用」表中该规则的「写请求替代用户操作 / written requests in place of user actions」均无限定语，一并改为限定到 `page.evaluate` 回调内并注明 `banDirectHttp` 默认关闭。GUIDE、DESIGN、API-export、AGENTS 排查无同类表述。
- **CHANGELOG.md / CHANGELOG_en.md（SPEC-02）**：未发布节新增「修正 / Fixed」小节各一条，中英文内容对应。
- **test-cases.md 用例登记**：本单无可执行新用例（开发新增 0 个）；因分析阶段未落账无红灯声明，上报规格映射核验要求每项规格带用例引用，故为 SPEC-01/SPEC-02 各登记一个既有用例引用作锚点（`no-unasserted-page-click-in-test-core-test.mjs` 的 `testPageHandleClickChecked`、`no-fake-page-interactions-in-test-create-test.mjs` 的 `testNoFakePageInteractionsInTestCreateReturnsVisitor`），引用的测试文件本单零改动，并写「豁免专用用例」行说明纯文档性质。
- 规则实现（`scripts/rules/*.mjs`）、规则测试（`scripts/tests/`）、插件与配置工厂均不改动。

**开源选型（REQ-20260909-015）**：本单为纯文档改正，未引入任何开源库，不创建 licenses.md。

## 风险与边界

- REQ-20261217-003/test-cases.md 里按分析时原文引用的「规格原文」段落未同步改写（该文件另有本单之外的未提交改动，不属本单范围）；其引用是分析时点的历史记录，不影响该单已合入的实现。
- 本仓库 REQ-20261221-001（拦截绕过页面写操作的规则）尚未交付（状态未进计划），文档只作「承接」表述，不写成已发布能力。
- 同仓 REQ-20261222-001 由另一代理并行开发（也涉及 FEATURES 规则表与 CHANGELOG 未发布节），合回时按 git 常规解决冲突。
