# 测试用例 — REQ-20261217-002 新增 lint 规则：禁止使用未登记的环境变量（atb/no-unregistered-env-values）

> TDD 流程：先在这里列出用例并跑红，再实现代码跑绿。

## 用例统计

- 总数：15 个具名用例——SC-01～SC-14 共 14 个为本单新行为的红灯登记用例，经 code-ref-js 引用块登记，位于 `scripts/tests/export/no-unregistered-env-values.test.mjs`；实现合入前全部断言红灯——SC-01～SC-12 经公开注册面断言规则尚未实现，SC-13 断言工厂尚不支持 envEntries 选项，SC-14 断言 README 尚未收录规则；实现合入后转绿。SC-15 为开发补充用例（出生即绿，不属红灯登记）：重新认领同步 dev 后，dev 上 REQ-20261216-001 统一启用的出口覆盖检查（atb/no-missing-exports-tests）要求每个规则入口的 create 在约定命名文件内有实际调用证据，按同口径新增 `scripts/tests/export/no-unregistered-env-values-create-tests.mjs` 并在此登记。
- 规格维度对应（README「规格」SPEC-01～SPEC-11 逐项映射）：
  - SPEC-01（受检面与统一检查）：SC-01、SC-02
  - SPEC-02（按名读取形态）：SC-03、SC-04
  - SPEC-03（整体读取与展开）：SC-05
  - SPEC-04（动态键读取）：SC-06
  - SPEC-05（未登记诊断内容与定位）：SC-07
  - SPEC-06（登记与放行）：SC-08、SC-09
  - SPEC-07（整体读取的行内豁免）：SC-10
  - SPEC-08（相邻场景不误判）：SC-11
  - SPEC-09（severity 与自动修复）：SC-12
  - SPEC-10（配置工厂接线）：SC-13
  - SPEC-11（文档中英文同步）：SC-14
  - SC-15 不映射 SPEC：出口覆盖证据用例（REQ-20261216-001 统一证据口径，无规格语义）
- 文件与方法：SC-01～SC-14 位于 `scripts/tests/export/no-unregistered-env-values.test.mjs`，SC-15 位于 `scripts/tests/export/no-unregistered-env-values-create-tests.mjs`，方法名见各用例引用块；用例经公开注册面（plugin.rules）取规则、以真实 Linter 检查内存夹具源码，不执行受检代码；行内豁免用例按 ESLint 官方行内禁用机制核对（夹具配置注册本规则，豁免指令指向本规则自身，不与官方机制冲突）。
- 用例影响（v2 反查口径：本单为新规则，无既有用例直接调用本规则；按被改动入口——工厂新增 envEntries 选项与注册面新增规则——反查调用方清单如下，全部不受影响，无需修订）：

| 用例编号与名称 | 实际文件/方法 | 对应规格变化 | 受影响输入、预期或副作用 | 修订动作及原因 | 本轮执行命令 |
| --- | --- | --- | --- | --- | --- |
| valid：配置工厂声明的所有规则均为 error（既有护栏） | scripts/tests/export/config.test.mjs / test_valid_配置工厂声明的所有规则均为_error | SPEC-10：工厂新增 envEntries 选项与接线块 | 两个既有变体都不传 envEntries，缺省不接线，遍历断言继续成立；规格约定新块以 error 接线，级别口径一致 | 保留（核查依据：缺省不产出本规则块，新块级别为 error） | `node --test scripts/tests/export/config.test.mjs` |
| valid：无参数与空对象生成相同配置（既有护栏） | scripts/tests/export/config.test.mjs / test_valid_无参数与空对象生成相同配置 | SPEC-10：envEntries 缺省 null 不接线 | 两个调用都不传该选项，产出一致，deepEqual 继续成立 | 保留（核查依据：缺省值一致，不产出新块） | `node --test scripts/tests/export/config.test.mjs` |
| valid：exports 面加载与规则注册（既有护栏） | scripts/tests/config/package.test.mjs / test_valid_exports_面加载与规则注册 | SPEC-10：注册面新增一条规则 | 该护栏按具体规则存在性断言，新增规则不减损 | 保留（核查依据：presence 断言，无排他清单） | `node --test scripts/tests/config/package.test.mjs` |

- 场景登记说明：本单为单规则行为面条目，推导出的关键场景与 SC-01～SC-14 一一对应（生产/测试统一受检与根配置不检、TS 断言包裹、四种按名形态、解构逐名、五种整体读取形态、动态键、诊断话术与定位、登记项目级放行与精确匹配、登记项 fail-loud 校验、行内豁免逐位置生效、遮蔽与普通对象放行、severity 与无自动修复、工厂接线、中英文文档），不另设 SCEN 编号段；SC-15 是合回 dev 基线后按统一出口覆盖口径补充的装配证据用例，不对应新行为场景。
- 执行命令：`node --test scripts/tests/export/no-unregistered-env-values.test.mjs scripts/tests/export/no-unregistered-env-values-create-tests.mjs`；lint 校验：`npx eslint scripts/tests/export/no-unregistered-env-values.test.mjs --max-warnings 0`（当前 0 错误 0 警告）。

## 具体用例

### SPEC-01 受检面与统一检查

规格原文：SPEC-01 受检面与统一检查：新增规则 atb/no-unregistered-env-values 检查项目受管 JS 与 TS 源码（js/mjs/cjs 与 ts/tsx 两家族）；测试代码与生产代码统一检查，规则不提供任何排除配置（无忽略清单、无目录豁免选项）；登记清单所在的根配置文件 eslint.config.mjs / eslint.config.ts 自身不受检（与插件既有根配置内置识别 i_ROOT_CONFIGS 同一口径）；文档类文件（Markdown 等）本就不在受管面，自然不检查。

#### 正常流程（统一受检）

##### SC-01 生产与测试代码统一受检且根配置不检

对应规格：SPEC-01。输入：同一行 process.env.ATB_SERVE_PORT 点访问，分别落在 src/boot.mjs、scripts/tests 下的测试文件与根配置 eslint.config.mjs。预期：生产文件与测试文件各恰好 1 条 unregisteredEnvValue（不设排除配置），根配置文件 0 条。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-env-values.test.mjs",
  "method": "testScopedFacesCheckedUniformly"
}
```

#### 异常流程（TS 家族）

##### SC-02 TypeScript 源码同口径受检

对应规格：SPEC-01（TS 家族同一批规则）。输入：src/boot.ts 中直接点访问与 (process.env as NodeJS.ProcessEnv) 断言包裹后的点访问。预期：恰好 2 条 unregisteredEnvValue——断言包裹解包后识别，不改变读取事实。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-env-values.test.mjs",
  "method": "testTsSourcesCheckedSameWay"
}
```

### SPEC-02 按名读取形态

规格原文：SPEC-02 按名读取形态：凡静态可确定变量名的 process.env 访问与解构都按该变量名核对登记——点访问 process.env.X、字符串字面量方括号键 process.env['X']、无插值模板键、可选链 process.env?.X、从 process.env 解构取值（含默认值与重命名，逐名核对）；同一变量多处读取逐处报告。

#### 正常流程（检出）

##### SC-03 按名读取形态逐处报错

对应规格：SPEC-02。输入：点访问、字符串字面量方括号键、无插值模板键、可选链四种形态读取未登记变量。预期：恰好 4 条 unregisteredEnvValue——四种写法都是对同一变量名的读取。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-env-values.test.mjs",
  "method": "testNamedReadFormsReported"
}
```

##### SC-04 解构取值按变量名逐个核对

对应规格：SPEC-02（解构逐名核对）。输入：一行解构三个变量——直接取值、带默认值取值、重命名取值，均未登记。预期：恰好 3 条 unregisteredEnvValue，消息分别点出三个变量名。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-env-values.test.mjs",
  "method": "testDestructuringCheckedPerName"
}
```

### SPEC-03 整体读取与展开

规格原文：SPEC-03 整体读取与展开：把 process.env 当整体使用的读取——整体赋值（const env = process.env）、作为实参传递、对象展开（{ ...process.env }）、in 存在性检查、带剩余成员（...rest）的解构（整条按整体读取报一次，不逐名核对也不叠加未登记诊断）——报 wholeEnvRead，消息说明整体读取无法核对具体变量名，指引改写为按变量名逐个读取并登记，并说明确需整体读取时的行内豁免口径。

#### 异常流程（无法核对变量名）

##### SC-05 整体读取与展开按整体读取报错

对应规格：SPEC-03。输入：整体赋值、作为实参传递、对象展开、in 存在性检查、带剩余成员的解构五种形态。预期：恰好 5 条 wholeEnvRead（带剩余成员的解构整条报一次，不逐名核对），消息指引改写为按变量名读取并说明行内豁免口径。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-env-values.test.mjs",
  "method": "testWholeReadAndSpreadReported"
}
```

### SPEC-04 动态键读取

规格原文：SPEC-04 动态键读取：变量名无法静态确定的读取（let 变量、函数形参等动态键的方括号访问）报 unstaticEnvRead，消息说明变量名无法静态确定，指引改为字面量键读取并登记，或登记可静态确定的精确变量名；与未登记诊断不混淆。

#### 异常流程（无法静态确定）

##### SC-06 动态键读取给出可操作诊断

对应规格：SPEC-04。输入：let 变量键与函数形参键的方括号读取，同一份代码里再放一处字面量点访问作对照。预期：两处动态键各报一条 unstaticEnvRead（指引改字面量键或登记精确变量名），点访问报 unregisteredEnvValue——两类诊断不混淆。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-env-values.test.mjs",
  "method": "testDynamicKeyReadDiagnostic"
}
```

### SPEC-05 未登记诊断内容与定位

规格原文：SPEC-05 未登记诊断内容与定位：未登记变量名的读取报 unregisteredEnvValue，消息包含变量名与固定话术「未登记，请先加入清单」，并给出登记指引（在规则配置 entries 清单按 { name, description } 登记变量名与用途说明）；诊断定位在读取处（文件、行、列由 ESLint 报告机制自带）。

#### 正常流程（诊断契约）

##### SC-07 未登记诊断点出变量名与读取位置

对应规格：SPEC-05。输入：同一未登记变量 ATB_SERVE_PORT 在相邻两行各读取一次。预期：恰好 2 条 unregisteredEnvValue，定位分别在第 1、2 行（文件位置由 ESLint 报告自带），每条消息含变量名与「未登记，请先加入清单」。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-env-values.test.mjs",
  "method": "testUnregisteredMessageContentAndLocation"
}
```

### SPEC-06 登记与放行

规格原文：SPEC-06 登记与放行：登记清单在规则选项 entries，项目级生效（不绑定文件，任一文件读已登记变量都放行），每项含变量名（name，必填非空字符串）与用途说明（description，必填非空字符串）；缺任一字段、或重复登记同一变量名，都以明确的选项校验错误拒绝装配（fail-loud，不留半套登记面）；已登记变量名精确匹配（区分大小写）放行，大小写不同的名字视为未登记照报。

#### 正常流程（放行）

##### SC-08 登记变量项目级放行且精确匹配

对应规格：SPEC-06。输入：entries 登记 ATB_SERVE_PORT；登记文件读它并另读未登记的 ATB_SERVE_ZONE 与大小写不同的 atb_serve_port；另一文件只读登记变量。预期：登记文件恰好 2 条（未登记与大小写不同者照报）；另一文件 0 条——登记不绑定文件，变量名精确匹配区分大小写。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-env-values.test.mjs",
  "method": "testRegisteredNamesAllowedProjectWide"
}
```

#### 异常流程（登记项校验）

##### SC-09 登记项校验缺一不可且拒绝重复

对应规格：SPEC-06（fail-loud）。输入：缺 description、缺 name、重复登记同一变量名三种清单。预期：三种清单都以明确的选项校验错误拒绝装配，错误分别点名用途说明、变量名与重复登记。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-env-values.test.mjs",
  "method": "testEntryValidationFailLoud"
}
```

### SPEC-07 整体读取的行内豁免

规格原文：SPEC-07 整体读取的行内豁免：确需整体读取的位置用 ESLint 官方行内禁用机制豁免——eslint-disable-next-line atb/no-unregistered-env-values 并在指令说明（-- 后）写明理由；豁免逐位置生效，不波及未豁免位置。豁免理由文本属于人工评审约定，本规则不校验说明文本（与官方行内配置机制保持一致，不另造理由校验；下游 agent-team-board 对行内禁用指令的集中管理由其 REQ-20261215-002 另行约束）。

#### 正常流程（豁免）

##### SC-10 行内豁免按位置放行整体读取

对应规格：SPEC-07。输入：整体赋值上一行加 eslint-disable-next-line 指向本规则并写明理由，下一行对象展开不加豁免。预期：恰好 1 条 wholeEnvRead 且定位在未豁免的展开行——豁免逐位置生效，不波及他处。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-env-values.test.mjs",
  "method": "testInlineExemptionForWholeRead"
}
```

### SPEC-08 相邻场景不误判

规格原文：SPEC-08 相邻场景不误判：本文件的局部变量或函数形参遮蔽 process 名字后的一切访问不检查（静态边界，不猜测绑定指向）；普通对象的 env 属性成员访问（如 payload.env.X）不检查；不含环境变量读取的代码不报告。

#### 正常流程（放行）

##### SC-11 遮蔽与普通对象成员访问放行

对应规格：SPEC-08。输入：const 与形参遮蔽 process 后读 env 成员、普通对象的 env 属性成员访问、无 env 代码。预期：0 条消息——遮蔽后的对象与普通对象都不是 process.env，规则不猜测。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-env-values.test.mjs",
  "method": "testAdjacentScenariosAllowed"
}
```

### SPEC-09 severity 与自动修复

规格原文：SPEC-09 severity 与自动修复：规则 severity 按标准 ESLint 配置可调（error / warn，warn 时诊断 severity 为 1）；本单不要求自动修复，规则不声明 fixable。

#### 正常流程（配置能力）

##### SC-12 severity 可配置且不提供自动修复

对应规格：SPEC-09。输入：规则以 warn 级别检查一处未登记读取；规则对象取自公开注册面。预期：恰好 1 条 severity 为 1（警告）的 unregisteredEnvValue，ruleId 指向本规则；规则 meta 未声明 fixable。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-env-values.test.mjs",
  "method": "testSeverityConfigurableNoAutofix"
}
```

### SPEC-10 配置工厂接线

规格原文：SPEC-10 配置工厂接线：createConfig 新增 envEntries 选项（登记清单，缺省 null，不接线）；传入数组即在 JS 与 TS 两个受管家族各以 error 接线本规则并透传 { entries }（JS 家族覆盖 js/mjs/cjs，TS 家族覆盖 ts/tsx）；空数组同样接线（语义为「本项目不使用环境变量」，任何读取都报）；未配置 envEntries 时本规则不接线，下游项目升级不受影响；规则在插件注册面（plugin.rules）可用，规则 ID 为 atb/no-unregistered-env-values。

#### 正常流程

##### SC-13 工厂把登记清单透传给两个受管家族块

对应规格：SPEC-10。输入：createConfig({ envEntries })、createConfig({ envEntries: [] }) 与无参 createConfig。预期：传清单时 JS 家族块覆盖三扩展名、TS 家族块覆盖 ts/tsx，选项均为 { entries } 且级别 error；空清单同样在两个家族各接线一块；未配置 envEntries 不接线。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-env-values.test.mjs",
  "method": "testFactoryEnvEntriesWiring"
}
```

### SPEC-11 文档中英文同步

规格原文：SPEC-11 文档中英文同步：README.md 与 README_en.md 收录规则说明、envEntries 登记方式（含 name + description 字段说明）与整体读取的行内豁免口径；API-export.md 与 API-export_en.md 收录规则导出与选项说明。

#### 正常流程

##### SC-14 README 与 API 文档中英文同步

对应规格：SPEC-11。输入：仓库根真实 README.md、README_en.md、API-export.md、API-export_en.md（lite-fs mock 排除仓库根，读取透传真实文件），工厂入口真实可用。预期：四份文档均收录规则名 atb/no-unregistered-env-values；README 双语说明 envEntries 登记选项（含用途说明字段）与整体读取的行内豁免口径。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-env-values.test.mjs",
  "method": "testDocsSyncZhEn"
}
```

### 开发补充 出口覆盖证据

> 合回 dev 基线后 REQ-20261216-001 统一启用了出口覆盖检查（atb/no-missing-exports-tests）：每个公开规则入口的 create 都要在出口分区约定命名（`<入口文件名去扩展名>-create-tests.mjs`）的文件内被实际调用。本单规则在此前实现，合并 dev 后按同口径补一份装配证据用例（出生即绿，不属红灯登记，也不删改任何已确认用例）。

##### SC-15 create 装配返回访客对象

对应规格：无（出口覆盖证据用例）。输入：最小规则上下文桩（filename 指向普通受管源码 src/app.mjs 而非根配置——本规则对根配置文件提前返回空访客，非根配置文件名才走到真实装配路径），实际调用规则默认导出对象的 create。预期：返回访客对象，访客键恰为 ['MemberExpression']（process.env 读取的唯一挂载点），键值全为处理函数。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-env-values-create-tests.mjs",
  "method": "testNoUnregisteredEnvValuesCreateReturnsVisitor"
}
```

### 未覆盖范围

- **写入与删除形态**（process.env.X = y、delete process.env.X）：用户确认的识别范围按读取口径；本单不核对写入方向——set 后再读的位置仍会在读取处被核对，纯写入（如给子进程预置环境）出现真实误放行案例再立项。
- **经 import 'node:process' 引入的 process 与 globalThis.process.env.X**：静态边界不追踪（绑定有声明来源或根形态不在确认清单内），出现真实案例再由属主定夺。
- **豁免理由文本的校验**：ESLint 官方行内禁用机制不校验说明文本，本规则保持同口径、不另造理由校验（避免与官方机制冲突）；下游 agent-team-board 对行内禁用指令的集中管理由其 REQ-20261215-002 另行约束。
- **嵌套解构**（const { A: { B } } = process.env）等奇异形态：环境变量值为字符串，嵌套解构无真实场景，不做专项核对。
- **process.env 作为调用目标**（process.env()）等非读取引用：无真实场景，静态边界不猜测。
- **CHANGELOG/FEATURES/GUIDE 文档同步**：文档合入项随发布流程核对，不设可执行用例（README 与 API 文档部分已由 SC-14 红灯用例承接）。
- **TS 解析面整体回归**：SC-02 以 .ts 夹具覆盖点访问与断言包裹形态，解析器接线整体回归由 REQ-20261215-003 既有 TS 用例矩阵守护。
