# BUG-20261221-001 BUG-20261220-001 合回后复验红灯：根文档删除未随收口生效

- 状态：submitted（待人工接受）
- 归属：独立 Bug（引入来源见 design.md）
- 创建：2026-12-20T19:11:37.246Z

## 现象

BUG-20261220-001 已合回 dev（ebe8df8 仅含 package.json files 数组修订），但 LICENSE.md 与 LICENSE_en.md 的删除属根第一层文档操作且条目 README 未带 atb:root-docs 登记标记，被收口规则扣留未进 dev，主仓工作树两文件仍在，守护用例「仓库根仅保留无扩展名 MIT 许可」（package.test.mjs）复验红灯，全量测试真实失败。处置建议：人工确认后删除主仓根目录 LICENSE.md 与 LICENSE_en.md 并提交（属根文档发布流程），随后复跑全量测试归档；后续同类「删除根文档」条目建议在条目 README 登记标记（如 <!-- atb:root-docs LICENSE.md LICENSE_en.md -->）使删除随 doc 组收口生效。登记来源：AI 开发批量收口（run-20261221-022 合回复验）

## 复现步骤

1.

## 期望行为
