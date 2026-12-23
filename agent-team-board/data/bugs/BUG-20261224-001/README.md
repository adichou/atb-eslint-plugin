# BUG-20261224-001 no-missing-config-tests 的递归命名校验漏掉 skillsDir：按技能目录名命名的守护测试被必判错名

- 状态：submitted（待人工接受）
- 归属：独立 Bug（引入来源见 design.md）
- 创建：2026-12-23T16:51:22.662Z

## 现象

现象：项目启用 skillsDir 并按 README 约定为技能写守护测试（如 skills/atb-req/SKILL.md 对应 config/atb-req-<后缀>-test.mjs）时，该守护文件被 atb/no-missing-config-tests 以 configTestNaming 报错「前缀须对应已登记的配置名」，改成任何后缀都无法消除；agent-team-board 启用 skillsDir: 'skills' 后 atb-req / atb-refine / atb-dev 三个守护文件全部命中，npm run lint 无法归零（2026-12-24 实测）。复现：在启用 skillsDir 的项目里按技能目录名放守护测试后执行 lint；或读 scripts/rules/no-missing-config-tests.mjs 的 Program 回调。根因：Program 回调里 entries = i_configEntries(root, { packageJsonPath, hooksDir })，没有传 skillsDir，技能目录没有进入已登记配置名清单，而递归命名校验用 entries.some(...) 判前缀，技能守护文件必然落空。与 README 对 skillsDir 的说明（按技能目录名命名、不强制每个技能都有守护）不一致。预期：启用 skillsDir 时技能目录名计入已登记配置名，按约定命名的技能守护文件不再被判错名；其余命名校验行为不变。

## 复现步骤

1.

## 期望行为
