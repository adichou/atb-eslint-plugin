# REQ-20261215-005 测试注释规则逐项检查四要素；规则报错文案自带要求并引用参考文档，文档路径可配置

- 状态：submitted（待人工接受）
- 创建：2026-12-15T12:19:48.549Z

## 描述

## 背景

no-missing-test-comment 目前只检查测试用例上方有紧邻的非空注释，开了 requireItemNumberInTest 时再查单号，不检查注释里有没有「场景」「输入」「预期」。按用例逐个统计：本仓库 192 个用例四要素齐全 0 个，litenvi-node 355 个里只有 3 个齐全，其余都是一句「场景：…」就能通过 lint。

参考文档（agent-team-board 的 skills/references/）里的要求也没有和规则连起来：由文档衍生的规则，报错文案不注明出处；文档只随 atb 插件安装，使用方项目里路径不固定，文案里没法写一个读得到的路径。

## 规格

1. no-missing-test-comment 对每个测试用例的紧邻注释逐项检查「场景：」「输入：」「预期：」，缺任一项报 error，报错点名缺的是哪几项；「单号」沿用现有 requireItemNumberInTest 选项。
2. 四要素的报错文案直接写明写法，让读到的 Agent 不看文档也能改对：在用例上方紧邻的注释里依次写 场景：/输入：/预期：/单号： 四项，并说明每项写什么（场景＝验证什么，输入＝喂给的数据或操作，预期＝应观察到的结果，单号＝REQ-/BUG- 编号、无归属可省）。
3. 配置工厂增加文档路径选项 referencesDir（与现有的 hooksDir、skillsDir、requireItemNumberInTest 同类），指定规则文案里引用参考文档的目录；默认值 agent-team-board/runtime/skills/references，对应 agent-team-board REQ-20261215-008 落地后所有项目里参考文档的固定位置。
4. 由参考文档衍生的现有规则，报错文案末尾补文档出处，格式为「见 <文档名> › <章节名>」，路径取 referencesDir。文案里已经写明要求的（如 no-fixed-sleep-in-test、no-wrong-access-level、no-undeclared-entry-in-test）只补出处；没写明要求的先补要求再补出处。规则与文档的初步对应关系：access-levels.md 对 no-wrong-access-level、no-out-of-level-access 等；test-entry.md 对 no-undeclared-entry-in-test、no-missing-bin-tests 等；test-writing.md 对 no-fixed-sleep-in-test、no-invalid-test-assertions 等；test-comments.md 对 no-missing-test-comment。分析阶段逐条核对。
5. 规则自带用例覆盖：缺单项、缺多项、四要素齐全放行、文案包含四个要素名；referencesDir 默认值与自定义值下文案路径正确；第 4 项涉及的规则文案都带文档出处。
6. 仓库内存量用例注释随规则上线一次补齐。

## 未覆盖范围

- 方法体内的「// 输入：」「// 预期 N：」标注不在本单范围。
- 参考文档复制到项目 agent-team-board/runtime/skills/ 由 agent-team-board REQ-20261215-008 实现，不在本单范围；本单默认路径依赖它落地。

## 关联需求

- agent-team-board REQ-20261215-008（技能复制到 runtime/skills、参考文档防忽略）。
- atb-swift-lint REQ-20261215-005（Swift Checker 同样的检查）。

## 验收标准

- [ ] （待补充）
