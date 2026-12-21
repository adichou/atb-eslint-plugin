# 测试用例 — REQ-20261215-002 集中管理 ESLint 行内禁用指令（atb/no-unregistered-eslint-disable）

> TDD 流程：先在这里列出用例并跑红，再实现代码跑绿。

## 用例统计

- 总数：新增 17 个具名用例（SC-01～SC-17），全部为本单新行为的红灯登记用例，经 code-ref-js 引用块登记，位于 `scripts/tests/export/no-unregistered-eslint-disable.test.mjs`；实现合入前全部断言红灯（规则未在插件注册面 / 工厂不支持 eslintDisableEntries / README 未收录规则），实现合入后转绿。
- 规格维度对应（README「规格」SPEC-01～SPEC-09 逐项映射）：
  - SPEC-01（规则注册面与检测范围）：SC-01、SC-02
  - SPEC-02（未登记行内禁用报错）：SC-03、SC-04、SC-10
  - SPEC-03（整文件与范围禁用一律报错）：SC-05
  - SPEC-04（未指定规则 ID 的行内禁用报错）：SC-06
  - SPEC-05（禁用本规则一律报错）：SC-07、SC-08、SC-09
  - SPEC-06（登记精确匹配、一次性使用与装配校验）：SC-10、SC-11、SC-12、SC-13、SC-14
  - SPEC-07（过期登记报错）：SC-15
  - SPEC-08（只分析真实注释与真实指令形态）：SC-16
  - SPEC-09（文档与接入示例）：SC-17
- 文件与方法：全部用例位于 `scripts/tests/export/no-unregistered-eslint-disable.test.mjs`，方法名见各用例引用块；用例经公开注册面（plugin.rules）取规则，以真实 Linter / ESLint 类检查内存夹具源码（lintenvi lite-fs 装配），不执行受检代码；SC-08 经 Linter.getSuppressedMessages 核对官方指令过滤的角落口径。
- 当前红绿结果（2026-12-21 再次分析轮，开发侧交回分析后的修订验证）：`node --test scripts/tests/export/no-unregistered-eslint-disable.test.mjs` → 17/17 通过；`npm run lint` → 0 错误 0 警告；回归 config.test.mjs + package.test.mjs + no-silent-catch.test.mjs → 75/75 通过；全量 `npm test` → 1388/1388 通过（实现已由开发侧完成并停放于本条目工作区）。
- 交回分析修订说明（开发侧 run-20261221-011 留证：首版用例实现合入后 6 过 11 败，失败全部源于夹具/期望与 ESLint 9.39.4 官方指令机制的冲突，与规则实现无关）：
  - 共享夹具 f_verify 修订：原只注册本单规则，指令引用 `atb/no-silent-catch` 时 ESLint 追加「rule not found」错误消息；现注册完整真实 atb 插件（与真实工厂装配一致）。ESLint 官方未用指令报告（reportUnusedDisableDirectives 缺省 warn）污染消息计数，夹具按官方公开选项关闭——该机制属 ESLint 独立行为，与本单被审规则无关，非弱化断言。SC-02/03/04/05/07/11/12/13/15 九例经此转绿（开发侧探针实证，断言逐字未动）。
  - SC-06 期望修订（规格 SPEC-04 口径同步修订）：无规则 ID 的 disable-line 作用面为本行全部规则，其本行诊断按官方 applyDisableDirectives 过滤必然移入 suppressedMessages，原预期要求常规输出可见不可实现；修订后下一行形态断言常规输出、disable-line 形态断言经 getSuppressedMessages 核对。
  - SC-16 样例修订（SPEC-08 行为不变）：原样例块注释 `/* eslint disable：带空格不是指令文法 */` 按 ESLint 官方文法 label=`eslint`，被当作内联配置指令解析报 fatal——样例本身不是「非指令注释」；换行注释形态后官方（行注释只识别 disable-line / disable-next-line 标签）与本规则（label 不在指令家族）均安全忽略。
  - 本轮登记口径：17 个 code-ref-js 引用块与领取记录逐字一致（本轮无新增红灯登记）——本单行为已由开发侧实现，本轮为既有用例的夹具/期望修正，无新行为。
- 用例影响（v2 反查口径：本单为新规则，无既有用例调用本规则；按被改动入口反查调用方清单如下，全部不受影响，无需修订）：

| 用例编号与名称 | 实际文件/方法 | 对应规格变化 | 受影响输入、预期或副作用 | 修订动作及原因 | 本轮执行命令 |
| --- | --- | --- | --- | --- | --- |
| valid：配置工厂声明的所有规则均为 error（既有护栏） | scripts/tests/export/config.test.mjs / test_valid_配置工厂声明的所有规则均为_error | SPEC-01：两家族新增本规则块 | 新块 severity 为 error，遍历断言继续成立 | 保留（核查依据：本规则以 error 接线，不引入非 error 级别） | `node --test scripts/tests/export/config.test.mjs` |
| valid：最佳模板默认包含清单检查（既有护栏） | scripts/tests/export/config.test.mjs / test_valid_最佳模板默认包含清单检查 | SPEC-01：同名规则块的覆盖语义护栏 | JS 与 TS 家族新块 files 互不重叠，无覆盖语义 | 保留（核查依据：家族块同款 files 划分） | `node --test scripts/tests/export/config.test.mjs` |
| valid：无参数与空对象生成相同配置（既有护栏） | scripts/tests/export/config.test.mjs / test_valid_无参数与空对象生成相同配置 | SPEC-01：eslintDisableEntries 缺省空数组 | 缺省下两次调用产出一致，deepEqual 继续成立 | 保留（核查依据：缺省值相同） | `node --test scripts/tests/export/config.test.mjs` |
| valid：内置忽略层精确形态（既有护栏） | scripts/tests/export/config.test.mjs / test_valid_内置忽略层精确形态 | SPEC-01：内置忽略八层不变 | 本规则不新增 ignores，断言清单不变 | 保留（核查依据：SPEC-01 明确忽略层不变） | `node --test scripts/tests/export/config.test.mjs` |
| TS 家族登记用例组（config-typescript-tests.mjs，46 例） | scripts/tests/export/config-typescript-tests.mjs | SPEC-01：TS 家族新增本规则块 | 家族块只新增不改动，既有块断言不变 | 保留（核查依据：新增块不触碰既有规则块的 files/rules） | `node --test scripts/tests/export/config-typescript-tests.mjs` |
| 插件入口由真实清单导出且关键规则在注册面（既有护栏） | scripts/tests/config/package.test.mjs | SPEC-01：注册面新增一条规则 | 该护栏按关键规则存在性断言，新增规则不减损 | 保留（核查依据：presence 断言，无排他清单） | `node --test scripts/tests/config/package.test.mjs` |
| no-silent-catch 规则用例组（真实豁免来源规则） | scripts/tests/export/no-silent-catch.test.mjs | 本单不改动该规则 | 输入与预期均不变 | 保留（核查依据：本单只新增独立规则，不触碰 no-silent-catch 实现） | `node --test scripts/tests/export/no-silent-catch.test.mjs` |
| 本仓自检源码（scripts/ 与 eslint.config.mjs） | 全仓 grep eslint-disable | SPEC-01：规则合入后本仓自检默认受审 | 2026-12-21 核查：源码无任何 eslint-disable 注释，自检无需登记条目 | 保留（核查依据：grep 无命中，规则合入不产生新诊断） | `npm run lint` |
| SC-06 未指定规则 ID 的行内禁用报全禁诊断 | scripts/tests/export/no-unregistered-eslint-disable.test.mjs / testUnspecifiedRuleIdDisableReported | SPEC-04：报告位置口径按官方过滤机制修订 | 无 ID disable-line 作用面为本行全部规则，本行诊断按官方机制进 suppressedMessages；原预期要求常规输出可见，不可实现 | 修改（开发侧 run-20261221-011 实证官方必然压制；修订后下一行形态断言常规输出、disable-line 形态经 getSuppressedMessages 核对） | `node --test scripts/tests/export/no-unregistered-eslint-disable.test.mjs` |
| SC-16 字符串与非指令注释不触发审查 | scripts/tests/export/no-unregistered-eslint-disable.test.mjs / testStringExamplesAndNonDirectivesIgnored | SPEC-08：样例形态修正（规格行为不变） | 原样例块注释 `/* eslint disable：…*/` 按 ESLint 官方文法是内联配置指令（解析报 fatal），不是「非指令注释」样例 | 修改（样例换行注释形态：行注释下官方只识别 disable-line / disable-next-line 标签，非家族标签与本规则均安全忽略） | `node --test scripts/tests/export/no-unregistered-eslint-disable.test.mjs` |
| 共享夹具 f_verify（SC-02/03/04/05/07/11/12/13/15 复用，辅助函数不属用例引用） | scripts/tests/export/no-unregistered-eslint-disable.test.mjs / f_verify | 夹具装配修正，规格断言不动 | 原夹具只注册本单规则 → 指令引用的规则 ID 未定义，ESLint 追加 not found 错误；官方未用指令报告（缺省 warn）污染消息计数 | 修改（注册完整真实 atb 插件、按官方公开选项关闭 reportUnusedDisableDirectives，隔离被审规则与 ESLint 官方独立机制；九例断言逐字未动经探针转绿） | `node --test scripts/tests/export/no-unregistered-eslint-disable.test.mjs` |

- 场景登记说明：本单为单规则行为面条目，推导出的关键场景与 SC-01～SC-17 一一对应（工厂两家族接线、TS 家族、未登记行内禁用不能悄悄隐藏、下一行禁用两种注释形态、整文件/范围禁用不可漂白、无 ID 全禁、四种形态禁本规则、官方过滤角落口径、不可登记本规则、精确登记真实生效、一次性消耗、逐 ID 登记、按文件绑定、装配校验、过期与残留登记、字符串与非指令注释不触发、README 文档），不另设 SCEN 编号段。
- 未覆盖范围：
  - 已删除文件或从未受检文件的过期登记不会在任何文件的诊断中出现（规则按受检文件核对，文件不存在无从报告）；清单级清理依赖人工或后续需求。
  - ESLint 配置面的规则关闭（config 里 rules 置 off）与 linterOptions.reportUnusedDisableDirectives 不属于行内指令审查范围。
  - BOM 文件的目标行文本归一未专项验证（trim 已覆盖行尾空白与 CRLF 的 `\r`，BOM 行为待确认）。
  - 指令规则列表指向未配置规则（ESLint 自身报 unknown rule）时的登记审查：本规则只按登记核对，不校验规则是否已配置；该场景与 ESLint 行为耦合，不单列用例。
- 执行命令：`node --test scripts/tests/export/no-unregistered-eslint-disable.test.mjs`；lint 校验：`npx eslint scripts/tests/export/no-unregistered-eslint-disable.test.mjs --max-warnings 0`（当前 0 错误 0 警告）。

## 具体用例

### SPEC-01 规则注册面与检测范围

规格原文：SPEC-01 规则注册面与检测范围：插件注册规则 atb/no-unregistered-eslint-disable；配置工厂默认在 JS 与 TS 两个受管文件家族（js/mjs/cjs 与 ts/tsx，同名同参）以 error 接线本规则，检测面覆盖全部受管源码——含根配置 eslint.config.mjs 与测试目录文件，内置忽略层八层范围不变；规则不经工厂也可手动接入（plugins 注册后按 'atb/no-unregistered-eslint-disable' 启用）。

#### 正常流程（默认接线与 TS 家族）

##### SC-01 配置工厂默认在两家族接线并透传登记清单

对应规格：SPEC-01。输入：createConfig() 缺省调用与传入 eslintDisableEntries 清单的调用。预期：两家族各有一个含本规则的块（files 覆盖各自扩展名），缺省 entries 为空数组、传入时原样透传；非数组登记清单以明确错误拒绝。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-eslint-disable.test.mjs",
  "method": "testFactoryWiresDisableAuditForBothFamilies"
}
```

##### SC-02 TS 家族源码的未登记行内禁用照报

对应规格：SPEC-01（TS 受管家族）、SPEC-02（登记门槛）。输入：src/page.ts 首行以行注释写未登记的 eslint-disable-next-line atb/no-silent-catch。预期：恰好 1 条 unregisteredDisable，落在指令位置（第 1 行第 1 列），消息含被禁规则 ID。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-eslint-disable.test.mjs",
  "method": "testTsFamilyDirectivesAudited"
}
```

### SPEC-02 未登记行内禁用报错

规格原文：SPEC-02 未登记行内禁用报错：eslint-disable-line 与 eslint-disable-next-line（行注释与块注释两种注释形态；规则列表可带 `-- 说明文字`，说明文字只随诊断展示、不参与登记匹配）按指令列出的每个规则 ID 逐个核对登记；未登记（无匹配登记、登记已耗尽、登记文件不符或目标行文本不符）时报 unregisteredDisable，一条缺失的规则 ID 报一条诊断；诊断落在指令所在位置（行、列），消息含被禁规则 ID 并给出登记指引。

#### 正常流程（登记后放行）

见 SC-10（精确登记的单行豁免经真实工厂配置真实生效，同时验证 SPEC-06 的登记匹配）。

#### 异常流程（未登记、隐藏被揭穿）

##### SC-03 未登记行尾禁用被报出且底层违规不悄悄消失

对应规格：SPEC-02（不能悄悄隐藏违规）、SPEC-06（失配即未登记）。输入：空 catch 上以行尾 disable-line 豁免 atb/no-silent-catch（未登记），并配置真实吞错规则作对照。预期：带指令时底层 swallowedError 被 ESLint 机制压入 suppressedMessages、本规则报 unregisteredDisable 落在指令处（第 4 行第 20 列）且消息含被禁规则 ID；无指令对照下 swallowedError 真实存在——指令确实隐藏了违规，但隐藏行为被报出。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-eslint-disable.test.mjs",
  "method": "testUnregisteredDisableLineExposed"
}
```

##### SC-04 未登记的下一行禁用逐条报错

对应规格：SPEC-02（两种注释形态与说明文字）。输入：行注释形态（带 `-- 说明文字`）与块注释形态的 disable-next-line 各一条、均未登记。预期：恰好 2 条 unregisteredDisable，各落在指令位置，消息含各自被禁规则 ID；说明文字不参与匹配。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-eslint-disable.test.mjs",
  "method": "testUnregisteredDisableNextLineReported"
}
```

### SPEC-03 整文件与范围禁用一律报错

规格原文：SPEC-03 整文件与范围禁用一律报错：eslint-disable 与 eslint-enable 指令（整文件或范围禁用对，不论是否列出规则 ID）一律报 wholeOrRangeDisable，不可登记豁免；范围禁用对中的 disable 与 enable 各报一条；诊断落在指令所在位置。

#### 异常流程（块形态指令不可漂白）

##### SC-05 整文件与范围禁用一律报错

对应规格：SPEC-03（不可登记豁免）、SPEC-06（登记只作用于行内形态）。输入：文件首部整文件禁用、中部 disable…enable 范围禁用对、尾部全量 enable 共四条块形态指令；同时登记一条 no-console 的行内豁免（被同规则行内指令真实消耗）。预期：恰好 4 条 wholeOrRangeDisable 落在四条块形态指令所在行；no-console 登记只放行行内指令，同规则的整文件禁用照报——登记对块形态无效。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-eslint-disable.test.mjs",
  "method": "testWholeFileAndRangeDisableReported"
}
```

### SPEC-04 未指定规则 ID 的行内禁用报错

规格原文：SPEC-04 未指定规则 ID 的行内禁用报错：eslint-disable-line / eslint-disable-next-line 未列任何规则 ID（即禁用全部规则）报 allRulesDisable，消息指引明确单一规则 ID 并登记；诊断落在指令所在位置。按 ESLint 官方指令过滤机制，无规则 ID 的 disable-line 作用面为本行全部规则（含本审查规则），该形态的本行诊断随之移入 suppressedMessages（经 Linter.getSuppressedMessages 可核对），disable-next-line 形态的常规输出不受影响。

#### 异常流程（全禁形态）

##### SC-06 未指定规则 ID 的行内禁用报全禁诊断

对应规格：SPEC-04。输入：下一行禁用与行尾禁用（块注释形态）各一条、均不列规则 ID。预期：下一行形态报 allRulesDisable 落在指令位置（第 1 行第 1 列）；无规则 ID 的 disable-line 作用面为本行全部规则（含本审查规则），其本行诊断按 ESLint 官方过滤机制移入 suppressedMessages（经 Linter.getSuppressedMessages 核对）；两种形态各报一条，消息指引明确规则 ID 并登记。修订说明：原预期要求 disable-line 形态在常规输出可见，与官方 applyDisableDirectives 过滤机制冲突（开发侧实证不可由任何实现达成），已按官方口径修订并同步 SPEC-04。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-eslint-disable.test.mjs",
  "method": "testUnspecifiedRuleIdDisableReported"
}
```

### SPEC-05 禁用本规则一律报错

规格原文：SPEC-05 禁用本规则一律报错：规则列表含 atb/no-unregistered-eslint-disable 的指令（行内、整文件、范围形态均算）一律报 selfDisable，不可登记豁免；同一指令同时命中多项禁令时按 selfDisable > wholeOrRangeDisable > allRulesDisable > unregisteredDisable 只报一条最具体诊断。此类诊断统一报在文件级位置（第 1 行第 1 列），以规避 disable-line 形态按行压制；但按 ESLint 官方指令过滤机制（指令作用面覆盖报告位置时报告移入 suppressedMessages），两处角落——位于文件首字符（第 1 行第 1 列起）的整文件禁用、第 1 行的 disable-line 禁用本规则——的报告进入 suppressedMessages（经 Linter.getSuppressedMessages 可核对），其余位置在常规诊断可见。

#### 异常流程（自禁用矩阵与官方过滤角落）

##### SC-07 禁用本规则的指令报文件级自禁用诊断

对应规格：SPEC-05（四种形态、文件级报告位置）。输入：第 2 行起依次为行尾、下一行、整文件、enable 四种形态禁用本规则自身。预期：恰好 4 条 selfDisable，统一报第 1 行第 1 列，常规输出可见（避开 disable-line 按行压制的位置），消息标明指令试图禁用的规则。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-eslint-disable.test.mjs",
  "method": "testSelfDisableReportedAtFileLevel"
}
```

##### SC-08 首字符角落的自禁用进入被压制消息

对应规格：SPEC-05（官方过滤机制的两处角落口径）。输入：文件首字符起的整文件自禁用、第 1 行的行尾自禁用（disable-line 作用面覆盖第 1 行第 1 列的报告位置）。预期：两种场景常规输出均无诊断，suppressedMessages 各含一条 selfDisable——报告存在但被官方机制移出常规输出，口径如实固定、不留暗坑。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-eslint-disable.test.mjs",
  "method": "testSelfDisableCornerLandsInSuppressedMessages"
}
```

##### SC-09 试图登记豁免本规则被拒绝

对应规格：SPEC-05（不可豁免）、SPEC-06（装配校验）。输入：entries 登记一项 ruleId 为本规则的条目。预期：规则以明确错误拒绝装配，错误信息点明本规则不可豁免。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-eslint-disable.test.mjs",
  "method": "testSelfRegistrationRejected"
}
```

### SPEC-06 登记精确匹配、一次性使用与装配校验

规格原文：SPEC-06 登记精确匹配、一次性使用与装配校验：豁免登记的唯一入口是规则选项 entries（配置工厂选项 eslintDisableEntries，缺省空数组），每项含 file（项目相对 posix 路径，绝对路径明确拒绝）、ruleId（单个规则 ID）、line（目标源码行全文）与 description（用途说明，必填），四个字段都必须是非空字符串，缺字段、空串或非法形态在规则装配时以明确错误拒绝；登记按「文件 + 规则 ID + 目标行文本」三元组精确匹配——目标行文本是去除首尾空白后的完整源码行（disable-line 从本行移除指令注释后的剩余文本，disable-next-line 取指令下一行原文）；匹配即消耗，一条登记只放行一次，同形指令再次出现按未登记报（多规则指令的每个规则 ID 各自消耗一条登记）；登记只在其登记文件内生效，其他文件的同类指令照报；ruleId 为 atb/no-unregistered-eslint-disable 的登记项装配时明确拒绝（本规则不可豁免）。

#### 正常流程（登记生效、按文件绑定）

##### SC-10 精确登记的单行豁免真实生效

对应规格：SPEC-02（登记门槛放行）、SPEC-06（三元组精确匹配、真实案例）。输入：真实 createConfig（传入 eslintDisableEntries）检查内存夹具——空 catch 行尾 disable-line 豁免 atb/no-silent-catch，登记条目按「文件 + 规则 ID + 去指令注释后的完整目标行」精确登记（来源案例：idiom-defense 预览页 setPointerCapture 的预期释放 catch）。预期：登记后无任何诊断（底层吞错被豁免、审查无报告）；同一文件缺登记时恰好 1 条 unregisteredDisable。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-eslint-disable.test.mjs",
  "method": "testRegisteredExemptionSuppressesViolation"
}
```

##### SC-13 登记按文件绑定不跨文件生效

对应规格：SPEC-06（文件键绑定）、SPEC-07（他文件登记不参与本文件过期核对）。输入：登记 src/app.js 的「atb/no-silent-catch + const flagged = 1;」，同一指令与目标行出现在 src/other.js。预期：登记文件放行且无过期报告；其他文件恰好 1 条 unregisteredDisable，登记不跨文件生效。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-eslint-disable.test.mjs",
  "method": "testRegistrationBoundToFile"
}
```

#### 异常流程（一次性消耗、逐 ID、装配校验）

##### SC-11 登记一次性消耗后重复指令照报

对应规格：SPEC-06（一条登记只放行一次）。输入：两条目标行文本完全相同（f_step(flag);）的行尾禁用；先登记一条，再登记两条同形条目对照。预期：单条登记时第二条指令报 unregisteredDisable（落在第 3 行）；两条登记时全部放行。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-eslint-disable.test.mjs",
  "method": "testRegistrationConsumedOnce"
}
```

##### SC-12 多规则指令逐规则 ID 登记

对应规格：SPEC-06（多规则指令每个 ID 单独登记）。输入：一条行尾禁用同时列 atb/no-silent-catch 与 no-unused-expressions。预期：只登记前者时报 1 条 unregisteredDisable 且消息含 no-unused-expressions；两个 ID 各登记一条后放行。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-eslint-disable.test.mjs",
  "method": "testMultiRuleDirectivePerIdRegistration"
}
```

##### SC-14 非法登记条目在装配时明确拒绝

对应规格：SPEC-06（四字段校验、绝对路径拒绝）。输入：缺 description、line 为空串、ruleId 为数字、file 为绝对路径四种非法条目。预期：各自以明确错误拒绝装配，错误信息点名缺失或非法字段。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-eslint-disable.test.mjs",
  "method": "testEntryValidationFailsLoud"
}
```

### SPEC-07 过期登记报错

规格原文：SPEC-07 过期登记报错：登记文件内没有任何指令匹配到该登记（源码行变动、规则 ID 变动、指令已删除或登记重复残留）时，在该文件报 staleEntry，诊断报文件级位置（第 1 行第 1 列），消息含登记文件、规则 ID 与登记行文本，指引更新或移除登记。

#### 异常流程（过期与残留）

##### SC-15 过期与残留登记报文件级诊断

对应规格：SPEC-07（三种过期形态）、SPEC-06（一次性消耗的残留面）。输入：登记行文本与源码实际行不一致（源码已改）、登记规则 ID 与指令实际禁用规则不一致、同形重复登记只被消耗一条三种形态。预期：前两形态各报 1 条 staleEntry（第 1 行第 1 列，消息含规则 ID 与登记行文本）加各自的 unregisteredDisable；重复残留形态只报 1 条 staleEntry，被消耗那条不报。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-eslint-disable.test.mjs",
  "method": "testStaleRegistrationReported"
}
```

### SPEC-08 只分析真实注释与真实指令形态

规格原文：SPEC-08 只分析真实注释与真实指令形态：只有解析器产出的真实注释按指令识别（注释值去除起始空白后以 eslint-disable / eslint-enable 指令家族开头，同 ESLint 官方指令文法）；字符串字面量、模板串中的示例文本，以及提及 eslint-disable 字样但不是指令开头的普通注释一律不触发。

#### 正常流程（误报面核验）

##### SC-16 字符串与非指令注释不触发审查

对应规格：SPEC-08。输入：字符串字面量中的指令示例、提及 eslint-disable 字样的说明注释、带空格的非指令文法注释（行注释形态；同文法的块注释会被 ESLint 按内联配置指令解析而报解析错误，不属于「非指令注释」样例）。预期：无任何诊断。修订说明：原样例块注释 `/* eslint disable：带空格不是指令文法 */` 本身是 ESLint 内联配置指令（官方解析报 fatal），换行注释形态后官方与本规则均安全忽略，SPEC-08 的规格行为不变。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-eslint-disable.test.mjs",
  "method": "testStringExamplesAndNonDirectivesIgnored"
}
```

### SPEC-09 文档与接入示例

规格原文：SPEC-09 文档与接入示例：README 收录规则说明、集中登记示例（工厂 eslintDisableEntries 写法，登记示例含真实案例——idiom-defense 预览页曾在 setPointerCapture 的 catch 上用 eslint-disable-next-line 豁免 atb/no-silent-catch——的登记条目形态）与手动接入示例（不经工厂、plugins 注册后直接启用）；本单不涉及界面改动。

#### 正常流程（文档核验）

##### SC-17 README 说明集中登记与手动接入

对应规格：SPEC-09。输入：仓库根真实 README.md（lite-fs mock 排除仓库根，读取透传真实文件），工厂入口真实可用。预期：README 收录规则名、工厂登记选项 eslintDisableEntries 及含真实案例（豁免 atb/no-silent-catch）的登记示例，并给出手动接入方式。

```code-ref-js
{
  "path": "scripts/tests/export/no-unregistered-eslint-disable.test.mjs",
  "method": "testReadmeDocumentsRegistrationAndWiring"
}
```
