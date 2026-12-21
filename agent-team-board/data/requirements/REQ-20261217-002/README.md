# REQ-20261217-002 新增 lint 规则：禁止使用未登记的环境变量（atb/no-unregistered-env-values）

<!-- atb:root-docs README.md README_en.md FEATURES.md FEATURES_en.md API-export.md API-export_en.md -->

- 状态：submitted（待人工接受）
- 创建：2026-12-17T02:00:52.103Z

## 描述

背景：项目里的环境变量没有统一管理，任何人都可以在代码里新增一个环境变量而不留任何记录。实例：agent-team-board 仓库的 BUG-20261217-005 为了让测试通过，在生产代码里新增了 ATB_SERVE_BOOT_REAL_BUDGET_MS，从 AI 分析到自动合回全程无人察觉。

目标：环境变量必须先登记才能在代码里使用，把项目的环境变量管理起来。

规则名：atb/no-unregistered-env-values（分析定名，2026-12-21）：环境变量按「变量名 + 用途说明」登记后才能读取，未登记读取与无法核对变量名的整体读取分别给出可操作诊断。

要求：
1. 新增一条 atb/ 前缀的规则（规则名分析时确定）：环境变量登记清单直接写在 eslint.config.mjs 的该规则配置项里（已定，2026-12-17），每个登记项至少有变量名、用途说明。
2. 代码里每处读取环境变量的地方，变量名必须在清单内，否则报错，报错信息写明「变量名未登记，请先加入清单」并给出文件位置。
3. 识别范围：process.env.X、process.env['X']（字符串键）、从 process.env 解构取值、把 process.env 整体读取或展开。
4. 整体读取拿不到具体变量名时（已定）：直接报错，要求改写成按变量名读取；确需整体读取的位置用行内豁免并写明理由。
5. 测试代码与生产代码统一检查，不设排除配置（已定）。登记清单所在的配置文件自身、文档类文件不检查。
6. 规则可配置 severity；不要求自动修复。
7. 配套用例、README 与 API 文档中英文同步。

关联：agent-team-board 仓库的代码检视环境变量变更统计（REQ-20261217-005）是同一件事的另一道防线：lint 管使用时必须登记，代码检视管变更时被人看见。

## 背景

- 环境变量是进程运行配置的统一入口（监听端口、功能开关、启动预算等都经它进入代码），本生态项目普遍以 `process.env.*` 读取运行配置；它不经任何函数签名或模块接口，静态上只体现为一处成员访问，现有规则体系完全看不到。
- 本插件已有两条「登记制」规则先例：依赖按 package.json 三级清单核对（atb/no-undeclared-dependencies-imports），页面全局入口按 entries 清单登记（atb/no-unregistered-browser-global-export，REQ-20261217-001）。环境变量是配置面的最后一块空白：没有任何清单，也没有任何规则核对。
- 事故输入（用户确认）：agent-team-board 的 BUG-20261217-005 中，AI 为了让测试通过在生产代码里新增读取 ATB_SERVE_BOOT_REAL_BUDGET_MS，从 AI 分析到自动合回全程无人察觉——环境变量是 AI 开发最顺手、也最隐蔽的配置引入通道。
- 下游 agent-team-board 的 REQ-20261217-005（代码检视环境变量变更统计）从「变更被人看见」的角度防线互补；本单从「使用必须登记」的角度把检查前移到 lint。

## 痛点

- 无统一清单：项目用了哪些环境变量、在哪些文件用到、用途与缺省行为是什么，没有任何记录；排查配置问题只能全仓 grep，且搜不全（动态键、解构、整体透传都容易漏）。
- 使用不设防：任何代码——包括 AI 生成代码——都可以随时读取一个新环境变量，分析、评审、合回各环节都不会被拦截；BUG-20261217-005 的事故正是从这条路进入生产。
- 合法与意外无法区分：项目确有正当的环境变量用法，但缺少「登记 + 用途说明」机制时，无法把正当用法与暗道区分开，也就没法对「新增使用」做有意义的检查。
- 豁免无痕迹：确实需要把 process.env 当整体透传的位置（如把环境透传给子进程）没有任何说明理由的出口，这类位置与随意整体读取无法区分。

## 规格

- SPEC-01 受检面与统一检查：新增规则 atb/no-unregistered-env-values 检查项目受管 JS 与 TS 源码（js/mjs/cjs 与 ts/tsx 两家族）；测试代码与生产代码统一检查，规则不提供任何排除配置（无忽略清单、无目录豁免选项）；登记清单所在的根配置文件 eslint.config.mjs / eslint.config.ts 自身不受检（与插件既有根配置内置识别 i_ROOT_CONFIGS 同一口径）；文档类文件（Markdown 等）本就不在受管面，自然不检查。
- SPEC-02 按名读取形态：凡静态可确定变量名的 process.env 访问与解构都按该变量名核对登记——点访问 process.env.X、字符串字面量方括号键 process.env['X']、无插值模板键、可选链 process.env?.X、从 process.env 解构取值（含默认值与重命名，逐名核对）；同一变量多处读取逐处报告。
- SPEC-03 整体读取与展开：把 process.env 当整体使用的读取——整体赋值（const env = process.env）、作为实参传递、对象展开（{ ...process.env }）、in 存在性检查、带剩余成员（...rest）的解构（整条按整体读取报一次，不逐名核对也不叠加未登记诊断）——报 wholeEnvRead，消息说明整体读取无法核对具体变量名，指引改写为按变量名逐个读取并登记，并说明确需整体读取时的行内豁免口径。
- SPEC-04 动态键读取：变量名无法静态确定的读取（let 变量、函数形参等动态键的方括号访问）报 unstaticEnvRead，消息说明变量名无法静态确定，指引改为字面量键读取并登记，或登记可静态确定的精确变量名；与未登记诊断不混淆。
- SPEC-05 未登记诊断内容与定位：未登记变量名的读取报 unregisteredEnvValue，消息包含变量名与固定话术「未登记，请先加入清单」，并给出登记指引（在规则配置 entries 清单按 { name, description } 登记变量名与用途说明）；诊断定位在读取处（文件、行、列由 ESLint 报告机制自带）。
- SPEC-06 登记与放行：登记清单在规则选项 entries，项目级生效（不绑定文件，任一文件读已登记变量都放行），每项含变量名（name，必填非空字符串）与用途说明（description，必填非空字符串）；缺任一字段、或重复登记同一变量名，都以明确的选项校验错误拒绝装配（fail-loud，不留半套登记面）；已登记变量名精确匹配（区分大小写）放行，大小写不同的名字视为未登记照报。
- SPEC-07 整体读取的行内豁免：确需整体读取的位置用 ESLint 官方行内禁用机制豁免——eslint-disable-next-line atb/no-unregistered-env-values 并在指令说明（-- 后）写明理由；豁免逐位置生效，不波及未豁免位置。豁免理由文本属于人工评审约定，本规则不校验说明文本（与官方行内配置机制保持一致，不另造理由校验；下游 agent-team-board 对行内禁用指令的集中管理由其 REQ-20261215-002 另行约束）。
- SPEC-08 相邻场景不误判：本文件的局部变量或函数形参遮蔽 process 名字后的一切访问不检查（静态边界，不猜测绑定指向）；普通对象的 env 属性成员访问（如 payload.env.X）不检查；不含环境变量读取的代码不报告。
- SPEC-09 severity 与自动修复：规则 severity 按标准 ESLint 配置可调（error / warn，warn 时诊断 severity 为 1）；本单不要求自动修复，规则不声明 fixable。
- SPEC-10 配置工厂接线：createConfig 新增 envEntries 选项（登记清单，缺省 null，不接线）；传入数组即在 JS 与 TS 两个受管家族各以 error 接线本规则并透传 { entries }（JS 家族覆盖 js/mjs/cjs，TS 家族覆盖 ts/tsx）；空数组同样接线（语义为「本项目不使用环境变量」，任何读取都报）；未配置 envEntries 时本规则不接线，下游项目升级不受影响；规则在插件注册面（plugin.rules）可用，规则 ID 为 atb/no-unregistered-env-values。
- SPEC-11 文档中英文同步：README.md 与 README_en.md 收录规则说明、envEntries 登记方式（含 name + description 字段说明）与整体读取的行内豁免口径；API-export.md 与 API-export_en.md 收录规则导出与选项说明。

## 界面展示

本单不涉及界面改动：新增的是 ESLint 静态检查规则、配置工厂选项与文档，全部产出为规则诊断文本、配置选项与文档内容，没有页面布局、控件或交互变化，因此不提供 ui-demo.html 演示。

## 验收标准

- [ ] 受管 JS 与 TS 源码（生产与测试统一，不设排除配置）中未登记环境变量的按名读取逐处报错，规则 ID 为 atb/no-unregistered-env-values；根配置 eslint.config.mjs / eslint.config.ts 自身不检查。
- [ ] 点访问、字符串字面量方括号键、无插值模板键、可选链、解构（含默认值与重命名）逐名核对；同一变量多处读取逐处报告。
- [ ] 整体读取与展开（整体赋值、实参传递、对象展开、in 检查、带剩余成员的解构）各报一条 wholeEnvRead，消息指引改写为按变量名读取并说明行内豁免口径。
- [ ] 动态键读取报 unstaticEnvRead 并给出字面量键或登记指引，与未登记诊断不混淆。
- [ ] 未登记诊断消息包含变量名与「未登记，请先加入清单」，定位在读取处（文件、行、列）。
- [ ] entries 登记项 name 与 description 必填，缺失或重复登记同一变量名以明确错误拒绝装配；已登记变量项目级放行，精确匹配区分大小写。
- [ ] eslint-disable-next-line atb/no-unregistered-env-values（指令说明写明理由）逐位置豁免整体读取，未豁免位置照报。
- [ ] 局部变量/形参遮蔽 process、普通对象 env 成员访问、无 env 代码均放行。
- [ ] severity 可配置（warn 时诊断 severity 为 1）；规则不提供自动修复。
- [ ] createConfig({ envEntries }) 在 JS 与 TS 家族各接线一块并透传 { entries }（error），空数组接线，未配置不接线；规则在 plugin.rules 注册面可用。
- [ ] README 与 API 文档中英文同步收录规则说明与登记方式。
- [ ] 本仓库 npm test 通过。
