# BUG-20261224-001 no-missing-config-tests 的递归命名校验漏掉 skillsDir：按技能目录名命名的守护测试被必判错名

- 状态：submitted（待人工接受）
- 归属：独立 Bug（引入来源见 design.md）
- 创建：2026-12-23T16:51:22.662Z

## 问题现象

现象：项目启用 skillsDir 并按 README 约定为技能写守护测试（如 skills/atb-req/SKILL.md 对应 config/atb-req-<后缀>-test.mjs）时，该守护文件被 atb/no-missing-config-tests 以 configTestNaming 报错「前缀须对应已登记的配置名」，改成任何后缀都无法消除；agent-team-board 启用 skillsDir: 'skills' 后 atb-req / atb-refine / atb-dev 三个守护文件全部命中，npm run lint 无法归零（2026-12-24 实测）。

同一文件却得到另一条规则的相反结论：atb/no-undeclared-entry-in-test 把按技能目录名命名的守护用例当作合法的技能守护（登记范围含 skillsDir 下的 SKILL.md），两条规则口径互相矛盾。

还有一层：即便绕过工厂、直接给 no-missing-config-tests 传 skillsDir 选项也走不通——规则 schema 的 additionalProperties 为 false 且未声明 skillsDir，传参直接被 ESLint 以选项校验错误拒绝；工厂 config.mjs 也确实没有把 skillsDir 传给这条规则（只有 no-undeclared-entry-in-test 收到）。

## 复现步骤

1. 准备环境与数据：任一接入 atb-eslint-plugin 的项目（如 agent-team-board），eslint.config.mjs 经 createConfig 启用 `skillsDir: 'skills'`；skills/ 下存在技能目录（如 skills/atb-req/SKILL.md）；scripts/tests/config/ 内包清单守护（package-fields-test.mjs）与根配置守护（eslint.config-rules-test.mjs）在位，并按约定放技能守护测试（如 atb-req-skill-test.mjs，真实读取该 SKILL.md 并断言）。
2. 从实际入口执行操作：执行 `npx eslint .`（或 `npm run lint`）；最小化验证时用真实 Linter 以选项 `{ skillsDir: 'skills' }` 加载 no-missing-config-tests 检查包根 eslint.config.mjs（scripts/tests/export/no-missing-config-tests-skills-test.mjs 的用例即此形态）。
3. 记录出现问题的位置及结果：lint 对 scripts/tests/config/atb-req-skill-test.mjs 报 configTestNaming「前缀须对应已登记的配置名」；改任何后缀都不消除（前缀 atb-req 不在登记清单）；换名成配置名前缀（如 package-…）又会被 no-undeclared-entry-in-test 判「只能测试已登记配置」；直接传 skillsDir 选项则被 schema 拒绝抛错。两条规则夹击，lint 无法归零。

## 期望行为

### EXPECT-01 启用 skillsDir 后按技能目录名命名的守护测试不再判错名

启用 skillsDir 时，技能目录名计入 no-missing-config-tests 递归命名校验的已登记配置名：config 分区内文件名前缀等于某技能目录名的守护测试文件（skills/<目录>/SKILL.md → config/<目录>-<非空后缀>-test.(mjs|ts|mts|cts)）不再报 configTestNaming；包清单与根配置守护齐备时整体零诊断。验收：SC-01。

### EXPECT-02 规则接受 skillsDir 可选入参且缺省行为不变

no-missing-config-tests 的选项 schema 增加同名可选字符串入参 skillsDir（与 hooksDir 同形态），传参不再被拒绝；规则 ID、诊断消息与既有选项（testDir、packageJsonPath、hooksDir）保持兼容。未启用（缺省空）时登记清单不含技能条目，现行命名校验与守护要求完全不变（缺省口径由护栏用例守护，不另设登记用例；非法 skillsDir 沿用配置登记的 fail-loud 校验，同属护栏）。验收：SC-01。

### EXPECT-03 技能条目不产生守护要求

skillsDir 登记的技能条目保持 guard:false 语义：config 分区没有任何技能守护文件时，不为技能报 missingConfigTestFile，包清单与根配置的守护要求照常执行；启用 skillsDir 不放宽其余命名校验——前缀不对应任何技能目录或配置名的测试文件仍判错名（该护栏与非法入参护栏见 scripts/tests/export/no-missing-config-tests-skills-test.mjs，不登记）。验收：SC-02。

### EXPECT-04 工厂把 skillsDir 透传给配置守护

createConfig 的 skillsDir 与 hooksDir 同形透传给 no-missing-config-tests（始终携带，未启用为空字符串），使经工厂接线的消费项目（如 agent-team-board）启用 skillsDir 后 lint 可归零；入口检查与 hooksDir 的既有透传行为不变。验收：SC-03、SC-04。
