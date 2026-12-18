# 设计 — REQ-20261217-001 检测浏览器源码向页面全局暴露未登记接口（atb/no-unregistered-browser-global-export）

> 由 Agent 在 /dev 开发前补充，人可随时批注。

## 背景

本仓四级接口体系（f_ 文件私有 / i_ 包内协作 / t_ 测试专用 / 无前缀公开）目前只落在模块导出与模块导入两个语法面上：no-wrong-access-level 核对「声明入口上的导出命名、测试导出与返回面相干」，no-out-of-level-access 核对「f_ 跨文件、i_ 跨侧跨包、t_ 生产消费与模块加载边界」。两条规则的「声明入口」由 scripts/lib/attributions.mjs 的 i_entryFacesOf 从 package.json main/exports 与根 ESLint 配置解析。

浏览器源码向页面全局（window、globalThis、self 等）挂接口是第三种导出面：不经模块语法，现有规则完全看不到。下游 idiom-defense 的历史暗道（GameController 实例经别名 w 挂上 window，以及 __game、__advance、__render）都从这条路绕过了级别体系。配置工厂已有 browserDir 选项声明浏览器源码目录，本规则按同一选项确定管辖范围。

## 方案

### 规则与选项形态

新增 scripts/rules/no-unregistered-browser-global-export.mjs，meta.type 为 problem，schema 为单对象选项且 additionalProperties 为 false：

```text
{
  browserDir: 'preview',   // 浏览器源码目录，相对项目根；缺省空字符串时规则不检查任何文件
  entries: [               // 页面全局合法入口登记，缺省 []
    {
      file: 'preview/main.mjs',        // 登记文件（相对项目根，posix 相对路径）
      property: 't_idiomObservation',  // 精确全局属性名
      description: '测试只读观察快照', // 用途说明，必填
    },
  ],
}
```

- file、property、description 均为必填非空字符串，缺失或非字符串在规则装配时抛出点名字段的 TypeError（含「用途说明」字样），拒绝含糊登记。
- browserDir 为绝对路径时按既有规则同款文案抛错（必须是相对仓库根的相对路径）。browserDir 解析为 path.resolve(context.cwd, browserDir)，受检文件相对它判定归属；项目根仍按 i_projectRootOf 自锚定（登记文件的相对路径对照项目根归一后精确匹配）。
- 同一 (file, property) 重复登记不另设校验（按登记集合语义放行，重复无害）；登记文件不在 browserDir 内的登记项不生效也不报错（该文件本就不受检）。

### 检测机制（只做静态分析，不执行受检代码）

- 根对象识别：标识符 window、globalThis、self 在当前作用域无绑定遮蔽（局部变量、参数、import 均算遮蔽）时为页面全局根；globalThis.window 识别为 window 根；TSAsExpression、TSTypeAssertion、TSNonNullExpression、TSSatisfiesExpression 包装逐层解包后继续识别（TS 家族解析面与 config.mjs 同一 typescript-eslint 解析器）。
- 别名追踪：本文件 const/let 声明且初始化为根表达式（含链式别名 const a = b，b 为别名）登记为别名绑定；对别名重新赋值为非根表达式即断开。函数参数、跨文件传播不追踪（静态边界，见风险与边界）。
- 写入形态：赋值表达式（= 与复合赋值）及更新表达式（++/--）的左端为「根/别名上的成员且属性名可静态确定（标识符名、字符串字面量、无插值模板）」；Object.assign 首参为根/别名且其余实参中存在对象字面量时按字面量键逐个核对、存在非字面量实参时报 unstaticGlobalWrite；Object.defineProperty 首参为根/别名时键可静态确定则核对、否则报 unstaticGlobalWrite。动态键（let/形参/不可解析表达式）与动态来源统一 unstaticGlobalWrite。
- 内置放行：属性名落在 globals.browser 集合（本仓既有运行时依赖）内视为浏览器内置属性，写入放行，不进入登记与级别核对。
- 登记匹配：写入属性名在「当前文件（项目根相对路径归一）+ 精确属性名」的登记项中存在才放行；登记按文件绑定，跨文件同名照报。
- 消费检测（读侧）：生产浏览器源码中，对根/别名成员的读取（含可选链、方括号字面量键）属性名以 t_ 开头即报 testOnlyGlobalConsumed——级别由名称自声明，与是否登记无关。测试侧（规则只在 browserDir 内受检，正常布局下测试文件不在其中）不检查。

### 诊断目录（messageId 与文案约定）

| messageId | 触发 | 文案要点 |
| --- | --- | --- |
| unregisteredGlobalExport | 未登记的新增或覆写写入 | 点名属性名；指引「按文件+精确属性名登记并说明用途，或改用模块导入共享；测试专用入口须以 t_ 前缀命名」 |
| unstaticGlobalWrite | 属性名无法静态确定 | 说明无法静态确定写入的属性名；指引改为点访问、字面量方括号或 Object.assign / Object.defineProperty 的字面量键写法 |
| filePrivateGlobalExport | f_ 属性名、f_ 实现直挂、字面量 f_ 成员键 | 点名 f_ 与所在名称；指明「违反 atb/no-wrong-access-level 的文件私有界线（文件私有实现不得对外导出）」 |
| globalHandleLevelExceed | 已登记句柄对象字面量顶层 i_/t_ 成员与句柄受众不符 | 点名句柄、成员、两级级别；指明「违反 atb/no-wrong-access-level 的返回面相干约束（对外或公开句柄不能泄露包内/测试专用成员）」 |
| unnamedLevelGlobalExport | 已登记属性名既非公开（无前缀）也非 i_、又不带 t_（双下划线形态） | 点名属性名；说明「测试专用入口必须以 t_ 开头（双下划线形态不予登记）」 |
| testOnlyGlobalConsumed | 生产文件读取 t_ 前缀页面全局属性 | 点名属性与生产文件；指明「违反 atb/no-out-of-level-access 的 t_ 生产消费禁令」 |

诊断定位：写入类落在写入表达式（成员键/赋值节点），消费类落在被读成员；f_ 值侧落在被挂的实现引用节点。

### 设计问题 (a)：页面全局导出面的「声明入口」对应

模块导出面的声明入口 = package.json main/exports 解析出的 importFaces（含根配置双形态）。页面全局导出面的声明入口 = 本规则 entries 登记项：每条「file + property」登记就是一次入口声明，property 即导出面名，file 即声明入口文件。级别核对口径与模块面一致——面名以 t_ 开头为测试专用、i_ 开头为包内协作、无前缀为公开、f_ 前缀与双下划线形态不得进入导出面（filePrivateGlobalExport / unnamedLevelGlobalExport）。登记即声明、未登记即不在导出面上：未登记写入报 unregisteredGlobalExport，不叠加级别判定（登记门槛先于级别门槛，避免一处双报）。两条规则的 importFaces 不认识页面全局，页面全局导出面只由本规则核对，两面对各自独立、互不替代。

### 设计问题 (b)：复用现有规则检查逻辑，还是本规则另写一份

结论：在本规则内针对页面全局语法面另写检测（写入/消费的 AST 入口与归因机制和模块面不同，无法直接挂接两条现有规则的检查器），但级别判定复用同一套口径，不产生第二套前缀定义；两层面职责互斥，同一事实不会重复报告。

- 语法面不同：现有两条规则挂在 Export/Import/成员经模块归因的访问形态上；页面全局写入/读取挂在「无绑定的 window、globalThis、self 根对象成员」形态上，归因靠根对象识别与本地别名追踪，入口无法共用。
- 级别口径单一来源：f_/i_/t_/公开的前缀判定与 no-out-of-level-access 的 f_classify、no-wrong-access-level 的 levelOfName 是同一套定义。实现时把该判定提为 scripts/lib 的共享函数（建议放 naming-conventions.mjs，如 i_accessLevelOf），本规则引用共享函数；既有两条规则内联的等价判定本轮不动（行为不变），是否统一迁移由后续条目另行立项，避免本单扩大回归面。
- 不重复报告：本规则只核对「页面全局导出面」上的事实（写入登记、面名级别、句柄成员相干、t_ 生产消费）；模块导出面与模块导入面仍由两条现有规则全权负责。同一份源码同时挂全局又做模块导出时，两规则报的是两个不同事实（模块面违规 vs 页面全局面违规），不属于同一事实重复报告。

### 配置工厂接线（SPEC-08）

- createConfig 新增选项 browserGlobalEntries（缺省 []，数组，每项含 file、property、description 非空字符串；不做深校验，深校验由规则装配时完成）。
- f_familyBlocks 内新增条件块（与浏览器环境声明块同款，仅在 browserDir 非空时产出），JS 与 TS 两个家族各一份：

```text
{
  files: roleGlobs(browserDir),          // JS：dir/**/*.js|mjs|cjs；TS：dir/**/*.ts|tsx
  languageOptions: { ...languageOptions },
  rules: { 'atb/no-unregistered-browser-global-export': ['error', { browserDir, entries: browserGlobalEntries }] },
}
```

- 未配置 browserDir 时不产出规则块；两家族块 files 互不重叠，与既有「同名规则块无覆盖语义」护栏一致；级别 error 满足「配置工厂声明的所有规则均为 error」既有守护。
- scripts/plugin.mjs 注册规则（rules 映射与具名导出各加一项），规则 ID 为 atb/no-unregistered-browser-global-export。

### 开源选型（REQ-20260909-015）

未引入新的开源库：评估过的通用规则（no-restricted-syntax 自定义选择器、no-global-assign 类内核规则）只覆盖裸赋值形态，没有「按文件+精确属性名登记、用途说明、四级级别相干、t_ 生产消费」的概念，引入后登记与级别判定仍需自研，引入成本高于自研。复用既有依赖 globals（内置浏览器属性放行）与 typescript-eslint（TS 解析面），均为本仓已声明依赖，无新增第三方引入，不创建 licenses.md。

## 风险与边界

- 静态边界（规则不猜测，与既有归因规则口径一致）：delete window.x、Reflect.set、Object.defineProperties 不在本单检查清单；经函数参数、返回值或跨文件传播的别名不追踪；对象字面量只核顶层成员键（更深层嵌套不递归核级）；命名函数表达式、解构初始化的别名不做根归因。这些边界已列入用例文档「未覆盖范围」，如出现真实误放行案例再立项。
- i_ 页面全局入口的跨侧消费（如测试经 page.evaluate 读取生产发布的 i_ 入口）本单不做消费禁令：模块面的 i_ 跨侧禁令没有对应的页面全局案例，下游也无此需要；先记边界，出现真实场景再由属主定夺。
- 双下划线形态不予登记是本单的取舍：双下划线是历史暗道的惯用命名（__game 等），既非公开接口也非包内接口，按验收条件第 5 条归入「必须 t_ 前缀」的强制改名；确有公开需要的双下划线名称应改为无前缀公开名。
- 误判风险主要在内置属性清单的完备性：globals.browser 未收录的自定义内置形写入会被当自定义接口要求登记；登记机制本身即为该场景的出口（登记 + 用途说明），不设额外豁免清单，避免出现绕过登记面的旁路。
- 与下游衔接：idiom-defense 以 entries 登记 { file: 'preview/<观察模块>', property: 't_idiomObservation', description: '测试只读观察快照' }，并保持 __game、__advance、__render 不登记（报 unregisteredGlobalExport）；其测试侧经 page.evaluate 读取 t_ 入口不在本规则受检面内，由测试侧规则体系管辖。
- 文档同步（README/GUIDE/FEATURES/CHANGELOG 中英文）与迁移示例为开发阶段产出，README 的登记与迁移说明已设红灯用例（SC-15），其余文档面随人工评审核对。
