# 测试报告 — REQ-20261222-002 exports 守护遗留三缺口：ESM 默认导入采信、只读成员读取算证据、native-reference 守护名豁免

- 时间：2026-12-22T10:10:07.961Z
- 执行者：zcode-worker-up-b
- 测试框架：node --test + ESLint Linter（litenvi v2：lint 静态扫描 + 本单关联用例 + 全量复核）

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261222-002
- 上报时工作区 HEAD：4e009828b769e7acee0d4e2c09d2abe35c4ca5c7

三项规格实现维持现状收口，不重做不扩大；按人工决策（hold 第 1 轮 q1/q2）如实写明 AC-05 实测 33→6，剩余 6 条归下游 REQ-20261216-002 补直连调用用例后归零并由下游复验，规则证据口径不放宽；README AC-05 与 design.md 已同步决策口径；17 例新增用例登记齐全；lint 0 错误 0 警告，关联用例 19/19，全量 1539/1539 通过无回归

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

### 本轮复验（2026-12-22，复工收口轮 run-20261222-044）

实现为上一轮已完成成果（三项规格与附带回归修正均已提交在工作区分支 `atb/REQ-20261222-002`），本轮按人工决策做文档收口与复验，不重做实现、不扩大范围。复验命令与真实结果（工作区 `/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261222-002`）：

| 命令 | 范围 | 结果 | 退出码 |
| --- | --- | --- | --- |
| `npm run lint` | 全仓 ESLint（--max-warnings 0） | 0 错误 0 警告 | 0 |
| `node --test scripts/tests/export/no-missing-exports-tests-evidence-test.mjs scripts/tests/export/no-missing-exports-tests-naming-test.mjs` | 本单关联用例两份文件 | 19/19 通过（含本单 17 例新增与两文件既有用例），0 失败 | 0 |
| `npm test` | 全量（先 lint 后全部 `*-test.mjs`） | 1539/1539 通过（基线 1522 + 本单新增 17），既有用例无回归 | 0 |

### 已验证 / 未验证 / 阻塞项

- **已验证**：SPEC-01～SPEC-03 对应 17 例新增用例全部通过（登记于 test-cases.md，SC-01～SC-17；红灯 9 例在上一轮实现前逐条断言失败、实现后转绿，护栏 8 例）；SPEC-04 文档同步（README / FEATURES / CHANGELOG 中英文 6 份已在上一轮随实现同步）。
- **已验证（本轮文档收口）**：README AC-05 补充决策说明；design.md 写明 AC-05 实测结果与剩余 6 条处置；test-cases.md 17 例登记与统计（9 红 + 8 护栏）核对一致。
- **未验证（按决策归下游复验）**：AC-05 的「诊断降为 0」。
- **阻塞项**：无。

### AC-05 实测结果与剩余 6 条的人工处置（如实记录，未归零）

上一轮实测（复现探针直接 lint 下游 litenvi-node 停放工作区，HEAD 2431e9c）：**`no-missing-exports-tests` 诊断从 33 条降为 6 条**，三项规格可修部分已全部消除。剩余 6 条静态证据不可见或属下游用例缺口，人工已定案（决策留痕 `runtime/holds/decisions/REQ-20261222-002.md`，hold 第 1 轮 q1/q2）：

- lite-browser-clipboard 的 writeText、readText、t_pendingWrites、t_releaseWrites 与 lite-browser-events 的 t_reset（共 5 条，页面驱动链形态）：由下游补直连调用用例，规则证据口径**不放宽**（维持「宁可漏证不虚证」），页面驱动链既有用例保留不动。
- lite-cmd-swift 的 t_commands（1 条，下游真缺用例）：由下游补一条直接调用的用例，AC-05 不修订。

统一归下游 litenvi-node 的 REQ-20261216-002 补用例后归零，并由 REQ-20261216-002 在其测试报告复验归零结果。本单规则实现按现状收口。

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-22T10:11:01.128Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261222-002 · 4e009828b769e7acee0d4e2c09d2abe35c4ca5c7 · `npm run lint` · 通过（退出码 0）
- 2026-12-22T10:11:06.294Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261222-002 · 4e009828b769e7acee0d4e2c09d2abe35c4ca5c7 · `node --test --test-name-pattern ^(?:valid：默认导入简写引用成员调用采信|valid：默认导入经 const 门面引用采信|invalid：默认导入仅存在性读取不算|invalid：非入口模块默认导入不采信|valid：动态导入命名空间成员调用采信|valid：装配函数中转的动态导入采信|invalid：getter 读取算证据方法未调用照报|valid：字面量数据属性读取采信|invalid：字面量数据属性未读取照报|invalid：容器成员不单列要求|valid：简写方法与 getter 组合采信|invalid：可调用成员只读不调用照报|valid：同一实现多公开名共享证据)$ scripts/tests/export/no-missing-exports-tests-evidence-test.mjs` · 通过（退出码 0）

````text
ok 1 - valid：默认导入简写引用成员调用采信
ok 2 - valid：默认导入经 const 门面引用采信
ok 3 - invalid：默认导入仅存在性读取不算
ok 4 - invalid：非入口模块默认导入不采信
ok 5 - invalid：getter 读取算证据方法未调用照报
ok 6 - valid：字面量数据属性读取采信
ok 7 - invalid：字面量数据属性未读取照报
ok 8 - invalid：容器成员不单列要求
ok 9 - valid：简写方法与 getter 组合采信
ok 10 - invalid：可调用成员只读不调用照报
ok 11 - valid：动态导入命名空间成员调用采信
ok 12 - valid：装配函数中转的动态导入采信
ok 13 - valid：同一实现多公开名共享证据
````

- 2026-12-22T10:11:06.500Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261222-002 · 4e009828b769e7acee0d4e2c09d2abe35c4ca5c7 · `node --test --test-name-pattern ^(?:valid：litenvi 身份旧守护名不判错名|valid：litenvi 身份统一命名对照不判错名|invalid：非 litenvi 身份旧守护名照报|invalid：litenvi 身份非守护名照报)$ scripts/tests/export/no-missing-exports-tests-naming-test.mjs` · 通过（退出码 0）

````text
ok 1 - valid：litenvi 身份旧守护名不判错名
ok 2 - valid：litenvi 身份统一命名对照不判错名
ok 3 - invalid：非 litenvi 身份旧守护名照报
ok 4 - invalid：litenvi 身份非守护名照报
````


## 合回后复验

依赖清单和锁文件无变更，无需安装。

- 2026-12-22T10:11:07.030Z · /Users/adichou/Documents/src/atb-eslint-plugin · b1f98ce24732be681b4f2e2dbe16e40af359c9ec · `node --test --test-name-pattern ^(?:valid：默认导入简写引用成员调用采信|valid：默认导入经 const 门面引用采信|invalid：默认导入仅存在性读取不算|invalid：非入口模块默认导入不采信|valid：动态导入命名空间成员调用采信|valid：装配函数中转的动态导入采信|invalid：getter 读取算证据方法未调用照报|valid：字面量数据属性读取采信|invalid：字面量数据属性未读取照报|invalid：容器成员不单列要求|valid：简写方法与 getter 组合采信|invalid：可调用成员只读不调用照报|valid：同一实现多公开名共享证据)$ scripts/tests/export/no-missing-exports-tests-evidence-test.mjs` · 通过（退出码 0）

````text
ok 1 - valid：默认导入简写引用成员调用采信
ok 2 - valid：默认导入经 const 门面引用采信
ok 3 - invalid：默认导入仅存在性读取不算
ok 4 - invalid：非入口模块默认导入不采信
ok 5 - invalid：getter 读取算证据方法未调用照报
ok 6 - valid：字面量数据属性读取采信
ok 7 - invalid：字面量数据属性未读取照报
ok 8 - invalid：容器成员不单列要求
ok 9 - valid：简写方法与 getter 组合采信
ok 10 - invalid：可调用成员只读不调用照报
ok 11 - valid：动态导入命名空间成员调用采信
ok 12 - valid：装配函数中转的动态导入采信
ok 13 - valid：同一实现多公开名共享证据
````

- 2026-12-22T10:11:07.299Z · /Users/adichou/Documents/src/atb-eslint-plugin · b1f98ce24732be681b4f2e2dbe16e40af359c9ec · `node --test --test-name-pattern ^(?:valid：litenvi 身份旧守护名不判错名|valid：litenvi 身份统一命名对照不判错名|invalid：非 litenvi 身份旧守护名照报|invalid：litenvi 身份非守护名照报)$ scripts/tests/export/no-missing-exports-tests-naming-test.mjs` · 通过（退出码 0）

````text
ok 1 - valid：litenvi 身份旧守护名不判错名
ok 2 - valid：litenvi 身份统一命名对照不判错名
ok 3 - invalid：非 litenvi 身份旧守护名照报
ok 4 - invalid：litenvi 身份非守护名照报
````


完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/REQ-20261222-002/1797934261037-c5d7f211`。
