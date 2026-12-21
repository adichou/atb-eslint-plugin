# REQ-20261215-002 集中管理 ESLint 行内禁用指令

- 状态：submitted（待人工接受）
- 创建：2026-12-15T01:01:19.697Z

## 描述

参考 atb-swift-lint 的 no_unregistered_swiftlint_disable，在 atb-eslint-plugin 新增 atb/no-unregistered-eslint-disable，由配置工厂默认启用，统一审查受检 JS/TS 源码中的 ESLint 禁用注释。必要豁免必须在该规则的项目级配置中逐条登记。

验收标准

1. 未登记的 eslint-disable-line、eslint-disable-next-line 报错。整文件或范围禁用、未指定规则 ID 的禁用以及试图禁用本规则的指令一律报错。只分析真实注释，字符串中的示例不触发。
2. 白名单按项目相对路径、单个规则 ID 和去除缩进及指令注释后的完整目标源码行精确匹配。一个登记只允许匹配一次。多规则指令中的每个 ID 必须单独登记。源码或规则 ID 变动后须更新登记。
3. 通过真实 ESLint 验证未登记的指令不能隐藏违规，精确登记的单行豁免仍能生效，并覆盖指令试图屏蔽本规则、范围禁用、重复和过期登记。诊断标明位置与规则 ID。
4. 文档给出集中配置示例及手动接入方式。来源为 idiom-defense 预览页曾在 setPointerCapture 的 catch 上使用 eslint-disable-next-line 豁免 atb/no-silent-catch。

## 背景

ESLint 允许在源码里写行内禁用注释（`// eslint-disable-line 规则ID`、`// eslint-disable-next-line 规则ID`）跳过对某一行或下一行的检查，也支持 `/* eslint-disable */` 这类整文件/范围禁用。行内禁用本身是正当工具——例如第三方控件在未捕获指针时释放会抛错，catch 为空属预期行为，需要豁免 atb/no-silent-catch（idiom-defense 预览页的真实案例）——但当前这套插件对禁用注释没有任何管理：

- 项目里哪些行禁用了哪些规则、为什么禁用，没有集中清单，评审时只能逐处翻源码；
- 源码或规则 ID 改动后，禁用注释可能悄悄失效或错位，没人发现；
- 整文件禁用、不指定规则 ID 的"全禁"这类大范围掩盖写法没有拦截；
- 没有机制防止"用禁用指令把审查规则本身关掉"。

姊妹项目 atb-swift-lint 已有同类规则 no_unregistered_swiftlint_disable（豁免必须按「规则 + 目标行」登记，且每条登记只能用一次），ESLint 侧缺一个同构的机制。

## 痛点

1. **豁免无登记、无理由**：行内禁用散落在源码里，没有集中的白名单和用途说明，评审看不到豁免依据，也无法快速盘点全项目豁免了什么。
2. **豁免会过期**：登记语义缺失导致源码行或规则 ID 变动后，禁用指令要么悄悄失效（违规重新出现却无人察觉登记该更新了），要么错豁免到别的行。
3. **大范围掩盖无人拦截**：整文件禁用（`eslint-disable`）、范围禁用（`eslint-disable … eslint-enable`）和不指定规则 ID 的禁用（关闭全部规则）掩盖面大，当前没有规则报错。
4. **审查规则可被内联关闭**：禁用指令可以指向本规则自身，缺乏"禁止禁用审查者"的防线。

## 规格

- SPEC-01 规则注册面与检测范围：插件注册规则 atb/no-unregistered-eslint-disable；配置工厂默认在 JS 与 TS 两个受管文件家族（js/mjs/cjs 与 ts/tsx，同名同参）以 error 接线本规则，检测面覆盖全部受管源码——含根配置 eslint.config.mjs 与测试目录文件，内置忽略层八层范围不变；规则不经工厂也可手动接入（plugins 注册后按 'atb/no-unregistered-eslint-disable' 启用）。
- SPEC-02 未登记行内禁用报错：eslint-disable-line 与 eslint-disable-next-line（行注释与块注释两种注释形态；规则列表可带 `-- 说明文字`，说明文字只随诊断展示、不参与登记匹配）按指令列出的每个规则 ID 逐个核对登记；未登记（无匹配登记、登记已耗尽、登记文件不符或目标行文本不符）时报 unregisteredDisable，一条缺失的规则 ID 报一条诊断；诊断落在指令所在位置（行、列），消息含被禁规则 ID 并给出登记指引。
- SPEC-03 整文件与范围禁用一律报错：eslint-disable 与 eslint-enable 指令（整文件或范围禁用对，不论是否列出规则 ID）一律报 wholeOrRangeDisable，不可登记豁免；范围禁用对中的 disable 与 enable 各报一条；诊断落在指令所在位置。
- SPEC-04 未指定规则 ID 的行内禁用报错：eslint-disable-line / eslint-disable-next-line 未列任何规则 ID（即禁用全部规则）报 allRulesDisable，消息指引明确单一规则 ID 并登记；诊断落在指令所在位置。按 ESLint 官方指令过滤机制，无规则 ID 的 disable-line 作用面为本行全部规则（含本审查规则），该形态的本行诊断随之移入 suppressedMessages（经 Linter.getSuppressedMessages 可核对），disable-next-line 形态的常规输出不受影响。
- SPEC-05 禁用本规则一律报错：规则列表含 atb/no-unregistered-eslint-disable 的指令（行内、整文件、范围形态均算）一律报 selfDisable，不可登记豁免；同一指令同时命中多项禁令时按 selfDisable > wholeOrRangeDisable > allRulesDisable > unregisteredDisable 只报一条最具体诊断。此类诊断统一报在文件级位置（第 1 行第 1 列），以规避 disable-line 形态按行压制；但按 ESLint 官方指令过滤机制（指令作用面覆盖报告位置时报告移入 suppressedMessages），两处角落——位于文件首字符（第 1 行第 1 列起）的整文件禁用、第 1 行的 disable-line 禁用本规则——的报告进入 suppressedMessages（经 Linter.getSuppressedMessages 可核对），其余位置在常规诊断可见。
- SPEC-06 登记精确匹配、一次性使用与装配校验：豁免登记的唯一入口是规则选项 entries（配置工厂选项 eslintDisableEntries，缺省空数组），每项含 file（项目相对 posix 路径，绝对路径明确拒绝）、ruleId（单个规则 ID）、line（目标源码行全文）与 description（用途说明，必填），四个字段都必须是非空字符串，缺字段、空串或非法形态在规则装配时以明确错误拒绝；登记按「文件 + 规则 ID + 目标行文本」三元组精确匹配——目标行文本是去除首尾空白后的完整源码行（disable-line 从本行移除指令注释后的剩余文本，disable-next-line 取指令下一行原文）；匹配即消耗，一条登记只放行一次，同形指令再次出现按未登记报（多规则指令的每个规则 ID 各自消耗一条登记）；登记只在其登记文件内生效，其他文件的同类指令照报；ruleId 为 atb/no-unregistered-eslint-disable 的登记项装配时明确拒绝（本规则不可豁免）。
- SPEC-07 过期登记报错：登记文件内没有任何指令匹配到该登记（源码行变动、规则 ID 变动、指令已删除或登记重复残留）时，在该文件报 staleEntry，诊断报文件级位置（第 1 行第 1 列），消息含登记文件、规则 ID 与登记行文本，指引更新或移除登记。
- SPEC-08 只分析真实注释与真实指令形态：只有解析器产出的真实注释按指令识别（注释值去除起始空白后以 eslint-disable / eslint-enable 指令家族开头，同 ESLint 官方指令文法）；字符串字面量、模板串中的示例文本，以及提及 eslint-disable 字样但不是指令开头的普通注释一律不触发。
- SPEC-09 文档与接入示例：README 收录规则说明、集中登记示例（工厂 eslintDisableEntries 写法，登记示例含真实案例——idiom-defense 预览页曾在 setPointerCapture 的 catch 上用 eslint-disable-next-line 豁免 atb/no-silent-catch——的登记条目形态）与手动接入示例（不经工厂、plugins 注册后直接启用）；本单不涉及界面改动。

## 验收标准

- [ ] SPEC-01：规则在插件注册面可用，配置工厂默认两家族 error 接线、entries 透传（验收标准 1 的前提）。
- [ ] SPEC-02/06：未登记的 eslint-disable-line、eslint-disable-next-line 报错；白名单按项目相对路径、单个规则 ID、去缩进及指令注释后的完整目标源码行精确匹配；一条登记只匹配一次；多规则指令逐 ID 登记（验收标准 1、2）。
- [ ] SPEC-03/04/05：整文件或范围禁用、未指定规则 ID 的禁用、试图禁用本规则的指令一律报错，且不可登记豁免；无规则 ID 的 disable-line 形态按官方过滤口径其诊断进入 suppressedMessages（SPEC-04，与 SPEC-05 角落口径同机制）（验收标准 1）。
- [ ] SPEC-08：只分析真实注释，字符串中的示例不触发（验收标准 1）。
- [ ] SPEC-06/07：源码或规则 ID 变动后旧登记报过期（staleEntry），须更新登记；重复登记残留同样报出（验收标准 2、3 的"过期登记"）。
- [ ] SPEC-02/06/07：全部经真实 ESLint 验证——未登记指令不能悄悄隐藏违规（隐藏行为本身被报出），精确登记的单行豁免真实生效（底层违规消失且审计无报告），覆盖禁本规则、范围禁用、重复使用与过期登记；诊断标明位置与规则 ID（验收标准 3）。
- [ ] SPEC-09：README 有集中配置示例与手动接入方式，含真实案例的登记写法（验收标准 4）。

## 界面展示

不涉及界面改动：本单是 ESLint 插件的静态分析规则（行内禁用指令登记审查），交付物为规则实现、配置工厂接线与文档，不涉及任何界面布局、控件交互或状态反馈，故无 ui-demo.html 可交互演示。

## 交付与恢复说明

- 本单交付物为插件新规则 + 配置工厂接线 + 文档；使用方升级插件后规则默认生效，如既有代码存在未登记的禁用指令，按诊断逐处登记或清理指令即可恢复通过（豁免登记写在项目 eslint.config.mjs 的 createConfig({ eslintDisableEntries: [...] })）。
- 本仓（atb-eslint-plugin）自检复用公共工厂：当前源码无任何 eslint-disable 注释（2026-12-21 已核查），规则合入后自检无需登记条目。
