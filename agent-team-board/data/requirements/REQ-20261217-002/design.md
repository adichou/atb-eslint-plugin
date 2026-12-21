# 设计 — REQ-20261217-002 新增 lint 规则：禁止使用未登记的环境变量

> 由 Agent 在 /dev 开发前补充，人可随时批注。

## 背景

环境变量不经函数签名或模块接口，静态上只是一处成员访问，现有规则体系看不到；agent-team-board 的 BUG-20261217-005 里 AI 在生产代码新增读取 ATB_SERVE_BOOT_REAL_BUDGET_MS 全程无人察觉。本插件已有两条「登记制」规则先例（依赖三级清单、页面全局入口登记），本单把环境变量纳入同一登记制：按「变量名 + 用途说明」登记后才能读取。

## 方案

（技术选型、接口设计、影响面）

**开源选型（REQ-20260909-015）——自研，理由（无合适库）**：通用 ESLint 生态只有「禁用 process.env」类规则（一刀切禁止），不满足本单「登记 + 用途说明 + 项目级放行 + fail-loud 校验」的登记制语义；且需要与插件既有登记制规则族同口径集成（entries 选项形态、根配置识别 i_ROOT_CONFIGS、TS 包装解包与访问级别库复用）。未引入任何新依赖，未复制开源库源码，不创建 licenses.md。

实现面（全部在本仓库既有结构内）：

- 规则：`scripts/rules/no-unregistered-env-values.mjs` 新增，默认导出 meta + create。create 静态遍历 MemberExpression：按名读取（点访问、字符串字面量方括号键、无插值模板键、可选链、解构含默认值与重命名）逐名核对 entries，未登记报 `unregisteredEnvValue`；整体读取与展开（整体赋值、实参传递、对象展开、in 检查、带剩余成员解构）报 `wholeEnvRead`；动态键读取报 `unstaticEnvRead`；三类诊断互不混淆。TS 断言/非空/satisfies 包装逐层解包识别；本文件遮蔽 process 后不猜测绑定指向；根配置文件自身不受检（复用 i_ROOT_CONFIGS）；不声明 fixable。
- 工厂：`scripts/config.mjs` 新增 envEntries 选项（缺省 null 不接线），传数组即在 JS 与 TS 两个受管家族各以 error 接线并透传 { entries }，空数组同样接线。
- 注册面：`scripts/plugin.mjs` 注册规则，ID `atb/no-unregistered-env-values`。
- 文档：README / README_en 收录规则说明、登记方式与行内豁免口径；API-export / API-export_en 收录导出与选项说明。
- 用例：`scripts/tests/export/no-unregistered-env-values.test.mjs`（SC-01～SC-14，分析期登记的红灯用例）与 `scripts/tests/export/no-unregistered-env-values-create-tests.mjs`（SC-15，开发补充的出口覆盖证据）。

**合并基线说明**：上一轮实现完成后停放，重新认领同步 dev（合并提交 ee82b75，双方接线 envEntries 与 eslintDisableEntries 并存）；dev 上 REQ-20261216-001 统一启用出口覆盖检查后，本规则需补 create 实际调用证据文件，已按同口径新增 SC-15，未删改任何已确认用例。

## 风险与边界

- 写入与删除形态（process.env.X = y、delete）、经 import 'node:process' 引入的 process、globalThis.process、嵌套解构、process.env() 调用形态等静态边界外场景不做专项核对，出现真实案例再由属主定夺（详见 test-cases.md「未覆盖范围」）。
- 豁免理由文本不校验（与 ESLint 官方行内禁用机制同口径）；下游对行内禁用指令的集中管理由 agent-team-board 的 REQ-20261215-002 另行约束。
- 下游 agent-team-board 接入本规则时需自行登记该项目的环境变量清单；其 REQ-20261217-005（代码检视环境变量变更统计）从变更可见性角度与本规则互补。
