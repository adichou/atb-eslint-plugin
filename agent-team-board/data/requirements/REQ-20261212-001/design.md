# 设计 — REQ-20261212-001 检查 npm 包的每个公开方法是否有测试用例

> 由 Agent 在 /dev 开发前补充，人可随时批注。开发轮按实际实现修订。

## 背景

现有检查从用例出发确认它走了公开入口（no-undeclared-entry-in-test 的 export 分区）；新增导出路径或公开方法后，没有用例使用也能通过检查。本单新增反向守护规则 `atb/no-missing-exports-tests`：从清单 exports 出发枚举公开入口与对外方法，逐一核对是否有实际调用的测试证据。

## 方案

（技术选型、接口设计、影响面）

- **实现**：`scripts/rules/no-missing-exports-tests.mjs`（规则）+ `scripts/lib/exports-test-analysis.mjs`（共享分析：入口枚举、成员识别、证据核对）。锚点沿用家族口径——包根 `eslint.config.mjs` 的 Program 节点（挂在可选 parser 上的规则未接线时会静默失效，违背 fail-loud），报告落在锚点 Program 上；选项 `{ testDir, packageJsonPath }` 与 no-missing-config-tests 同名同语义，绝对路径传入即抛。
- **入口枚举**：显式子路径逐个登记；通配模式从目标模板逐文件匹配真实文件、提取通配捕获后反推清单子路径（子路径树与文件树可能不同）；条件导出取 node/node-addons/import/require/default 各条件可解析目标的并集，null 分支跳过。命名约定锚 `base` 取入口文件名去扩展名（显式子路径按子路径自身，`.` 回退目标文件名）。
- **成员识别**：解析入口目标文件 AST（经 context parser，不执行模块）：命名函数导出、默认导出函数、默认导出对象深度 1 的字面键函数成员、公开类（ClassDeclaration/ClassExpression）字面键实例与静态方法；包内重导出（`export { x } from`、`export * as ns`）追踪到真实实现；CJS 顶层 `module.exports` / `exports.<name>` 静态赋值同口径。
- **证据核对**：只采纳 `<testDir>/export/` 内 `<base>-<后缀>-tests.mjs`（后缀非空）的覆盖文件，递归定位；只进入 node:test 注册的用例（skip/todo 不算）与其实际调用的本地及跨文件辅助函数（复用 `i_resolveTestModule` 解析说明符，按调用实参绑定形参）；登记被调用的实现节点与方法名。仅导入、只读成员、注释提及、清单断言不构成证据；同一实现的多个公开名共享证据，不同入口各自按自己的约定文件核对。
- **诊断**：`missingExportsMethod`（子路径 + 方法名，逐方法报告）、`unresolvableEntry`（目标缺失/通配无法展开）、`unresolvableMembers`（export *、未知展开、计算键、解析失败、分析超预算）——可定位提示供维护者核对，不静默放过。
- **开源选型（REQ-20260909-015）**：无合适开源库——「清单公开面 ↔ 测试调用证据」的静态核对是 ESLint 自定义规则，属本包本体能力；复用既有依赖（eslint 官方 API、litenvi-node lite-fs、本包 lib 的 `i_resolveTestModule`/`i_projectRootOf`），未新增依赖，不涉及 licenses.md。

**接线决策（与工厂默认启用的取舍）**：规则已注册进 `scripts/plugin.mjs`（规则表 + 具名导出），但**不随配置工厂默认启用**。原因：本仓自身按该规则核对的现有证据形态不满足新约定——现有 33 条规则行为测试全部基于 RuleTester（静态上不是对 `create` 的直接调用），且既有测试文件命名为 `<名>.test.mjs`（不符合 `<入口名>-<后缀>-tests.mjs`）；这些文件已被看板各条目 code-ref 登记引用，本单不得重命名迁移。命名格式的仓内迁移与 config 守护的统一由兄弟条目（REQ-20261212-002 bin、REQ-20261212-003 config 命名迁移）承接后再统一评估默认启用。本单完成「接入时须同步验证 ESLint 和 npm 测试发现能识别新文件名」：npm test glob 增加 `scripts/tests/**/*-tests.mjs`，并新增 `scripts/tests/export/config-factory-tests.mjs`（`./config.mjs` 入口的真实覆盖用例，实际调用 createConfig）作为约定样板，经真实 ESLint lint 与 npm test 执行验证。

## 风险与边界

- 静态证据宁可漏证不虚证：参数中转的模块对象、运行时构造成员、嵌套遮蔽等不猜测；`export *` 等无法枚举形态以提示落地，由维护者核对。
- 方法名共享证据的口径（按名或按实现节点命中即算覆盖）对同名异实现的极端形态可能偏宽，属静态检查既定边界，README 静态边界如实声明。
- npm test 脚本扩展后，`*.test.mjs` 与 `*-tests.mjs` 两族文件并存（互不重叠），既有用例不受影响；全量 1277 例验证通过。
- 规则默认未启用时对存量消费项目零影响；手动接入的项目若入口方法缺覆盖会逐步补齐，报告口径已指明子路径与方法名。
