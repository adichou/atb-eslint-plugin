# 设计 — REQ-20261216-001 在 createConfig 中统一启用 bin 与 exports 测试覆盖检查

> 由 Agent 在 /dev 开发前补充，人可随时批注。规格与验收条件见 README，用例见 test-cases.md。

## 背景

- `scripts/config.mjs` 的根配置块（`files: ['eslint.config.mjs', 'eslint.config.ts']`）已接 `atb/no-missing-config-tests`（选项 `{ testDir, packageJsonPath, hooksDir }`）与 `atb/no-missing-bin-tests`（选项 `{ testDir }`）；`atb/no-missing-exports-tests` 未接线，其选项 schema 为 `{ testDir, packageJsonPath }`（`additionalProperties: false`），与工厂同名入参一一对应。
- 本仓根 `eslint.config.mjs` 就是 `createConfig()` 调用，接线即本仓自检同步启用。
- 分析时实测（模拟接线后对真实仓库根配置 lint）：本仓将新增 35 条「公开方法 `create` 缺少测试证据」诊断，全部来自 `./rules/*.mjs` 通配入口（35 个规则文件各 1 条）；`config.mjs` 入口已有覆盖（`config-factory-tests.mjs` 实际调用 `createConfig`），plugin.mjs 两个入口没有可静态识别的可调用成员，均不报。

## 方案

**开源选型（REQ-20260909-015）**：本单是既有自研规则与工厂的接线调整，不引入新开源库，不创建 licenses.md。

1. **接线（SPEC-01/02/03，scripts/config.mjs）**：在根配置块 `atb/no-missing-bin-tests` 旁追加 `'atb/no-missing-exports-tests': ['error', { testDir, packageJsonPath }]`。
   - 与仓库 AGENTS 约定一致（「需要默认启用时，在 scripts/config.mjs 为对应文件角色接入规则，并使用 error」）；与同族两条守护规则同块同形态。
   - 不新增工厂入参、不新增配置块；产出数组里该规则仍恰好接线一处，不引入同名块覆盖语义（既有「同名块 files 无交集」结构断言自然满足）。
2. **本仓迁移（SPEC-04）**：为 35 个规则文件补 export 分区约定命名覆盖用例——`scripts/tests/export/<规则名>-<后缀>-tests.mjs`，用例实际调用该规则默认导出对象的 `create` 方法（静态调用图核对的证据口径，不执行受检模块）。命名与分区按 `naming-conventions.mjs` 实现时现行约定；npm test 两个通配已覆盖 `-tests.mjs` 文件发现，不改 package.json。实现可以合并文件（同一入口按后缀拆分的原则不变），硬约束只有：lint 全绿、npm test 全绿、不改规则实现与命名单一来源。
3. **红灯用例（分析产出，见 test-cases.md）**：按仓库约定放在 `scripts/tests/export/config.test.mjs`（工厂验证的既有归属）。结构断言直接检查工厂产出数组；行为断言经 lite-fs 内存夹具 + 真实 `Linter.verify` 检查夹具根配置文件，按 ruleId 过滤诊断，不受夹具缺配置守护等无关报告干扰。
4. **文档同步（SPEC-05）**：README / FEATURES / GUIDE / CHANGELOG 中英文把「需要手动启用」口径改为「工厂默认启用」，CHANGELOG 记入当前开发版本节（1.3.0）并写明升级影响；API-export.md 无需改（无工厂接线列，选项表已如实）。

## 风险与边界

- **命名约定漂移**：REQ-20261214-003（统一三分区命名为 `<前缀>-<非空后缀>-test.mjs`）仍为 submitted；若其在本单开发期间先行合入，迁移文件命名以 naming-conventions.mjs 新单一来源为准，本单验收只约束 lint / test 结果，不锁文件名（UC-01）。
- **迁移规模**：35 个规则文件各需至少一个约定命名覆盖文件，均为机械新增、不改既有用例；证据判定只看「实际调用该方法」的静态调用图，调用入参取最小形态即可，具体写法由开发决定。
- **对下游的行为变化**：走工厂的下游项目升级后会新增 exports 诊断——属守护承诺补齐的本意；此前手动注册的项目不受影响（同规则同参无重复诊断），CHANGELOG 明确记录（UC-02）。
- **不做什么**：不改两条规则实现、不改 `naming-conventions.mjs`、不改 npm test 发现配置、不动 bin 接线形态、不新增工厂入参（未知入参仍拒绝）。

## 实施记录（2026-12-21 复工轮）

- 复用上一轮停放现场的完整实现（接线、35 个迁移覆盖文件、文档中英文口径均已就位），不重做、不回退。
- 补 SC-04-36：上一轮合回前验证只剩 1 条 lint 诊断——已合入的 REQ-20261213-001 新规则 `no-undeclared-env-vars` 的既有用例 `no-undeclared-env-vars.test.mjs` 命名不符合出口分区约定。按同一迁移方式补 `no-undeclared-env-vars-create-tests.mjs` 并登记进 test-cases.md（含用例统计更新），未改该单已合入的用例与文件。
- 解决认领同步 dev 的 README.md / README_en.md 内容冲突：本单分支在「本版变化」节新增 bin / exports 两条守护规则的说明（SPEC-05），dev 侧 7a92cca 新增 atb.envVars 声明示例（REQ-20261213-001 根文档更新）——两侧内容都保留，envVars 示例紧随其说明段落之后，两条守护规则说明随后，中英文同口径。
- 复验（同步 dev 后的合并树）：`npm run lint` 0 错误 0 警告；`config.test.mjs` 57 例全绿；36 个迁移覆盖用例全绿（`node --test "scripts/tests/**/*-create-tests.mjs"`）。

## 实施记录（2026-12-21 第二次复工轮：解决停放合并冲突）

- 停放现场遗留未终结合并（MERGE_HEAD 指向 dev 侧 db5790a，认领同步 dev 时 REQ-20261215-002 / REQ-20261215-005 等已合入条目与本品同改 `scripts/config.mjs`）。唯一冲突文件 `scripts/config.mjs`：按「保留双方」解决——bin 接线取 dev 侧已合入形态 `['error', { testDir, referencesDir: resolvedReferencesDir }]`（文案出处接线，已合入条目行为），本侧 exports 接线 `'atb/no-missing-exports-tests': ['error', { testDir, packageJsonPath }]` 原样保留，两行并存于根配置块；合并提交 8d7e1f6 终结合并（MERGE_HEAD 已清）。
- 合并树 lint 复验暴露两类新差距（均为 dev 新合入条目带来的新要求，按机械方式补齐、不改任何断言与用例体）：
  1. 已合入的 REQ-20261215-005 使测试注释四要素成为 lint 要求：本单 36 个迁移覆盖用例的紧邻注释补齐「输入：」「预期：」「单号：」标注（场景原文保留）；`config.test.mjs` 护栏用例 SC-04B 的紧邻注释原文以「场景（护栏，不登记红灯）：」起头、不含字面「场景：」标记，改为以「场景：」起头并在括注里保留护栏说明，内容不变。
  2. 已合入的 REQ-20261215-002 新增规则 `no-unregistered-eslint-disable` 被本单启用的 exports 覆盖检查点名（公开方法 create 缺调用证据）：按同一迁移方式补 `no-unregistered-eslint-disable-create-tests.mjs` 并登记 SC-04-37（用例统计 42 → 43），未改该单已合入的用例与文件。
- 合并语义冲突一处：本单 SC-05 预期 1 断言 bin 接线为旧形态 `['error', { testDir: 'scripts/tests' }]`，dev 侧已合入条目把 bin 接线扩为含 `referencesDir` 缺省接线。断言随合并后现状更新为 `['error', { testDir: 'scripts/tests', referencesDir: f_DEFAULT_REFERENCES_DIR }]`，护栏意图（bin 接线在位、error 级、testDir 透传、与 exports 共存不挤占）不变；test-cases.md SC-05 预期 1 同步注记。
- 条目 README 补 `<!-- atb:root-docs … -->` 登记标记（本单 8 个根文档：README / FEATURES / GUIDE / CHANGELOG 中英文，均已在工作分支提交），确保随收口 doc 组进 dev、不带回主仓。
- 首次上报被已确认用例保护检查拦下：并发条目在检查前把新提交合进了 dev（本单合并点的 db5790a 之后，REQ-20261216-002 与 REQ-20261217-003 相继合入 dev），工作树相对目标分支最新版缺 dev 新带入的 6 个 playwright 用例，被按「本单删除」拦截。处理：再次合并最新 dev（2c8d401，合并 5def8b9，git 自动合并零冲突，bin / exports 接线与新合入条目的接线并存）；新合入的 REQ-20261217-003 规则 `no-unasserted-page-click-in-test` 随即被本单启用的 exports 覆盖检查点名，按同一迁移方式补 `no-unasserted-page-click-in-test-create-tests.mjs` 并登记 SC-04-38（用例统计 43 → 44），未改该单已合入的用例与文件。
