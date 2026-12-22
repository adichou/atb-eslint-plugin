# 设计 — REQ-20261222-002 exports 守护遗留三缺口：ESM 默认导入采信、只读成员读取算证据、native-reference 守护名豁免

> 由 Agent 在 /dev 开发前补充，人可随时批注。

## 背景

下游 litenvi-node 停放工作区（REQ-20261216-002，HEAD 2431e9c）对本仓 dev@7aa63d8 仍有 33 条 `no-missing-exports-tests` 诊断。开发阶段用本仓规则实现直接对下游工作区复跑复现了 33 条（1 条 exportsTestNaming + 32 条 missingExportsMethod），并逐项定位了证据形态（与条目 README 的归因有出入，见「实施记录」）。

## 方案

（技术选型、接口设计、影响面）

- 不引入任何新开源库，全部在本仓既有静态分析实现内修改（自研理由：无现成库提供「npm exports 入口 × 测试调用证据」的静态核对能力，本仓已有一套；引入成本高于延续自研）。未使用开源库，licenses.md 不创建。
- 改动文件：`scripts/lib/exports-test-analysis.mjs`（成员识别与证据核对）、`scripts/rules/no-missing-exports-tests.mjs`（证据匹配与命名豁免）、`scripts/lib/test-module-exceptions.mjs`（包身份校验与守护名识别抽成单一来源谓词）。

**开源选型（REQ-20260909-015）**：动手自研前先评估是否有成熟、维护中的开源库，优先复用——以依赖方式引入
（Node/Web 项目走 npm，Apple 平台走 SPM / CocoaPods），禁止复制开源库源码进项目仓库；仅当库无包分发渠道
且确需使用时才允许 vendor（内嵌源码），须在 licenses.md 标注复制范围与原因。License 只用开源友好白名单：
MIT / Apache-2.0 / BSD-2-Clause / BSD-3-Clause / ISC / 0BSD / Unlicense；GPL / LGPL / AGPL / SSPL 等
强传染许可及 License 不明的库禁止引入。自研须写明理由（三选一）：引用了哪些库 / 无合适库的原因 /
引入成本高于自研的原因。引入开源库须在条目目录维护 licenses.md（库名 / 版本 / 引入方式 / License / 仓库地址），
未使用开源库的条目不创建该文件。

## 风险与边界

- 静态分析不执行受检模块；页面驱动链（`liteBrowser.t_clipboard.*`）与注入页面脚本字符串里的调用按既有口径不解析，宁可漏证不虚证。
- 只读数据属性按值形态限定为字面量与成员引用（对象/数组容器、new/调用表达式等不单列要求），避免规则要求面无界扩张（SC-08 锁定）。
- `f_INDEX` 把函数/类声明名改绑到所在作用域后，`export default 具名标识符` 形态首次成为需求，配套按 README「同一实现的多个公开名共享证据」口径补组名共享核对（SC-17 锁定）；本仓 lint 自检回归经此修正归零。

## 实施记录（2026-12-22，开发轮）

### 根因与三项规格实现

1. **SPEC-01（ESM 默认导入采信）**：实证定位的根因不在条目 README 归因的「第 432 行条件」（该条件对 ESM default 走的 else 分支本就按默认导出对象成员归属），而在 `f_indexModule` 的作用域索引——函数/类声明的名字被绑进函数**自身**作用域，外层引用（对象简写 `{ create }`、`export default facade` 的标识符链）解析为空。修复为声明名绑定到所在作用域（JS 语义）后，默认导入 → 默认导出对象 → 简写成员的调用全部采信。补充形态：动态导入命名空间（espree 解析为 `ImportExpression`）经 `await` 直取或经本地装配函数 `return import(spec).catch(...)` 中转后以「命名空间.成员」调用，与静态 `import * as ns` 同等采信（覆盖下游 lite-cmd-swift 的装配习惯）。
2. **SPEC-02（只读成员读取算证据）**：默认导出对象上的访问器（`get`）成员改为「可读」需求（此前 getter 函数被当可调用成员、只能靠调用取证），用例成员读取单独计入 `readNames`（写目标——赋值/自更新左侧——不算读取；子链仍按读取归类）；只读数据属性按值形态列为可读需求（字面量与成员引用；容器与不可解析形态维持不单列）。归属判定与调用证据同一套（命名空间/CJS 整包成员名即导出名）。
3. **SPEC-03（native-reference 守护名豁免）**：`test-module-exceptions.mjs` 抽出 `i_isLitenviNodeManifest`（清单 name/type/exports 形状同一套校验）与 `i_isNativeReferenceGuardName`（统一命名前缀 + 旧点分形态，与角色授权同一谓词）两个单一来源，`no-missing-exports-tests` 的命名校验按「litenvi-node 身份 && 守护名」放行；模块豁免侧行为不变，两处口径一致。
4. **共享证据修正**：作用域修复使 `export default createConfig` 的 default 需求首次被识别，暴露跨解析节点身份不可比导致「同实现多公开名」无法按节点共享——需求按同组公开名集合共享调用证据（README 既有口径）。

### 验证

- 红灯先行：17 例（9 红 + 8 护栏）登记于 test-cases.md，9 例红灯在实现前逐条断言失败，实现后全绿。
- 本仓自检：`npm run lint` 0 错误 0 警告（exit 0，工作区需先 `npm ci` 安装依赖——worktree 无本地 node_modules 时伴生依赖判定会误报 typescript，属环境因素）；`npm test` 全量 1539/1539（基线 1522 + 本单新增 17），既有用例无回归。
- 下游验证（AC-05）：用本仓规则实现直接 lint 下游停放工作区（复现探针，工作区 `.probe-tmp/downstream-lint.mjs`，临时文件不随收口提交）：**33 条 → 6 条**。剩余 6 条不属三项规格可修范围，见下节。

### 剩余 6 条诊断与 AC-05 的处置（人工已定案，2026-12-22 复工收口）

条目 README 的 33 条归因（26 默认导入 + 6 只读访问器 + 1 错名）经实证修正为：11 条默认导入（已修）、6 条只读访问器（已修）、1 条错名（已修）、**15 条实为其他证据形态**，其中 9 条已随实现顺带修掉（clipboard 的 t_mock/t_unmock/t_calls/t_reset 为直连调用、swift 4 条为动态导入命名空间），**剩 6 条**：

| 入口 | 成员 | 证据形态 | 静态可采信性 |
| --- | --- | --- | --- |
| ./lite-browser-clipboard.mjs | writeText、readText | 调用只存在于两处：注入页面的生产脚本字符串（模板串内 `clipboard.writeText(...)`）与页面驱动链 `liteBrowser.t_clipboard.t_writeText(...)` | 不可——驱动对象在 lite-browser.mjs 内，与 clipboard.mjs 的唯一静态联系是 `f_drive('t_clipboard', 'writeText', ...)` 的字符串实参 |
| ./lite-browser-clipboard.mjs | t_pendingWrites、t_releaseWrites | 仅页面驱动链 `liteBrowser.t_clipboard.t_pendingWrites(...)` 等 | 同上 |
| ./lite-browser-events.mjs | t_reset | 仅页面驱动链 `liteBrowser.t_events.t_reset(...)`（t_watch/t_calls/t_unwatch 有直连调用故已采信） | 同上 |
| ./lite-cmd-swift.mjs | t_commands | 下游 lite-cmd-swift-core-test.mjs 全文无任何 t_commands 调用（真缺用例） | 与规则无关，属下游用例缺口 |

上一轮曾按 hold 流程声明待人工决策（run-20261222-043），人工已作答并复工（决策留痕：`runtime/holds/decisions/REQ-20261222-002.md`）：

- **q1（剩余 5 条页面驱动链形态）**：下游补直连调用用例，规则证据口径**不放宽**，维持「宁可漏证不虚证」。lite-browser-clipboard 的 writeText、readText、t_pendingWrites、t_releaseWrites 与 lite-browser-events 的 t_reset 由下游 REQ-20261216-002 补直接调用的用例，页面驱动链既有用例保留不动。
- **q2（lite-cmd-swift 的 t_commands）**：属下游真缺用例，由下游 REQ-20261216-002 补一条直接调用的用例；AC-05 不修订。
- **收口口径**：AC-05 的「33 条降为 0」在本单合回时达不成是预期的，实测 33→6 如实写进 test-report；剩余 6 条归下游 REQ-20261216-002 补用例后归零并由其复验。本单规则实现按现状收口，不再改动。
