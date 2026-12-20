# REQ-20261213-001 新增规则：检测代码读写的未声明环境变量

- 状态：submitted（待人工接受）
- 创建：2026-12-13T14:33:19.912Z

## 描述

## 背景与痛点

本包对两类对象已经要求「先声明再使用」：依赖必须写在 package.json（`atb/no-undeclared-dependencies-imports`），测试入口必须由 package.json 的 bin、exports 或已登记配置声明（`atb/no-undeclared-entry-in-test`）。环境变量没有对应的检查：任何受管代码都可以读写一个新的 `process.env.X`，lint 不会有任何提示。

例如 agent-team-board 的 `ATB_BODY_LIMIT_BYTES` 是 2026-12-10 随 REQ-20261208-006 加入的测试旋钮，由生产代码在模块加载时读取。目前没有检查能提示「这里新增了一个环境变量」。

本单让环境变量也做到「先声明再使用」：项目登记允许使用的环境变量清单，代码读写的变量名不在清单里就报错。目的是环境变量不能私自增加，要加必须先登记。

## 规格

1. 新增一条规则（规则名待定，可沿用 `no-undeclared-…` 的命名），检查全部受管代码（生产、工具、测试）。读取和赋值都算使用，例如 `process.env.X`、`process.env['X']`、`process.env.X = …`。
2. 变量名不在声明清单内时报告 error，消息写明变量名；已声明的变量名不报告。
3. 声明清单的来源与形式留给分析阶段确定，要求随项目进版本控制，不放在看板的运行数据里。
4. 变量名无法静态确定的写法如何处理，留给分析阶段确定，并在 README 的静态边界里如实声明；检查只读源码与配置，不执行受检代码。真实接入方里已有这类写法，例如 agent-team-board 的 `process.env[常量]`、用 `Object.entries(process.env)` 遍历、把 `process.env` 整体作为参数传递。
5. 在 `scripts/plugin.mjs` 登记规则，严重级别为 `error`。启用方式待确认：由项目在自己的 `eslint.config.mjs` 显式接线（同 `no-business-imports-in-lib`），或由配置工厂默认启用（现有接入方升级后须先声明既有环境变量才能通过 lint）。
6. 同步 README 的规则一览与配置键说明。

## 验收标准

- [ ] 受管代码读写未声明的环境变量时，lint 报 error，消息包含变量名。
- [ ] 读写已声明的环境变量不报告。
- [ ] 把变量名加入声明清单后，同一处代码不再报告。
- [ ] 规则有真实 ESLint（RuleTester 或 Linter）的行为测试，覆盖违规场景和应放行的相邻场景；配置工厂测试覆盖启用范围与严重级别。
- [ ] README 的规则一览、配置键说明与静态边界与实现一致。
- [ ] `npm test` 通过；现有规则的 ID、选项与公开导出不变。
