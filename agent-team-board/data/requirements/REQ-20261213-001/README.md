# REQ-20261213-001 新增规则：检测代码读写的未声明环境变量

- 状态：submitted（待人工接受）
- 创建：2026-12-13T14:33:19.912Z

## 背景

本包已经用两条规则落实「先声明再使用」：依赖必须写进 package.json（`atb/no-undeclared-dependencies-imports`），测试入口必须由 package.json 的 bin、exports 或已登记配置声明（`atb/no-undeclared-entry-in-test`）。环境变量还没有对应的检查：任何受管代码新增一个 `process.env.X` 的读写，lint 都不会有任何提示。

典型例子：agent-team-board 的 `ATB_BODY_LIMIT_BYTES` 是 2026-12-10 随 REQ-20261208-006 加入的测试旋钮，由生产代码在模块加载时读取。加入当时没有任何检查能提示「这里出现了一个新环境变量」，环境变量清单只存在于开发者的记忆里。

## 痛点

- 环境变量可以不经登记私自增加：代码直接读写一个新的 `process.env.X` 就能生效，评审和 lint 都拦不住，部署环境需要的变量清单容易悄悄漂移，上线才发现少了变量。
- 想知道「项目用到哪些环境变量」，只能全仓搜代码人工汇总，没有机器可核对的声明清单。
- 本单的目标：环境变量与依赖、测试入口一样做到「先声明再使用」——项目登记允许使用的变量清单，代码读写清单外的变量名就报 error；要加新变量，必须先登记。

## 规格

### 正常流程

**SPEC-01 使用形态与判定**：规则 `atb/no-undeclared-env-vars`（type: problem）检查全部受管代码——生产、工具与测试，JS（js/mjs/cjs）与 TS（ts/tsx）两个文件家族同参同判。凡可静态确定变量名的读取与写入都算使用，逐处报告：

- 点访问读取与写入：`process.env.X`、`process.env.X = v`（含 `+=` 等复合赋值与 `??=` 等逻辑赋值）；
- 方括号字面量：`process.env['X']`，读、写同口径；
- 可解析常量键：`process.env[KEY]`，`KEY` 为字符串字面量或可静态求值的常量绑定（与依赖规则解析动态导入说明符同一口径，复用 attributions 的静态字符串求值）；
- 解构读取：`const { X } = process.env` 及对应的赋值解构形态；
- 删除：`delete process.env.X`。

每处未声明使用报一条 error，消息包含变量名（messageId `undeclaredEnvVar`）。局部同名绑定（参数、变量、导入）遮蔽 `process` 时不检查——影子对象不是真实进程环境，不是豁免通道。检查只读受检源码与所属包清单，不执行受检代码。

**SPEC-02 声明清单**：清单放在所属包 package.json 的自定义字段 `atb.envVars`，形如 `"atb": { "envVars": ["ATB_BODY_LIMIT_BYTES"] }`，为字符串数组，逐名精确匹配；变量名在清单内即放行。锚定方式与依赖规则一致：受检文件向上找最近的 package.json 即所属包根，monorepo 各包按自身清单自查。清单缺失或没有 `atb` 字段视为空清单（任何使用都未声明）；清单存在但形态非法（非数组或含非字符串项）时，规则在装配时明确报错（抛错并点名 `atb.envVars` 的形态要求），不静默当作空清单。

选择 package.json 承载清单的理由：本包「先声明再使用」各声明面（依赖、bin、exports）都在 package.json，环境变量清单放同一处，随项目进版本控制、不落看板运行数据；monorepo 各包声明互不干扰；新增变量后修复动作是「往清单里加一个名字」，不改 lint 配置。

**SPEC-03 插件登记与工厂接线**：规则在 `scripts/plugin.mjs` 登记并具名导出，公开导出形态与既有规则一致；现有规则的 ID、选项与公开导出不变。启用方式已经人工确认（refine 挂起问题的作答），采用**配置工厂默认启用**：规则块加入 `config.mjs` 的家族规则序列，JS 与 TS 家族各接线 `'atb/no-undeclared-env-vars': 'error'`。备选的项目显式接线方案（同 `no-business-imports-in-lib`，工厂不默认启用，采用项目自行决定启用时机）已评估不采用——两条既有「先声明再使用」规则均为工厂默认，不默认启用约束不了不主动接线的项目；本仓 AGENTS.md 也有「需要默认启用的规则在 scripts/config.mjs 接入并使用 error」的约定。

工厂默认启用的迁移代价：现有接入方（agent-team-board、litenvi-node、本仓）升级后须先把既有环境变量登记进各自清单才能通过 lint，属一次性迁移，误登记成本低（多登一两个名字只是放宽白名单）。README「本版变化」写明迁移步骤（先搜全仓 `process.env` 逐名登记，再升级插件）。本仓自身随工厂默认自动生效，并在自身 package.json 登记在用变量（当前 `scripts/lib/test-case-lifecycle.mjs` 读取 `ATB_DEBUG_CLEANUP`）。

**SPEC-04 文档同步**：README 的规则一览补本规则行；配置键说明补 `atb.envVars`；静态边界一节如实声明 SPEC-05 列出的不检查形态；按工厂默认启用的方式补充接入示例，并在「本版变化」写明接入方升级迁移步骤（一次性把既有环境变量登记进各自 package.json 的 `atb.envVars`）。

### 异常流程与静态边界

**SPEC-05 静态边界（如实声明）**：以下形态变量名无法静态确定或并非对真实进程环境的直接命名访问，本版不报，README 静态边界如实写明：

- 动态键且不可解析：`process.env[变量]`、`process.env[函数调用结果]`；
- 整对象操作：`Object.keys(process.env)` / `Object.entries(process.env)` / `Object.values(process.env)`、展开 `{ ...process.env }`、把 `process.env` 整体作为实参传递、`for-in` 遍历；
- 别名链：`globalThis.process.env.X`、`global.process.env.X`，以及先把 `process.env`（或 `process`）存进局部变量再按别名访问；
- 经 `node:process` 等导入产生的本地 `process` 绑定（按遮蔽判定跳过；`node:process` 的导入本身已由 `atb/no-blacklist-module-imports` 禁止）。

这些形态是静态分析的如实边界，不是放行许可：整对象遍历与别名链在评审中仍应按「新增环境变量」对待。

### 验收条件

- [ ] 受管代码以 SPEC-01 各形态读写未声明的环境变量时，lint 报 error，消息包含变量名。
- [ ] 变量名在 `atb.envVars` 清单内时，同一处代码不再报告；把变量名加入清单后，原有报告消失。
- [ ] 清单缺失视为空清单；清单形态非法时规则明确报错，不静默放行。
- [ ] 规则有真实 ESLint（RuleTester 或 Linter）的行为测试，覆盖违规场景与应放行的相邻场景；配置工厂测试覆盖启用范围（JS 与 TS 家族）与严重级别。
- [ ] README 的规则一览、配置键说明与静态边界与实现一致。
- [ ] `npm test` 通过；现有规则的 ID、选项与公开导出不变；本仓自检 lint 通过（自身 package.json 登记 `ATB_DEBUG_CLEANUP`）。
