# 设计 — REQ-20261215-005 测试注释规则逐项检查四要素；规则报错文案自带要求并引用参考文档，文档路径可配置

> 由 Agent 在 /dev 开发前补充，人可随时批注。

## 背景

现状与痛点见条目 README。本单改两块：no-missing-test-comment 的检查深度（有注释 → 四要素），以及七条规则的报错文案（自带写法 + 文档出处，路径可配置）。

## 方案

### 1. no-missing-test-comment 检查四要素（SPEC-01/02）

- 诊断契约：`missingScenario` 更名为 `missingElements`，语义从「缺紧邻注释」扩为「缺任一要素」；`missingItemNumber` 保留，触发条件不变（requireItemNumberInTest 开启、注释存在、单号正则不匹配）。无注释时报 missingElements 一条（三项全缺），不重复报单号——与现状「无注释只报 missingScenario」同口径。
- 要素判定：对 `i_testComment` 取到的紧邻注释文本（块注释去掉 `*`，与现有空值判定同法）做包含匹配，标记为「场景：」「输入：」「预期：」（全角冒号）。包含即具备，不做内容质量判断。
- 点名格式：缺失要素逐个以「」包裹、以「、」连接，放进文案固定段「测试用例的紧邻注释缺少：{{items}}。」；已具备项不出现在该段。四要素写法说明放在该段之后（静态文本，含每项含义），两条文案末尾都接出处段（见下）。
- 报告顺序：同一用例先 missingElements 后 missingItemNumber（沿现状先要素后单号的循环次序）。

### 2. referencesDir 选项与出处段（SPEC-03/04）

- 共享默认值常量 `'agent-team-board/runtime/skills/references'` 与出处段拼装收口到 `scripts/lib/` 新增小模块（如 `references.mjs`：`i_referencesDirOf(options)` + `i_referenceCitation(doc, section, options)`），七条规则共用，避免默认值与格式漂移。lib 不引业务代码，符合 `atb/no-business-imports-in-lib`。
- 七条规则 schema 各加 `referencesDir: { type: 'string', minLength: 1 }`（additionalProperties 仍为 false）；未传选项时取默认值。工厂把 referencesDir 透传给七条规则的 JS 与 TS 两个规则块（config.mjs 现有两处测试块 + 家族块 + 根配置块逐处接线）。
- 工厂校验：`typeof !== 'string' || !referencesDir` 抛 TypeError，文案『referencesDir 必须为字符串（相对项目根的参考文档目录，缺省 agent-team-board/runtime/skills/references）』。
- 出处段格式固定：`见 <referencesDir>/<文档名>.md › <章节名>`，追加在原文案末尾。章节对照表见 README SPEC-04，章节名取自 agent-team-board skills/references/ 四份文档的实际标题，实现时以文档当前标题为准复核一遍。

### 3. 存量补齐与既有测试修订（SPEC-05）

- 既有测试的期望耦合面（分析阶段已修订，见 test-cases.md 影响说明）：rule-groups.mjs 注册表、config-item-number.test.mjs、test-rule-categories.test.mjs、test-quality-categories.test.mjs、config-typescript-tests.mjs。实现后这些文件随新契约转绿。
- 其余仓库存量注释（约 300 条用例）随实现同一变更补齐三要素标记，保证 `npm run lint` 全绿。夹具字符串里传给 Linter/RuleTester 的用例代码同样按四要素写，避免实现后夹具额外产生 missingElements 串扰严格断言的用例。

## 开源选型（REQ-20260909-015）

自研，不引库。理由：改动对象是本插件自研规则集的检查与文案逻辑，npm 上无对应成熟库可复用（ESLint 官方无此规则），引入成本高于自研。不新增依赖，licenses.md 不创建。

## 风险与边界

- **消费方文案耦合**：下游项目若有断言本插件文案全文的用例会受影响；messageId 变更（missingScenario→missingElements）属破坏性改名，随 minor 版本在 CHANGELOG 声明。
- **双家族两处透传**：JS 与 TS 测试块同名同参，referencesDir 漏传一处即行为分叉；config-typescript-tests.mjs 增补 TS referencesDir 用例兜住。
- **默认路径的存在性**：默认路径依赖 agent-team-board REQ-20261215-008 落地；未落地项目里路径指向不存在的文件，规则只拼文案不做存在性检查（README 未覆盖范围已声明）。
- **文案长度**：四要素写法 + 出处使单条文案明显变长，ESLint 输出可读性靠「缺少：{{items}}」前置点名段保住——读诊断先看到缺什么，写法说明在后。
