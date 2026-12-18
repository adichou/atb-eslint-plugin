# REQ-20261217-001 检测浏览器源码向页面全局暴露未登记接口（atb/no-unregistered-browser-global-export）

- 状态：submitted（待人工接受）
- 创建：2026-12-17T01:33:15.762Z

## 描述

游戏曾在开发构建中把 GameController 实例及推进、重绘方法挂到 window 的别名 w。测试侧规则可以约束读取和操作，但无法在生产源码暴露入口时拦截。新增规则检查浏览器源码对页面全局发布的自定义接口。

规则名：atb/no-unregistered-browser-global-export（属主定名，2026-12-18）。

向页面全局写入自定义接口本质上是一种导出机制：本规则把「页面全局导出面」纳入插件的导出面体系，已登记入口导出的方法与变量必须同时符合 no-wrong-access-level 与 no-out-of-level-access 两条规则的约束（约束详情与两个设计问题的定案见 design.md）。

## 背景

- 本仓库（atb-eslint-plugin）的 f_/i_/t_/公开四级接口体系目前只覆盖模块导出面：no-wrong-access-level 管「声明入口上的导出命名与返回面相干」，no-out-of-level-access 管「跨文件、跨侧与跨包的越级消费」。两条规则的「声明入口」是 package.json 的 main/exports（含根 ESLint 配置，见 scripts/lib/attributions.mjs 的 i_entryFacesOf）。
- 浏览器源码还有第二种导出面：向页面全局（window 等）挂接口。这种导出不经模块语法，现有两条规则完全看不到，因此生产源码可以随意把控制器实例、推进函数等挂上 window，形成绕过级别体系的暗道。
- 配置工厂已有 browserDir 选项声明浏览器源码目录（scripts/config.mjs），该目录受 no-undef 的浏览器全局声明管辖，但没有任何规则约束「往页面上挂了什么」。
- 下游 idiom-defense 的 REQ-20261217-001 等待本规则：它会集中登记一个测试专用的只读观察入口（现有名称 __idiomObservation 不符合级别前缀约定，将改为 t_ 前缀并同步测试侧），并验证 __game、__advance、__render 这类历史暗道被报错。

## 痛点

- 检测缺失：生产浏览器源码向页面全局写自定义接口时没有任何拦截；测试侧规则只能约束「读到了什么」，管不住「谁挂上去的」。历史事故（GameController 实例经别名 w 挂到 window）正是从这条路绕过了全部导出面约束。
- 级别失控：页面全局导出面游离在 f_/i_/t_/公开四级体系之外——文件私有实现可以被挂出去、测试专用入口不用 t_ 命名、生产代码可以消费测试入口，均无人报错。
- 无法登记：即使项目确有合法的全局入口（如只读观察快照），也没有「按文件 + 精确属性名」登记并说明用途的机制，导致这类入口与暗道无法区分。

## 规格

- SPEC-01 检测范围与根对象：新增规则 atb/no-unregistered-browser-global-export 检查项目级规则配置声明的浏览器源码目录（规则选项 browserDir，相对项目根的目录；缺省空字符串时不检查任何文件）内的受管 JS 与 TS 源码，检测对 window、globalThis、self、globalThis.window 以及可静态追踪的本地别名（本文件 const/let 直接以页面全局根表达式初始化，重新赋值即断开）写入自定义接口的语句；browserDir 之外的 Node 宿主侧文件不受检。
- SPEC-02 检测的写入形态：覆盖点访问与静态方括号键的赋值（= 与 += 等复合赋值、++/-- 覆写）、TypeScript 类型断言包裹的根对象（TSAsExpression 等包装解包后识别）、Object.assign(页面全局, 对象字面量) 与 Object.defineProperty(页面全局, 字面量键, 描述)；同一入口的新增与覆写均逐处检查；属性名无法静态确定时（let/形参等动态键、Object.assign 非字面量来源）给出可操作诊断 unstaticGlobalWrite，指引改为可静态确定的字面量写法或登记精确属性名。
- SPEC-03 登记与放行：合法入口在项目级规则配置按「文件 + 精确属性名」逐条登记（规则选项 entries，每项 file 为相对项目根的登记文件、property 为精确全局属性名、description 说明用途且必填，缺字段以明确的选项校验错误拒绝）；登记入口仅在其登记文件内放行，其他文件写同名属性照报；登记属性名以 t_ 开头为测试专用入口、以 i_ 开头为包内协作入口、无前缀为公开页面接口。
- SPEC-04 级别界线（no-wrong-access-level 约束）：文件私有 f_ 不能出现在页面全局导出面——f_ 属性名、把 f_ 实现直挂全局、写入对象字面量顶层的 f_ 成员键均报 filePrivateGlobalExport，诊断指明违反 atb/no-wrong-access-level 的文件私有界线；已登记句柄的对象字面量顶层成员带 i_/t_ 前缀且与句柄受众不符时报 globalHandleLevelExceed，诊断指明违反 atb/no-wrong-access-level 的返回面相干约束；无前缀成员随句柄不核级，PascalCase 键视为框架协议分派名不核级。
- SPEC-05 测试专用入口命名：已登记入口的属性名不以 t_ 开头、又不属于公开接口（无前缀）或包内接口（i_）的形态（如双下划线 __ 名称）报 unnamedLevelGlobalExport，诊断说明测试专用入口必须以 t_ 开头；未登记的写入一律报 unregisteredGlobalExport（引导登记或改用模块导入），不再叠加级别判定。
- SPEC-06 越级访问（no-out-of-level-access 约束）：生产浏览器源码消费 t_ 入口——读取页面全局根或其别名上 t_ 前缀属性——报 testOnlyGlobalConsumed，诊断指明违反 atb/no-out-of-level-access 的 t_ 生产消费禁令；测试侧消费 t_ 入口放行。
- SPEC-07 相邻场景不误判：本文件的局部变量、函数参数或 import 遮蔽 window、self、globalThis 根名后的一切操作不检查；浏览器内置属性名（globals.browser 集合，如 name、onload、location）的写入放行；页面全局只读访问（含经别名读取）放行；开发构建分支（条件表达式内）的写入同样受检。
- SPEC-08 配置工厂接线：createConfig 新增 browserGlobalEntries 选项（登记清单，缺省空数组）；配置了 browserDir 时在 JS 与 TS 两个文件家族的浏览器目录专属规则块以 error 接线本规则并透传 browserDir 与登记清单（JS 家族覆盖 js/mjs/cjs，TS 家族覆盖 ts/tsx）；未配置 browserDir 时本规则不接线；规则在插件注册面（plugin.rules）可用，规则 ID 为 atb/no-unregistered-browser-global-export。
- SPEC-09 文档与迁移示例：README 收录规则说明与登记方式（含测试专用入口以 t_ 前缀登记的示例），给出迁移示例说明如何用模块导入替代业务全局、如何登记只读测试快照并为其选取合规的级别前缀；本单不涉及界面改动。

## 界面展示

本单不涉及界面改动：新增的是 ESLint 静态检查规则与配置工厂接线，全部产出为规则诊断文本、配置选项与文档，没有页面布局、控件或交互变化，因此不提供 ui-demo.html 演示。

## 验收标准

- [ ] browserDir 内对 window、globalThis、self、globalThis.window 及静态别名的未登记自定义接口写入逐处报错，规则 ID 为 atb/no-unregistered-browser-global-export；browserDir 外文件、局部遮蔽、浏览器内置属性写入与只读访问不报。
- [ ] 动态键、Object.assign 非字面量来源等无法静态确定的写入报 unstaticGlobalWrite 并给出可操作指引。
- [ ] entries 登记入口在登记文件放行，其他文件同名写入照报；缺用途说明（description）的登记项被明确的校验错误拒绝。
- [ ] f_ 属性名、f_ 实现直挂全局、对象字面量 f_ 成员键均报 filePrivateGlobalExport 并点名 no-wrong-access-level；已登记句柄的越级 i_/t_ 成员报 globalHandleLevelExceed 并点名 no-wrong-access-level。
- [ ] 已登记的双下划线形态入口报 unnamedLevelGlobalExport 并说明测试专用入口必须以 t_ 开头；未登记写入报 unregisteredGlobalExport。
- [ ] 生产文件读取 t_ 入口报 testOnlyGlobalConsumed 并点名 no-out-of-level-access；测试侧读取放行。
- [ ] 开发构建条件分支内的写入同样受检。
- [ ] createConfig({ browserDir, browserGlobalEntries }) 在 JS 与 TS 家族各接线一块并透传选项（error），未配置 browserDir 不接线。
- [ ] README 含登记方式与迁移示例。
- [ ] 本仓库 npm test 通过。
