# 设计 — REQ-20261215-002 集中管理 ESLint 行内禁用指令

> 由 Agent 在 /dev 开发前补充，人可随时批注。

## 背景

行内禁用注释（eslint-disable-line / eslint-disable-next-line / eslint-disable / eslint-enable）目前在本插件管辖面内完全不受审查：豁免无集中清单、无用途说明，源码或规则 ID 变动后登记语义缺失，大范围掩盖写法（整文件/范围/全规则禁用）无人拦截，禁用指令还可以指向审查规则自身。姊妹项目 atb-swift-lint 的 no_unregistered_swiftlint_disable 已验证「豁免按规则 + 目标行登记、一条登记用一次」的机制可行，本单把同构机制带到 ESLint 侧。

## 方案

### 规则实现（scripts/rules/no-unregistered-eslint-disable.mjs）

- **路径锚定**：复用 `i_projectRootOf`（受检文件向上找最近 package.json）与 `i_testPathInside`，登记文件按项目相对 posix 路径归一——与 no-unregistered-browser-global-export 同款（REQ-20261217-001 先例）。
- **指令识别**：`sourceCode.getAllComments()` 取全部真实注释，注释值 trimStart 后按 ESLint 官方指令文法判断（eslint-disable / eslint-disable-line / eslint-disable-next-line / eslint-enable 后随空白或行尾；规则列表以逗号/空白分隔，`--` 之后为说明文字）。自行实现等价判断，不复制 ESLint 源码文件、不引入新依赖。
- **目标行文本**：经 `sourceCode.lines` 取原文；disable-line 从本行移除指令注释全文后 trim，disable-next-line 取下一行原文 trim。
- **登记消耗**：按「file + ruleId + line」三元组建 Map 计数；指令匹配即减一，计数耗尽后再匹配按未登记报。
- **诊断分派（每条指令至多一条最具体诊断）**：规则列表含本规则 ID → selfDisable（报 Program，第 1 行第 1 列）；块形态 disable/enable → wholeOrRangeDisable（报指令位置）；行内形态无规则 ID → allRulesDisable（报指令位置）；行内形态逐 ID 核对登记，缺失逐条报 unregisteredDisable（报指令位置，消息含被禁规则 ID）。
- **过期登记**：Program:exit 汇总本文件内未被任何指令消耗的 entries（file 匹配本文件的），逐条报 staleEntry（Program 位置，消息含文件、规则 ID 与登记行文本）。
- **装配校验（fail-loud）**：entries 逐项要求 file/ruleId/line/description 四个非空字符串字段；file 为绝对路径、ruleId 为 atb/no-unregistered-eslint-disable 的登记项以明确错误拒绝——与 no-unregistered-browser-global-export 的 description 必填校验同款风格。

### 配置工厂接线（scripts/config.mjs）

- 新增选项 `eslintDisableEntries`（缺省 `[]`，工厂层只做 `Array.isArray` 校验，条目深校验由规则装配完成——browserGlobalEntries 同款分层）。
- 在 `f_familyBlocks` 内新增规则块，JS 与 TS 两家族同名同参 `['error', { entries: eslintDisableEntries }]`，家族间 files 互不重叠，不新增 ignores。

### 文档（README.md / GUIDE.md / README_en.md 等按仓库文档约定同步）

- 集中登记示例（工厂 eslintDisableEntries）与手动接入示例（plugins 注册后直接启用）；登记示例含真实案例（setPointerCapture 的 catch 豁免 atb/no-silent-catch）的条目形态。

**开源选型（REQ-20260909-015）**：已评估 eslint-plugin-eslint-comments（其 no-use 只能按规则开关行内指令，不支持「文件 + 规则 + 行文本」一次性登记语义）等现成库，均无登记面能力；本规则的登记语义需与 atb-swift-lint 同构，引入成本高于自研，故自研。不引入新 npm 依赖，不创建 licenses.md。

## 风险与边界

1. **自禁用诊断的可见性受 ESLint 官方过滤机制约束**（已用 ESLint 9.39.4 Linter 探针实测）：指令作用面覆盖报告位置时报告进入 suppressedMessages。本规则把 selfDisable 统一报在 Program（第 1 行第 1 列）以规避 disable-line 的按行压制，但两处角落仍不可见——文件首字符起的整文件禁用、第 1 行的 disable-line 禁用本规则。规格（SPEC-05）如实记载该口径，用例经 Linter.getSuppressedMessages 核对角落行为，不声称常规输出可见。不采用非官方手段（如伪造第 0 列位置）绕过官方过滤。
2. **已删除文件或从未受检文件的过期登记没有报告面**：规则按文件核对，文件不存在时其登记无从报告；清单级清理依赖人工或后续需求（已列入用例文档未覆盖范围）。
3. **多规则指令含本规则 ID 时只报 selfDisable**：该指令整体必须改写，同指令内其他规则 ID 的登记核对不再进行——避免一处多报，属明确取舍。
4. **行尾空白与 CRLF**：目标行文本 trim 已覆盖行尾空白与 `\r`；BOM 文件未专项验证，README 规格未承诺，用例不覆盖（待确认项，列入用例文档未覆盖范围）。
5. **块形态指令即使登记了同规则同行的条目也照报**（wholeOrRangeDisable 先于登记核对）：登记条目对块形态无效，防止用登记漂白整文件禁用。
6. **无规则 ID 的 disable-line 形态诊断进被压制消息**（SPEC-04 角落，与风险 1 同一官方机制）：该形态作用面为本行全部规则，本规则报在该行的 allRulesDisable 按官方过滤移入 suppressedMessages，disable-next-line 形态常规输出可见。规格（SPEC-04）与用例（SC-06）按官方口径如实记载，经 Linter.getSuppressedMessages 核对，不伪造位置绕过。
7. **测试夹具与官方机制的隔离**（scripts/tests/export/no-unregistered-eslint-disable.test.mjs 的 f_verify）：注册完整真实 atb 插件——指令引用的规则 ID（如 atb/no-silent-catch）必须可解析，只注册本单规则时 ESLint 会追加「rule not found」错误消息污染断言；按官方公开选项关闭未用指令报告（linterOptions.reportUnusedDisableDirectives: 'off'，缺省 warn 属 ESLint 独立机制，与本单被审规则无关）。两处均为夹具装配修正，不弱化任何被审断言（2026-12-21 开发侧交回分析 run-20261221-011 实证后修订）。
