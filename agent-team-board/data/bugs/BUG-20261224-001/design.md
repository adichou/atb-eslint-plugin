# 设计 — BUG-20261224-001 no-missing-config-tests 的递归命名校验漏掉 skillsDir：按技能目录名命名的守护测试被必判错名

> 由 Agent 在 /dev 开发前补充，人可随时批注。

## 引入来源（源单）

- 引入来源：REQ-20261214-003（已经 `atb list` 核验真实存在，merged）。排查过程：该单（提交 85b2441「统一 bin、config 和 export 分区的测试文件命名与递归校验」）给 no-missing-config-tests 增加了递归命名校验，校验用 `i_configEntries` 返回的登记清单判前缀，而登记调用漏传 skillsDir——技能登记能力（lib/config-test-analysis.mjs 的 f_skillEntries）由更早的未编号提交 f113fc6 引入，当时只接线到 no-undeclared-entry-in-test，no-missing-config-tests 从未感知技能目录；递归命名校验落地后这一缺口才变成必判错名的缺陷。

## 根因分析

调用链（scripts/rules/no-missing-config-tests.mjs）：

1. `create()` 里 `i_configEntries(root, { packageJsonPath, hooksDir })`（第 87 行）漏传 skillsDir——lib 侧 `i_configEntries` 早已支持 skillsDir 并登记技能条目（config: `skills/<目录>/SKILL.md`，`guard: false`），但该规则从未用上。
2. `Program` 回调的递归命名校验用 `entries.some((entry) => i_isConfigCoverTestName(name, entry.config))` 判前缀（第 124 行）：技能守护文件的前缀是技能目录名（naming-conventions 的 f_configGuardStem 对 SKILL.md 取上级目录名），登记清单里没有技能条目，`some` 必然落空 → 逐个报 configTestNaming。
3. schema `additionalProperties: false` 且未声明 skillsDir（第 49–57 行）→ 工厂即便想传也会被 ESLint 选项校验拒绝；工厂 config.mjs 第 315 行也只传 `{ testDir, packageJsonPath, hooksDir }`。
4. 修复时的连带缺口：守护要求循环（第 128–133 行）逐条目调用 `guardOf`，目前条目都没有 guard 字段；一旦把技能条目接进来而不区分 `guard: false`，每个技能都会被强制要求守护测试，违背 README「不强制每个技能都有守护测试」的既有契约（i_configEntries 注释同口径）。

上下文调用链其他使用点核查（步骤四）：`i_configEntries` 只有两条消费路径——no-undeclared-entry-in-test（第 111 行，已透传完整 options 含 skillsDir，行为正确）与本规则（缺陷点）；f_skillEntries 的校验与登记逻辑无其他使用点，无需扩大改动。

## 方案

修现有分析逻辑优先，不新增分析逻辑——lib 已就绪（`i_configEntries` 的 skillsDir 支持、f_skillEntries 的路径校验与技能枚举、naming-conventions 对 SKILL.md 按技能目录名取守护主干），只做接线与语义区分：

1. `scripts/rules/no-missing-config-tests.mjs`：
   - schema 增加 `skillsDir: { type: 'string' }`；
   - `create()` 把 `options.skillsDir` 传入 `i_configEntries`（未传时 undefined → lib 缺省空串，登记清单与现状一致）；
   - 守护要求循环跳过 `entry.guard === false` 的条目（技能不设守护要求），命名校验继续用完整登记清单。
2. `scripts/config.mjs`：根配置守护块（第 315 行）与 hooksDir 同形透传 `skillsDir`（始终携带，未启用为 ''，与 no-undeclared-entry-in-test 的接线形态一致）。
3. 兼容性：规则 ID、消息、既有选项与缺省行为全部不变；未启用 skillsDir 的项目登记清单逐项一致，诊断不变。

**开源选型（REQ-20260909-015）**：本单为插件自身内部逻辑修复，行为是本项目自定义的 ESLint 规则语义，无对应的开源库可复用（引用了哪些库：无；引入成本高于自研：不适用），不引入新依赖，不创建 licenses.md。

## 风险与边界

- 守护要求循环跳过 `guard: false` 后，无 guard 字段的既有条目（包清单、根配置、hooksDir JSON）不受影响；若开发时漏跳过，会变成「启用 skillsDir 就强制每个技能配守护」，SC-02 用例防止这一点。
- skillsDir 非法值（绝对路径、越界、项目根）沿 f_skillEntries 既有 fail-loud 校验在规则装配期抛错，与 hooksDir 同口径；护栏用例守护，不新增校验逻辑。
- 文档同步：README 的 no-missing-config-tests 行与工厂选项说明需补 skillsDir 一句（命名校验把技能目录名计入已登记配置名、技能不强制守护）；CHANGELOG 在未发布版本记行为修正。
- 本单不改 lib/config-test-analysis.mjs、naming-conventions.mjs、hook-entries.mjs，不改 no-undeclared-entry-in-test。
