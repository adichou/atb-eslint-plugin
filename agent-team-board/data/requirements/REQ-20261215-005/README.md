# REQ-20261215-005 测试注释规则逐项检查四要素；规则报错文案自带要求并引用参考文档，文档路径可配置

- 状态：submitted（待人工接受）
- 创建：2026-12-15T12:19:48.549Z
- 分析：refine-A5（2026-12-21，v2 模式，红灯用例见 test-cases.md）

## 背景

no-missing-test-comment 是 atb-eslint-plugin 对测试用例紧邻注释的最低要求检查。当前它只验证两件事：注释存在且非空；开启 requireItemNumberInTest 后注释里带 REQ-/BUG- 单号。注释里写了什么内容，规则完全不查。

agent-team-board 的 skills/references/ 下有四份参考文档约定了测试写法（test-comments.md 注释四要素、test-writing.md 测试设计与断言、test-entry.md 测试入口与分区、access-levels.md 访问级别）。本插件的多数测试规则就是按这些文档做的，但两件事没接上：

1. 规则检查与文档要求脱节。文档要求用例上方紧邻注释标注「场景：」「输入：」「预期：」「单号：」四项；规则只查「有注释」，一句「场景：验证 XX」就能通过 lint。按用例逐个统计（登记时复核）：本仓库 scripts/tests 下用例的紧邻注释普遍只有一句「场景：…」，四要素齐全的只有个别文件（如 ts-scan-tests.mjs 把输入、预期写进了注释同一行）；litenvi-node 的 355 个用例里也只有 3 个齐全。
2. 报错文案不注明出处。由文档衍生的规则（如 no-fixed-sleep-in-test、no-wrong-access-level、no-undeclared-entry-in-test）报错时只说要求，不说这条要求出自哪份文档哪个章节；读到的 Agent 想查依据只能靠猜。且文档只随 atb 插件安装，使用方项目里的路径不固定，文案里没法写死一个读得到的路径。

## 痛点

- AI Agent 写测试时，只补一句「场景：…」就能过 lint，输入、预期不写。读用例的人和 Agent 不知道喂了什么数据、按哪条预期断言，评审和回归都要重新猜。这正是 agent-team-board 复盘里「测试全绿但问题漏掉」的一类来源。
- Agent 读到规则报错后想按文档改对，却不知道依据在哪份文档；报错文案与参考文档互相独立，规则改了文档不知道，文档改了规则不知道。
- 期望改善：规则把四要素查起来、报错把写法和出处都说清楚，Agent 不看文档也能改对注释；想深究时能按文案里的路径找到文档。

## 规格

### SPEC-01 四要素逐项检查，缺任一项报 error 并点名缺项

no-missing-test-comment 对每个测试用例的紧邻注释逐项检查「场景：」「输入：」「预期：」三个要素标记（注释文本包含对应标记即视为具备该要素，块注释按去掉 `*` 后的文本判定）；缺任一项报一条 error，诊断 messageId 为 `missingElements`（替代原 `missingScenario`），文案点名缺失的是哪几项（各缺失要素以「」包裹、以「、」连接，如缺少：「输入：」、「预期：」），已具备的项不点名。完全没有紧邻注释视同三项全缺。「单号」沿用现有 requireItemNumberInTest 选项：开启后注释带有效的 REQ-/BUG- 单号才放行，缺单号仍报 `missingItemNumber`（仅缺单号时只报这一条）；同一用例既缺要素又缺单号时，先报 missingElements 再报 missingItemNumber。四要素齐全（或仅单号按选项放行）零诊断。

### SPEC-02 报错文案自带四要素写法，让 Agent 不看文档也能改对

missingElements 与 missingItemNumber 两条文案直接写明写法：在用例上方紧邻的多行注释里依次标注四项，并说明每项写什么——场景：验证什么、从哪个真实入口触发；输入：喂给系统的数据或操作；预期：应观察到的结果；单号：归属的 REQ-/BUG- 编号，无归属条目可省（missingItemNumber 文案再给出单号格式示例 REQ-YYYYMMDD-NNN / BUG-YYYYMMDD-NNN）。

### SPEC-03 配置工厂新增 referencesDir 选项

createConfig 增加 referencesDir 选项（与 hooksDir、skillsDir、requireItemNumberInTest 同类的工厂参数），指定规则文案里引用参考文档的目录（相对项目根）。默认值 `agent-team-board/runtime/skills/references`，对应 agent-team-board REQ-20261215-008 落地后所有项目里参考文档的固定位置。要求：

- 工厂把 referencesDir 透传给 SPEC-04 列出的七条规则（JS 与 TS 两个文件家族的规则块同名同参）；createConfig() 与 createConfig({ referencesDir: 默认值 }) 产出一致。
- 非字符串或空字符串明确报 TypeError，报错文案说明参数含义与默认值（fail-loud，与 requireItemNumberInTest 同款）。
- 规则脱离工厂独立注册（不经工厂、手动登记规则）时，未传选项按同一默认值处理，文案路径与工厂默认一致。

### SPEC-04 衍生规则的报错文案末尾补文档出处

SPEC-03 的 referencesDir 所服务的规则集合（逐条核对后的最终口径，共七条），每条报错文案末尾追加出处，格式为「见 <referencesDir>/<文档名>.md › <章节名>」：

| 规则 | 文档 | 章节 |
| --- | --- | --- |
| no-missing-test-comment | test-comments.md | 写在哪、写什么 |
| no-fixed-sleep-in-test | test-writing.md | 测试设计原则 |
| no-invalid-test-assertions | test-writing.md | 断言规则 |
| no-wrong-access-level | access-levels.md | 四个级别 |
| no-out-of-level-access | access-levels.md | 测试访问业务接口与 helper 接口的边界 |
| no-undeclared-entry-in-test | test-entry.md | 入口从哪里读取 |
| no-missing-bin-tests | test-entry.md | 入口从哪里读取 |

核对结论：七条规则的现有文案均已写明要求本身（如 no-fixed-sleep-in-test 已说明改用可控时钟、no-invalid-test-assertions 已说明断言须带诊断消息），全部只补出处、不改要求内容；no-missing-test-comment 的要求内容按 SPEC-01/02 重写。

暂缓清单（核对过、本单不补出处，避免范围膨胀）：no-skip-test-exectution、no-unawaited-test-operations、no-invalid-test-definition、no-uncleanup-injection-in-test 等隔离与装配纪律规则的要求在文案中已自足，且与参考文档只有部分章节对应（文档侧也未单列对应章节）；如需补出处，待文档补充对应章节后另行登记。

### SPEC-05 仓库存量用例注释随规则上线一次补齐

本规则上线（四要素检查生效）的同一变更内，把本仓库 scripts/tests 下全部用例的紧邻注释补齐四要素（含本单分析阶段新增和修订的用例），使 `npm run lint` 保持 0 错误 0 警告。补齐以 SPEC-01 的判定口径为准（注释含三个要素标记即可，不强制重写为多行）。

### 规格内用例覆盖要求（并入 SPEC-01～04 验收）

规则自带用例须覆盖：缺单项、缺多项、无注释、四要素齐全放行、文案包含四项要素写法、单号沿用选项、referencesDir 默认值与自定义值下文案路径正确、referencesDir 非法值报错、SPEC-04 七条规则文案都带文档出处。对应用例见 test-cases.md 的 SC-01～SC-19。

## 未覆盖范围

- 方法体内的「// 输入：」「// 预期 N：」逐项标注不在本单范围（文档要求，但 lint 不查方法体内部）。
- 要素标记内的内容质量（场景是否真实、预期是否可观察）交由评审，规则只查标记存在。
- 参考文档复制到项目 agent-team-board/runtime/skills/ 由 agent-team-board REQ-20261215-008 实现，不在本单范围；本单默认路径依赖它落地。默认路径指向的文档在未落地的项目里不存在时，规则不做文件存在性检查，只按配置拼路径写进文案。
- referencesDir 末尾多余「/」的规整、SPEC-04 暂缓清单规则的出处补齐（另行登记）。
- litenvi-node、atb-swift-lint 等其他仓库的存量注释补齐（atb-swift-lint 的同类检查见关联需求）。

## 关联需求

- agent-team-board REQ-20261215-008（技能复制到 runtime/skills、参考文档防忽略）。
- atb-swift-lint REQ-20261215-005（Swift Checker 同样的检查）。

## 验收标准

- [ ] SPEC-01～SPEC-04 的红灯用例（SC-01～SC-03、SC-06～SC-19）全部转绿：`node --test scripts/tests/export/test-comment-elements.test.mjs scripts/tests/export/rule-doc-citation.test.mjs`；护栏用例（SC-04、SC-05）保持绿。
- [ ] SPEC-05：`npm run lint` 0 错误 0 警告，仓内存量用例注释补齐四要素；修订过的既有测试（rule-groups 注册表、config-item-number、test-rule-categories、test-quality-categories、config-typescript-tests）随实现转绿。
- [ ] `npm test` 全量通过（含 TS 家族同名同参块的 referencesDir 接线与 missingElements 行为）。
- [ ] 产品文档同步：README.md 工厂参数节与规则表、FEATURES.md 选项表、API-export.md 规则选项记载补上 referencesDir 与四要素检查说明。
