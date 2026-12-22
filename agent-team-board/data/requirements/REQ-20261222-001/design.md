# 设计 — REQ-20261222-001 原生模块豁免表去硬编码，exports 守护按访问级别区分 i_/t_/只读成员

> 由 Agent 在 /dev 开发前补充，人可随时批注。

## 背景

本仓两条规则内置了「litenvi-node 例外」：`no-blacklist-module-imports` 的原生模块豁免表把下游测试文件名写死为 REQ-20261214-003 统一命名之前的旧名（`lite-os.test.mjs`、`native-reference.test.mjs`），下游一改名豁免即失效；`no-missing-exports-tests` 把入口导出的所有成员一律当「公开方法」要求调用证据，而 `i_` 包内协作成员测试按纪律不得调用，永远无法合规取证。来源：litenvi-node REQ-20261216-002 待人工决策 q2（下游停放工作区 `1c7ddab` 对本仓源码 `4021925` 实测 494 例中相关 98 例：exports 缺证据 97、`node:os` 误报 1）。

## 方案

（技术选型、接口设计、影响面）

**开源选型（REQ-20260909-015）**：本单为既有规则的行为调整，全部改动在本仓两个既有 lib 模块、两条规则的注释面与文档内，无新增外部依赖，不涉及开源库引入（无须 licenses.md）。

### SPEC-01 豁免表按「文件角色 + 命名约定」识别测试文件

- `scripts/lib/test-module-exceptions.mjs`：`f_LITENVI` 表删去两行测试文件精确路径（`scripts/tests/export/lite-os.test.mjs`、`scripts/tests/export/native-reference.test.mjs`），生产文件七行原样保留；新增 `f_LITENVI_TEST_ROLES` 角色表（`lite-os` → `['node:os']`，`native-reference` → 既有五模块集合）。
- 识别逻辑：`i_repoRelative` 相对路径位于包内缺省 export 分区（`scripts/tests/export/`）时，取分区后的文件名经 naming-conventions 的 `i_isCoverTestName(文件名, 角色名)` 判定——统一命名 `<前缀>-<非空后缀>-test.<ext>` 且前缀等于角色名才命中。命名判定与覆盖测试约定单一来源同源（REQ-20261214-003），旧 `-tests.` / `.test.` 形态与空后缀段天然不命中。
- 原生对照的旧形态保留：`lite-os` 按规格只认统一命名（旧点分形态判错名、不豁免，SC-07 锁定）；`native-reference` 在统一命名之外同时认旧守护名 `native-reference.test.<ext>`。原因：`no-undeclared-entry-in-test` 按既有测试文件身份（`.test.`/`-tests.` 两类，`-test.` 新形态暂不纳入逐例检查，REQ-20261214-003 的范围决定）识别测试文件，本仓既有入口纪律用例以 `native-reference.test.mjs` 作夹具验证原生对照放行——若原生对照只认统一命名，这些用例无论怎么改名都无法同时满足「被入口规则当测试文件」与「被角色识别为原生对照」，只能废掉断言（不允许）。旧形态并行让既有用例与下游现状（未改名）都不受影响，下游改名后统一命名自动接管。
- `i_builtinModuleAllows` 的包身份校验（`name` / `type` / `exports` 三要素）对角色条目同样生效，保持不变；越界软链接（`i_repoRelative` 返回 null）显式放行拒绝。共享消费方 `no-undeclared-entry-in-test`（原生对照文件识别）与 `test-case-lifecycle`（node:fs 授权跳过）随之按角色生效，无单独改动。
- 不开放项目级例外配置（与规则既有承诺一致，人工已定案）。

### SPEC-02 exports 守护按访问级别区分成员

- `scripts/lib/exports-test-analysis.mjs` 的 `i_entryMembers` 在成员去重后按 naming-conventions 的 `i_accessLevelOf(名字)` 过滤：仅保留「公开」与 `t_` 两级作为证据要求；`i_`（包内协作，测试不得调用）与 `f_`（越级导出，归 `no-wrong-access-level` 管）不再列入 requirements——不要求证据也不报错。
- 过滤放在 lib 层（成员识别出口处），规则层 `no-missing-exports-tests` 不改核对逻辑，只同步头注释与 meta 描述；unresolvable 提示（export *、未知展开、计算键等）不受影响，仍照常给出。
- 无前缀成员与 `t_` 成员的证据口径不变：实际调用（直接调用或经用例实际调用的 helper）。

### SPEC-03 核实结论（本条已移除，未实施）

按已定案口径开发时先核实下游。核实对象：litenvi-node 停放工作区 `/Users/adichou/Documents/src/litenvi-node-worktrees/REQ-20261216-002`（commit `1c7ddab`，即本单 README 背景里 494 例实测数据的来源），只读查看、未改动该仓库任何文件。

- 核实过程：① 读取看板运行时存放的下游合回失败日志（`runtime/workspaces/REQ-20261216-002.json` 的 errorFull，与本单 README 引用的 494 例同源），列出报 `t_` 缺证据的成员（日志截断前可见 26 条：lite-browser-clipboard 的 t_mock/t_unmock/t_calls/t_reset/t_pendingWrites/t_releaseWrites、lite-browser-events 的 t_watch/t_unwatch/t_calls/t_reset、lite-browser 的 t_open/t_page/t_context/t_close、lite-cmd-swift 的 t_commands/t_install/t_calls/t_passOutput/t_failOutput、lite-server 的 t_port/t_requests/t_resetRequests、lite-timer 的 t_mock/t_unmock/t_advanceMs/t_pendingCount）；② 对工作区全 scripts 树做访问器形态检索。
- 形态核对结果：日志点名的 `t_` 成员在源码中全部为可调用形态——`export function t_xxx() { … }`（如 `scripts/lite-timer.mjs:117` 的 `t_pendingCount`、`scripts/lite-browser-clipboard.mjs:96` 的 `t_calls`）或对象字面量方法简写（如 `scripts/lite-server.mjs:361` 的 `t_port`、`:372` 的 `t_requests`）。全树检索访问器定义（`grep -rn "get " scripts/ --include="*.mjs"` 过滤 getter 形态）仅命中 `scripts/lite-process.mjs` 的 7 处定义、6 个无前缀公开成员（`argv`、`env`、`pid`、`platform`、`version`、`execPath`）；整个 scripts 树没有任何 `t_` / `i_` 成员是 `get` 访问器。
- 结论：下游报出的 `t_` 缺证据里**不存在** get 访问器形态，按已定案口径本条从本单移除；README 痛点 3「只读访问器被当成方法」属下游停放报告的未核实描述，实测不成立。下游 `lite-process` 的无前缀访问器成员仍按 SPEC-02「无前缀成员要求证据」的现行口径处理（本轮不改，下游按现行口径补用例或由下游单处理）。

### SPEC-04 文档同步

README「公开方法覆盖守护」节（新增「按访问级别区分成员」段）、「原生环境能力统一入口」节与 no-undeclared-entry-in-test 规则表行、FEATURES 规则表两行、CHANGELOG 未发布节（新增「修正」三条），以及各自英文变体，写明访问级别区分口径与 litenvi-node 测试文件例外的角色识别方式（含原生对照旧守护名并行）。

## 风险与边界

- 旧点分命名的 lite-os 文件自本版起不再获豁免（`lite-os.test.mjs` 照报）——规格明确 lite-os 只认统一命名，这是规格方向不是回归；原生对照旧守护名 `native-reference.test.mjs` 保留授权，下游改名归 litenvi-node REQ-20261216-002 重启收口时处理。
- 本仓自身的 `no-blacklist-module-imports-core-test.mjs` 三行夹具随规格改为统一命名（断言不变，影响已在 test-cases.md「既有用例影响」列明）；`no-undeclared-entry-in-test-required-test.mjs` 未修订（夹具保持旧守护名，既有预期全部不变）。
- `no-undeclared-entry-in-test` 与 `test-case-lifecycle` 共享同一判定函数，行为随角色表联动；两处消费方无独立逻辑改动。
- `i_` / `f_` 成员不再出现在缺证据报告里：若有项目曾借本规则观察 `i_` 覆盖缺口，需改用访问级别规则与评审（规格已定案）。
- AC-05（下游改名后 0 例）依赖下游工作区按新命名改名，改名归下游 REQ-20261216-002，本单如实记录「未执行，归下游收口时验证」。
- 新测试文件名后缀段不能含连字符（统一命名按主干最后一个连字符切分前缀与后缀）：`no-missing-exports-tests-members-test.mjs` 初稿曾用 `access-level` 后缀被本仓 lint 命名校验拦下，已改名。

## 实施记录（2026-12-22）

- 认领：`atb claim REQ-20261222-001 --by zcode-exception-by-prefix`（首次与后续 8 次尝试被项目实施互斥拦截——REQ-20261221-002 正在实施；等待期间完成 SPEC-03 只读核实与用例/实现草稿，第 9 次尝试认领成功）。工作区：`/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261222-001`。
- 跑红（实现前，新用例先登记后执行）：`node --test scripts/tests/export/no-blacklist-module-imports-exception-test.mjs scripts/tests/export/no-missing-exports-tests-members-test.mjs` → tests 15 / pass 7 / fail 8，失败恰为登记的 8 例红灯（SC-01/02/05/07/11/12/14/15），7 例护栏全绿，全部为断言失败、无加载错误。
- 实现：`scripts/lib/test-module-exceptions.mjs`（豁免表拆生产精确路径与测试角色表，`i_isCoverTestName` 前缀判定，原生对照旧守护名并行，`i_repoRelative` null 守护）；`scripts/lib/exports-test-analysis.mjs`（`i_entryMembers` 按 `i_accessLevelOf` 过滤，仅留「公开」与 `t_`）；`scripts/rules/no-missing-exports-tests.mjs`（头注释与 meta 描述同步口径）；`scripts/tests/export/no-blacklist-module-imports-core-test.mjs`（3 行夹具改统一命名，断言不变）。
- 跑绿：同上 8 份文件合计 tests 178 / pass 178 / fail 0；`npm run lint` 0 错误 0 警告；`npm test` 全量 tests 1520 / pass 1520 / fail 0（基线 1505 + 本单新增 15）。
- 文档：README / FEATURES / CHANGELOG 中英文 6 份根文档与条目 README（SPEC-03 移除记录）、本 design、test-cases.md（15 例登记 + 既有用例影响 + 两轮执行记录）同步。
