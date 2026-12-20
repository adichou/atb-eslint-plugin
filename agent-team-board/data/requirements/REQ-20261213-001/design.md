# 设计 — REQ-20261213-001 新增规则：检测代码读写的未声明环境变量

> 由 Agent 在 /dev 开发前补充，人可随时批注。

## 背景

环境变量是目前唯一没有「先声明再使用」检查的配置通道（依赖与测试入口已有两条 undeclared 规则）。本单新增第三条同族规则：项目在 package.json 登记允许使用的变量清单，代码读写清单外的变量名即报 error。分析与用例已按 v2 流程完成（红灯用例见 test-cases.md），本设计记录实现要点。

## 方案

（技术选型、接口设计、影响面）

- **规则文件**：`scripts/rules/no-undeclared-env-vars.mjs`，默认导出规则对象；`scripts/plugin.mjs` 登记键 `'no-undeclared-env-vars'` 并加入具名导出，形态与 `no-undeclared-dependencies-imports` 一致（meta.type: 'problem'、docs.description、messages、schema）。规则无选项（schema: `[]`），清单不经规则选项传入。
- **锚定与清单读取**：受检文件经 `i_projectRootOf(filename)` 向上找最近 package.json（不落在任何包内的文件不受检，与依赖规则同口径）；用 `lite-fs` 的 `readFileSync` 读清单字段 `atb.envVars`，进程级缓存按项目根缓存清单（独立缓存 Map，如 `globalThis.__atbEnvListCache`，勿复用依赖规则的 `__atbManifestCache` 以免耦合其缓存形态）；清单缺失或 `atb` 字段缺失按空清单处理，读到但形态非法（非数组、含非字符串项）在 `create()` 内抛 `TypeError`，消息点名 `atb.envVars`。
- **AST 判定**（`create(context)` 返回访问器）：
  - `MemberExpression`：`object` 为 `process`（Identifier 且当前作用域链无 `process` 本地绑定，用 `sourceCode.getScope(node).scope 通过 scope.set.has('process')` 判遮蔽）且 `property` 为 Identifier（取 `.name`）或字符串字面量（取 `.value`）→ 得到变量名；`property` 为计算键时用 `i_evaluateStaticString(node.property, sourceCode, filename)` 解析，`resolved` 才判定。读、写同一口报告（该节点无论出现在读位置还是赋值左侧都算使用）。
  - `AssignmentExpression` / 复合与逻辑赋值：左侧即上述 MemberExpression，同一节点已覆盖，无需单独访问器。
  - `ObjectPattern`（VariableDeclarator 与 AssignmentExpression 的解构）：`init` 为 `process.env` 链时，逐 `Property` 取 `key` 的 Identifier 名或字面量值判定；`RestElement` 不判定。
  - `UnaryExpression`（delete）：argument 为上述 MemberExpression，同口径判定。
  - 变量名解析失败（动态键、别名链 `globalThis.process`、`process.env` 整体读取/传递/展开/枚举）一律静默跳过——静态边界已在 README SPEC-05 声明。
- **报告**：`context.report({ node, messageId: 'undeclaredEnvVar', data: { name } })`，消息包含变量名；同一节点只报一次。
- **工厂接线（启用方式经人工确认采用方案 A，README SPEC-03）**：在 `config.mjs` 的 `f_familyBlocks` 内依赖三级链块之后新增一个规则块，JS 与 TS 家族各接线 `'atb/no-undeclared-env-vars': 'error'`。
- **本仓自接入**：package.json 增 `"atb": { "envVars": ["ATB_DEBUG_CLEANUP"] }`（`scripts/lib/test-case-lifecycle.mjs` 在用）；工厂默认启用后本仓 `eslint.config.mjs` 无需追加规则块。`package.test.mjs` 守护关键字段为 name/exports，新增 `atb` 字段不触发其断言，无需改守护用例。

**开源选型（REQ-20260909-015）**：动手自研前先评估是否有成熟、维护中的开源库，优先复用——以依赖方式引入
（Node/Web 项目走 npm，Apple 平台走 SPM / CocoaPods），禁止复制开源库源码进项目仓库；仅当库无包分发渠道
且确需使用时才允许 vendor（内嵌源码），须在 licenses.md 标注复制范围与原因。License 只用开源友好白名单：
MIT / Apache-2.0 / BSD-2-Clause / BSD-3-Clause / ISC / 0BSD / Unlicense；GPL / LGPL / AGPL / SSPL 等
强传染许可及 License 不明的库禁止引入。自研须写明理由（三选一）：引用了哪些库 / 无合适库的原因 /
引入成本高于自研的原因。引入开源库须在条目目录维护 licenses.md（库名 / 版本 / 引入方式 / License / 仓库地址），
未使用开源库的条目不创建该文件。

本轮自研理由：这是本包规则集的固有职责（「先声明再使用」undeclared 家族第三条），依赖解析、静态字符串求值、项目根锚定均复用既有 lib 能力，无 npm 上可复用的等价规则与本项目口径一致（如 eslint-plugin-no-env-vars 之类均未维护或口径不符）。

## 风险与边界

- **迁移影响（方案 A）**：接入方升级即须登记既有变量，否则 lint 变红。README「本版变化」给出迁移步骤（搜 `process.env` → 逐名登记 → 再升级）。误登记成本低（多登一两个名字只是放宽白名单）。
- **静态边界（漏检面）**：动态键、整对象遍历、别名链不报——README SPEC-05 如实声明；不把边界当放行许可，评审口径同步写进 README。
- **误报面**：`process` 局部遮蔽（影子对象）跳过，不误报测试夹具里常见的假 process；TS 家族共用同一 AST 形态，typescript-eslint 解析器产出的 MemberExpression/ObjectPattern 与 JS 一致，无需分支。
- **既有用例影响**：核查结论为零破坏——工厂相关既有断言均按规则点查（`f_ruleBlock(config, '<id>')` 点查或 `some()`），无规则总数/穷举断言；零诊断夹具（`deepEqual(messages, [])`）不含环境变量读写；唯一含 `process.env` 的既有夹具（config-typescript-tests 进程恢复用例）断言为 `some(...globalStateLeak...)`，工厂默认接线带来的额外诊断不影响其断言。明细见 test-cases.md 用例统计的影响说明。
