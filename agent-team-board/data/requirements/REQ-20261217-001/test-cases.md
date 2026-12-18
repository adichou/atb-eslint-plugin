# 测试用例 — REQ-20261217-001 检测浏览器源码向页面全局暴露未登记接口（atb/no-unregistered-browser-global-export）

> TDD 流程：先在这里列出用例并跑红，再实现代码跑绿。

## 用例统计

- 总数：新增 15 个具名用例（SC-01～SC-15），全部为本单新行为的红灯登记用例，经 code-ref-js 引用块登记，位于 `scripts/tests/export/no-unregistered-browser-global-export.test.mjs`；实现合入前全部断言红灯（规则未在插件注册面），实现合入后转绿。
- 规格维度对应（README「规格」SPEC-01～SPEC-09 逐项映射）：
  - SPEC-01（检测范围与根对象）：SC-01、SC-02、SC-03
  - SPEC-02（检测的写入形态）：SC-04、SC-05
  - SPEC-03（登记与放行）：SC-06、SC-07
  - SPEC-04（级别界线·no-wrong-access-level）：SC-08、SC-09
  - SPEC-05（测试专用入口命名）：SC-10
  - SPEC-06（越级访问·no-out-of-level-access）：SC-11
  - SPEC-07（相邻场景不误判）：SC-12、SC-13
  - SPEC-08（配置工厂接线）：SC-14
  - SPEC-09（文档与迁移示例）：SC-15
- 文件与方法：全部用例位于 `scripts/tests/export/no-unregistered-browser-global-export.test.mjs`，方法名见各用例引用块；用例经公开注册面（plugin.rules）取规则、以真实 Linter 检查内存夹具源码，不执行受检代码。
- 用例影响（v2 反查口径：本单为新规则，无既有用例直接调用本规则；按被改动入口反查调用方清单如下，全部不受影响，无需修订）：

| 用例编号与名称 | 实际文件/方法 | 对应规格变化 | 受影响输入、预期或副作用 | 修订动作及原因 | 本轮执行命令 |
| --- | --- | --- | --- | --- | --- |
| valid：配置工厂声明的所有规则均为 error（既有护栏） | scripts/tests/export/config.test.mjs / test_valid_配置工厂声明的所有规则均为_error | SPEC-08：browserDir 变体下新增本规则块 | 新块 severity 为 error，原断言继续成立 | 保留（核查依据：新块以 error 接线，不引入非 error 级别） | `node --test scripts/tests/export/config.test.mjs` |
| valid：最佳模板默认包含清单检查（既有护栏） | scripts/tests/export/config.test.mjs / test_valid_最佳模板默认包含清单检查 | SPEC-08：同名规则块的覆盖语义护栏 | JS 与 TS 家族新块 files 互不重叠，且缺省（无 browserDir）不产出块 | 保留（核查依据：家族块同款 files 划分，无 browserDir 时无块） | `node --test scripts/tests/export/config.test.mjs` |
| valid：无参数与空对象生成相同配置（既有护栏） | scripts/tests/export/config.test.mjs / test_valid_无参数与空对象生成相同配置 | SPEC-08：browserGlobalEntries 缺省空数组 | 缺省下两个调用均不产出本规则块，deepEqual 继续成立 | 保留（核查依据：缺省值相同） | `node --test scripts/tests/export/config.test.mjs` |
| 插件入口由真实清单导出且关键规则在注册面（既有护栏） | scripts/tests/config/package.test.mjs / test_插件入口由真实清单导出且关键规则在注册面 | SPEC-08：注册面新增一条规则 | 该护栏按关键规则存在性断言，新增规则不减损 | 保留（核查依据：presence 断言，无排他清单） | `node --test scripts/tests/config/package.test.mjs` |
| 登记的页面只读诊断出口按观察数据同口径判读写（既有护栏组） | scripts/tests/export/page-published-globals.test.mjs（f_CASES 表组） | 无行为变化（本规则为独立新规则，不改动观察数据规则） | 输入与预期均不变 | 保留（核查依据：不同规则、不同检查面，window.boardPerf 为只读读取不在本规则写入检查内） | `node --test scripts/tests/export/page-published-globals.test.mjs` |

- 场景登记说明：本单为单规则行为面条目，推导出的关键场景与 SC-01～SC-15 一一对应（四类根对象、别名与覆写、TS 断言、复合赋值、不可静态确定写法、按文件登记、用途必填、f_ 界线、句柄成员相干、双下划线命名、t_ 生产消费、遮蔽与只读放行、开发分支受检、工厂接线、README 文档），不另设 SCEN 编号段。
- 执行命令：`node --test scripts/tests/export/no-unregistered-browser-global-export.test.mjs`；lint 校验：`npx eslint scripts/tests/export/no-unregistered-browser-global-export.test.mjs --max-warnings 0`（当前 0 错误 0 警告）。

## 具体用例

### SPEC-01 检测范围与根对象

规格原文：SPEC-01 检测范围与根对象：新增规则 atb/no-unregistered-browser-global-export 检查项目级规则配置声明的浏览器源码目录（规则选项 browserDir，相对项目根的目录；缺省空字符串时不检查任何文件）内的受管 JS 与 TS 源码，检测对 window、globalThis、self、globalThis.window 以及可静态追踪的本地别名（本文件 const/let 直接以页面全局根表达式初始化，重新赋值即断开）写入自定义接口的语句；browserDir 之外的 Node 宿主侧文件不受检。

#### 正常流程（检出）

##### SC-01 四种页面全局根对象上的未登记写入逐处报错

对应规格：SPEC-01、SPEC-05（未登记写入报 unregisteredGlobalExport）。输入：preview/main.mjs 依次经 window 点访问、self 点访问、globalThis 静态方括号键、globalThis.window 链写入未登记的 __ 前缀接口，值均为无前缀本地实现。预期：恰好 4 条消息，ruleId 均为 atb/no-unregistered-browser-global-export，messageId 均为 unregisteredGlobalExport。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-browser-global-export.test.mjs",
  "method": "testUnregisteredGlobalWritesReported"
}
```

##### SC-02 静态别名与同一入口的覆写同样报错

对应规格：SPEC-01（可静态追踪别名、新增与覆写均检查）。输入：const w = window 别名写同一属性两次（新增+覆写）、const g = globalThis.window 别名写另一属性。预期：恰好 3 条 unregisteredGlobalExport——别名不改变根对象事实，覆写按第二次写入再报。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-browser-global-export.test.mjs",
  "method": "testAliasAndOverwriteReported"
}
```

##### SC-03 TypeScript 断言包裹的根对象照报

对应规格：SPEC-01（受管 TS 源码）。输入：preview/page.ts 中 (window as any).__game 赋值与 (w as any).__peek 别名赋值。预期：恰好 2 条 unregisteredGlobalExport——TSAsExpression 等断言包装解包后识别根对象。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-browser-global-export.test.mjs",
  "method": "testTsAssertionWriteReported"
}
```

### SPEC-02 检测的写入形态

规格原文：SPEC-02 检测的写入形态：覆盖点访问与静态方括号键的赋值（= 与 += 等复合赋值、++/-- 覆写）、TypeScript 类型断言包裹的根对象（TSAsExpression 等包装解包后识别）、Object.assign(页面全局, 对象字面量) 与 Object.defineProperty(页面全局, 字面量键, 描述)；同一入口的新增与覆写均逐处检查；属性名无法静态确定时（let/形参等动态键、Object.assign 非字面量来源）给出可操作诊断 unstaticGlobalWrite，指引改为可静态确定的字面量写法或登记精确属性名。

##### SC-04 复合赋值与自增按覆写报错

对应规格：SPEC-02（覆写形态）。输入：window.__count 的 = 赋值、+= 复合赋值与 -- 自增。预期：恰好 3 条 unregisteredGlobalExport。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-browser-global-export.test.mjs",
  "method": "testCompoundWriteReported"
}
```

#### 异常流程（无法静态确定）

##### SC-05 动态键与非字面量来源给出可操作诊断

对应规格：SPEC-02（unstaticGlobalWrite）。输入：let 绑定键方括号赋值、函数形参键方括号赋值、Object.defineProperty 动态键、Object.assign 非字面量来源。预期：恰好 4 条 unstaticGlobalWrite，消息说明属性名无法静态确定并给出字面量写法或登记指引。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-browser-global-export.test.mjs",
  "method": "testUnstaticWriteDiagnostic"
}
```

### SPEC-03 登记与放行

规格原文：SPEC-03 登记与放行：合法入口在项目级规则配置按「文件 + 精确属性名」逐条登记（规则选项 entries，每项 file 为相对项目根的登记文件、property 为精确全局属性名、description 说明用途且必填，缺字段以明确的选项校验错误拒绝）；登记入口仅在其登记文件内放行，其他文件写同名属性照报；登记属性名以 t_ 开头为测试专用入口、以 i_ 开头为包内协作入口、无前缀为公开页面接口。

#### 正常流程

##### SC-06 登记入口仅在登记文件放行

对应规格：SPEC-03（下游 idiom-defense 的 t_ 只读观察入口场景）。输入：entries 登记 preview/main.mjs 的 t_idiomObservation（含用途说明）；登记文件写该入口与 __game，另一文件写同名两个。预期：登记文件恰好 1 条（__game 未登记）、已登记入口放行；另一文件 2 条——登记不随属性名全局生效。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-browser-global-export.test.mjs",
  "method": "testRegisteredEntryAllowedPerFile"
}
```

#### 异常流程

##### SC-07 登记项缺用途说明被拒绝

对应规格：SPEC-03（description 必填）。输入：entries 项只给 file 与 property、缺 description。预期：规则以明确的选项校验错误拒绝装配，错误信息点名用途说明（description）。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-browser-global-export.test.mjs",
  "method": "testEntryDescriptionRequired"
}
```

### SPEC-04 级别界线（no-wrong-access-level 约束）

规格原文：SPEC-04 级别界线（no-wrong-access-level 约束）：文件私有 f_ 不能出现在页面全局导出面——f_ 属性名、把 f_ 实现直挂全局、写入对象字面量顶层的 f_ 成员键均报 filePrivateGlobalExport，诊断指明违反 atb/no-wrong-access-level 的文件私有界线；已登记句柄的对象字面量顶层成员带 i_/t_ 前缀且与句柄受众不符时报 globalHandleLevelExceed，诊断指明违反 atb/no-wrong-access-level 的返回面相干约束；无前缀成员随句柄不核级，PascalCase 键视为框架协议分派名不核级。

#### 异常流程

##### SC-08 文件私有接口不能挂上页面全局

对应规格：SPEC-04（f_ 界线）。输入：f_ 属性名赋值、已登记 t_obs 句柄直挂 f_ 实现、已登记 t_other 句柄的对象字面量 f_ 成员键、Object.assign 字面量 f_ 成员键。预期：恰好 4 条 filePrivateGlobalExport，消息均点名 no-wrong-access-level；已登记句柄不叠加未登记诊断。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-browser-global-export.test.mjs",
  "method": "testFilePrivateExportOnGlobalReported"
}
```

##### SC-09 登记句柄的成员按级别相干核验

对应规格：SPEC-04（返回面相干）。输入：t_ 句柄挂 i_ 成员、公开句柄挂 t_ 成员、i_ 句柄挂 t_ 成员；同级别成员、无前缀成员与 PascalCase 分派键随同一批写入。预期：恰好 3 条 globalHandleLevelExceed（三条越级形态），消息点名 no-wrong-access-level；同级别与随句柄成员放行。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-browser-global-export.test.mjs",
  "method": "testHandleMemberLevelCoherence"
}
```

### SPEC-05 测试专用入口命名

规格原文：SPEC-05 测试专用入口命名：已登记入口的属性名不以 t_ 开头、又不属于公开接口（无前缀）或包内接口（i_）的形态（如双下划线 __ 名称）报 unnamedLevelGlobalExport，诊断说明测试专用入口必须以 t_ 开头；未登记的写入一律报 unregisteredGlobalExport（引导登记或改用模块导入），不再叠加级别判定。

#### 异常流程

##### SC-10 已登记的双下划线入口被拒绝

对应规格：SPEC-05（下游 __idiomObservation 改名场景）。输入：entries 登记 __idiomObservation（双下划线形态）并写入。预期：恰好 1 条 unnamedLevelGlobalExport，消息说明测试专用入口必须以 t_ 开头。未登记写入的 unregisteredGlobalExport 形态另见 SC-01。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-browser-global-export.test.mjs",
  "method": "testUnnamedLevelEntryRejected"
}
```

### SPEC-06 越级访问（no-out-of-level-access 约束）

规格原文：SPEC-06 越级访问（no-out-of-level-access 约束）：生产浏览器源码消费 t_ 入口——读取页面全局根或其别名上 t_ 前缀属性——报 testOnlyGlobalConsumed，诊断指明违反 atb/no-out-of-level-access 的 t_ 生产消费禁令；测试侧消费 t_ 入口放行。

#### 异常流程

##### SC-11 生产代码消费测试专用入口报错

对应规格：SPEC-06。输入：登记 t_idiomObservation 后，生产文件只读取 window.t_idiomObservation（不写入）。预期：恰好 1 条 testOnlyGlobalConsumed，消息点名 no-out-of-level-access；测试侧读取不在本规则受检面（browserDir 内为生产浏览器源码），由测试侧规则体系管辖。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-browser-global-export.test.mjs",
  "method": "testProductionConsumeTestEntryReported"
}
```

### SPEC-07 相邻场景不误判

规格原文：SPEC-07 相邻场景不误判：本文件的局部变量、函数参数或 import 遮蔽 window、self、globalThis 根名后的一切操作不检查；浏览器内置属性名（globals.browser 集合，如 name、onload、location）的写入放行；页面全局只读访问（含经别名读取）放行；开发构建分支（条件表达式内）的写入同样受检。

#### 正常流程（放行）

##### SC-12 局部遮蔽、浏览器内置属性与只读访问放行，宿主侧文件不受检

对应规格：SPEC-07、SPEC-01（browserDir 之外不受检）。输入：window.name/onload/location 写入、形参遮蔽 window 与 self 后写入、全局只读访问与别名读取；同一份写入落在 browserDir 外的宿主文件。预期：两次检查均为 0 条消息。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-browser-global-export.test.mjs",
  "method": "testAdjacentScenariosAllowed"
}
```

#### 异常流程（受检）

##### SC-13 开发构建条件分支内的写入照报

对应规格：SPEC-07（开发构建分支同样受检）。输入：if 条件成立分支中向页面全局写入未登记调试面板。预期：恰好 1 条 unregisteredGlobalExport——条件分支不构成豁免。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-browser-global-export.test.mjs",
  "method": "testConditionalWriteReported"
}
```

### SPEC-08 配置工厂接线

规格原文：SPEC-08 配置工厂接线：createConfig 新增 browserGlobalEntries 选项（登记清单，缺省空数组）；配置了 browserDir 时在 JS 与 TS 两个文件家族的浏览器目录专属规则块以 error 接线本规则并透传 browserDir 与登记清单（JS 家族覆盖 js/mjs/cjs，TS 家族覆盖 ts/tsx）；未配置 browserDir 时本规则不接线；规则在插件注册面（plugin.rules）可用，规则 ID 为 atb/no-unregistered-browser-global-export。

#### 正常流程

##### SC-14 工厂把登记清单透传给浏览器目录专属块

对应规格：SPEC-08。输入：createConfig({ browserDir: 'preview', browserGlobalEntries })、createConfig({ browserDir: 'preview' }) 与无参 createConfig；规则取自公开注册面 plugin.rules（其余用例同口径）。预期：JS 家族块覆盖三扩展名、TS 家族块覆盖 ts/tsx，选项均为 { browserDir, entries } 且级别 error；未传清单时两个家族各一块（空清单）；未配置 browserDir 不接线。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-browser-global-export.test.mjs",
  "method": "testFactoryWiringPassthrough"
}
```

### SPEC-09 文档与迁移示例

规格原文：SPEC-09 文档与迁移示例：README 收录规则说明与登记方式（含测试专用入口以 t_ 前缀登记的示例），给出迁移示例说明如何用模块导入替代业务全局、如何登记只读测试快照并为其选取合规的级别前缀；本单不涉及界面改动。

#### 正常流程

##### SC-15 README 说明登记方式与迁移示例

对应规格：SPEC-09。输入：仓库根真实 README.md（lite-fs mock 排除仓库根，读取透传真实文件），工厂入口真实可用。预期：README 收录规则名与工厂登记选项 browserGlobalEntries，登记说明含 t_ 前缀的测试专用入口示例，迁移示例说明用模块导入替代业务全局。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-browser-global-export.test.mjs",
  "method": "testReadmeDocumentsRegistration"
}
```

### 未覆盖范围

- **delete window.x、Reflect.set、Object.defineProperties 等写法**：不在验收条件点名的写入形态清单内，属静态边界（规则不猜测清单外写法，与既有归因规则口径一致，见 design.md「风险与边界」）；如出现真实误放行案例再立项。
- **i_ 页面全局入口的跨侧消费禁令**（如测试经 page.evaluate 读取生产发布的 i_ 入口）：验收条件只要求 t_ 生产消费；模块面 i_ 跨侧禁令暂无页面全局真实案例，先记边界，出现真实场景由属主定夺。
- **经函数参数、返回值或跨文件传播的别名，以及解构初始化的别名**：静态边界不追踪；这类形态的根归因需跨函数数据流，超出本单静态分析口径。
- **对象字面量顶层之外的嵌套成员核级**：只核直接写入对象字面量的顶层成员键，与模块返回面的静态边界一致，避免深层嵌套误报。
- **CHANGELOG/FEATURES/GUIDE 文档同步**：文档合入项随人工评审核对，不设可执行用例（README 部分已由 SC-15 红灯用例承接）。
- **TS 解析面整体回归**：本单以 .ts 夹具覆盖断言与别名形态（SC-03），解析器接线整体回归由 REQ-20261215-003 既有 TS 用例矩阵守护。
