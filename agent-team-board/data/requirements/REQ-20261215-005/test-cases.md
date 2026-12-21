# 测试用例 — REQ-20261215-005 测试注释规则逐项检查四要素；规则报错文案自带要求并引用参考文档，文档路径可配置

> v2 分析（refine-A5，2026-12-21）：本文登记本单新行为的红灯用例；实现完成后红灯转绿。规格全文见条目 README。
> v2 重新分析（refine-A13，2026-12-21，第 1 次交回后）：按开发实测留证修订 4 条用例的编码缺陷——SC-09/SC-10/SC-12 与 TS 家族文档路径跟随用例把 `assert.doesNotThrow/doesNotReject` 的返回值当 config/ESLint 实例用（Node 该 API 成功时恒返回 undefined），改为直接赋值，断言语义不变；17 个引用块沿用首轮登记原文（详见「用例影响」表末四行）。

## 用例统计

- **总数 19**：红灯登记 17（SC-01～SC-03、SC-06～SC-19，全部为 code-ref-js 具名用例引用）+ 护栏 2（SC-04、SC-05，现状即绿、实现后仍绿，不登记引用）。
- 按规格：SPEC-01 → SC-01～SC-05；SPEC-02 → SC-06～SC-07；SPEC-03 → SC-08～SC-13；SPEC-04 → SC-14～SC-19；SPEC-05 → 豁免（见下）。
- 涉及测试文件：`scripts/tests/export/test-comment-elements.test.mjs`（新增，SC-01～SC-13）、`scripts/tests/export/rule-doc-citation.test.mjs`（新增，SC-14～SC-19）。
- 装配口径：沿 `config-item-number.test.mjs` 的既有模式——`i_createFixture` 内存卷夹具 + `createConfig()` 过滤目标规则块 + 真实 `Linter.verify`；每例独立项目并在 finally 中 `fs.t_unmock()`。litenvi 能力全部走项目已声明依赖（lite-fs），无新增缺口。
- **执行命令与红绿记录（首轮登记，refine-A5，2026-12-21）**：
  - `npx eslint scripts/tests/export/test-comment-elements.test.mjs scripts/tests/export/rule-doc-citation.test.mjs --max-warnings 0` → 0 错误 0 警告。
  - `node --test scripts/tests/export/test-comment-elements.test.mjs scripts/tests/export/rule-doc-citation.test.mjs` → 19 例：17 红（均为 `ERR_ASSERTION` 断言红灯，对应行为未实现）+ 2 绿（护栏）。
  - 全仓 `npm run lint` 当前有 1 条**基线遗留**错误（typescript 运行时依赖未被直接导入，`atb/no-unused-runtime-dependencies-in-package`）；经 stash 验证在本工作区基线提交（c4bda2b）上即已存在，与本单改动无关，主仓 dev 分支无此错误。本单不处理、不借此放宽任何规则。
- **执行命令与红绿记录（重新分析修订后复核，refine-A13，2026-12-21；实现已随交回停放在工作区，停放提交 7b72d18）**：
  - `node --test scripts/tests/export/test-comment-elements.test.mjs scripts/tests/export/rule-doc-citation.test.mjs` → **19 例全绿**（登记用例 SC-01～SC-03、SC-06～SC-13 与护栏 SC-04/SC-05，含修订后的 SC-09/SC-10/SC-12）。
  - `node --test scripts/tests/export/config-typescript-tests.mjs` → **29 例全绿**（含修订后的 TS 文档路径跟随用例）。
  - `node --test scripts/tests/export/config-item-number.test.mjs scripts/tests/export/test-rule-categories.test.mjs scripts/tests/export/test-quality-categories.test.mjs` → 105 例全绿（开发侧契约修订后保持绿）。
  - `npm test` 全量 → **1391 例全绿，0 红**（首轮 4 条缺陷用例修订后全部转绿）。
  - `npm run lint` → 0 错误 0 警告（首轮记录的基线遗留错误在当前 HEAD 已不存在）。

### 用例影响（规格对既有用例的修订清单）

| 用例编号与名称 | 实际文件/方法 | 对应规格变化 | 受影响输入、预期或副作用 | 修订动作及原因 | 本轮执行命令 |
| --- | --- | --- | --- | --- | --- |
| 注册表 missingScenario→missingElements | scripts/tests/rule-groups.mjs `i_MESSAGE_RULES` | SPEC-01 | messageId 名称契约变更 | 修改：注册表随新契约更新 | 随引用方测试执行 |
| 8 行工厂开关矩阵 | scripts/tests/export/config-item-number.test.mjs `testFactoryItemNumberBehavior` | SPEC-01 | 夹具注释一句「场景」在实现后会新增 missingElements；「关闭编号检查仍要求非空注释」期望 missingScenario→missingElements | 修改：夹具注释升级四要素（其余行保持今明皆绿）；该行期望重命名 | `node --test scripts/tests/export/config-item-number.test.mjs` → 13 绿 1 红（契约红） |
| 13 类诊断归属矩阵 | scripts/tests/export/test-rule-categories.test.mjs `testCategoryDiagnosticOwner` | SPEC-01 | missingScenario 行重命名；3 行夹具注释需四要素避免实现后串扰 | 修改：重命名 + 注释升级 | `node --test scripts/tests/export/test-rule-categories.test.mjs` → 15 绿 1 红（契约红） |
| 75 例质量回归矩阵 | scripts/tests/export/test-quality-categories.test.mjs `testQualityCategoryScenario` | SPEC-01/02 | f_case 助手与 13 处内联夹具注释一句「场景」实现后新增 missingElements；2 处 missingScenario 期望重命名 | 修改：助手与内联注释升级四要素；2 处期望重命名 | `node --test scripts/tests/export/test-quality-categories.test.mjs` → 73 绿 2 红（契约红） |
| TS 家族缺注释用例 | scripts/tests/export/config-typescript-tests.mjs `test_invalid_真实_ESLint_ts_测试缺紧邻注释命中` | SPEC-01 | missingScenario→missingElements | 修改：messageId 重命名 | `node --test scripts/tests/export/config-typescript-tests.mjs` → 27 绿 2 红（契约红） |
| TS referencesDir 接线（新增） | 同文件 `test_invalid_真实_ESLint_ts_测试文档路径跟随自定义值` | SPEC-03 | TS 家族块与 JS 同名同参，需防单侧漏传 | 新增：自定义路径跟随断言 | 同上 |
| SC-09 自定义 referencesDir 路径跟随（重新分析修订，refine-A13） | scripts/tests/export/test-comment-elements.test.mjs `testCustomReferencesDirInMessage` | 规格未变 | 用例编码缺陷：把 `assert.doesNotThrow` 的返回值当 config 用，该返回值恒为 undefined，`Linter.verify(code, undefined)` 无诊断，任何实现下无法转绿 | 重新分析修订：`config` 改为直接赋值 `createConfig({ referencesDir: 'docs/atb' }).filter(...)`，断言语义不变（工厂抛错即测试失败，后续断言验真实行为） | 修订后 19 例全绿（见第二轮红绿记录） |
| SC-10 自定义 referencesDir 透传衍生规则（重新分析修订，refine-A13） | 同文件 `testCustomReferencesDirFlowsToDerivedRules` | 规格未变 | 同上（config 恒 undefined，找不到 realTimer 诊断） | 同上（直接赋值） | 同上 |
| SC-12 缺省与显式默认值等价（重新分析修订，refine-A13） | 同文件 `testDefaultReferencesDirEquivalent` | 规格未变 | 同上（`withDefault` 恒 undefined，`deepEqual(createConfig(), undefined)` 恒败） | 同上（直接赋值） | 同上 |
| TS 文档路径跟随用例（重新分析修订，refine-A13） | scripts/tests/export/config-typescript-tests.mjs `test_invalid_真实_ESLint_ts_测试文档路径跟随自定义值` | 规格未变 | 同上（`await assert.doesNotReject(...)` 恒返回 undefined，`eslint.lintText` 抛 TypeError；且 `f_eslint` 本为同步工厂） | 同上（改为 `f_eslint({ referencesDir: 'docs/atb-ts' })` 直接赋值） | 修订后 29 例全绿（见第二轮红绿记录） |
| 仓内存量用例注释（约 300 处） | scripts/tests 下各测试文件自身注释 | SPEC-05 | 实现后一句「场景」即报错，npm run lint 全红 | 开发期随实现一次补齐（用户已确认的上线节奏），分析阶段不预先改写 | `npm run lint` |

反查说明：按被改入口反查了全部引用面——`missingScenario` 的全部出现位置（5 个文件）、工厂测试块的全部消费测试（上表）均已列出；其余测试文件中出现的「场景：」均为用例自身注释（归 SPEC-05 开发期补齐），其夹具断言用 `.some()` 或按规则过滤，不与新诊断冲突，核查后不受影响。

## 具体用例

### SPEC-01 四要素逐项检查，缺任一项报 error 并点名缺项

> no-missing-test-comment 对每个测试用例的紧邻注释逐项检查「场景：」「输入：」「预期：」，缺任一项报 error，诊断 messageId 为 `missingElements`（替代原 `missingScenario`），文案点名缺失项；无注释视同三项全缺；「单号」沿用 requireItemNumberInTest 选项报 `missingItemNumber`；四要素齐全零诊断。

#### 正常流程

##### SC-01 缺「输入：」单项时点名只缺输入

- 对应规格：SPEC-01（缺单项点名、已具备项不点名）。
- 输入：仅含「场景：」「预期：」标记的紧邻注释。
- 预期：`missingElements` 一条，文案缺少段为「缺少：「输入：」」，不出现「缺少：「场景：」」「缺少：「预期：」」。
- 文件/方法：scripts/tests/export/test-comment-elements.test.mjs `testMissingInputElementNamed`。

```code-ref-js
{"path":"scripts/tests/export/test-comment-elements.test.mjs","method":"testMissingInputElementNamed"}
```

##### SC-02 缺「输入：」「预期：」两项时点名两项

- 对应规格：SPEC-01（缺多项点名）。
- 输入：仅含「场景：」标记的紧邻注释。
- 预期：`missingElements` 一条，缺少段为「缺少：「输入：」、「预期：」」。
- 文件/方法：scripts/tests/export/test-comment-elements.test.mjs `testMissingTwoElementsNamed`。

```code-ref-js
{"path":"scripts/tests/export/test-comment-elements.test.mjs","method":"testMissingTwoElementsNamed"}
```

##### SC-03 无紧邻注释视同三项全缺

- 对应规格：SPEC-01（无注释的口径与 messageId 更名）。
- 输入：无任何紧邻注释的用例。
- 预期：报 `missingElements`（不再报旧 `missingScenario`），缺少段依次点名三项。
- 文件/方法：scripts/tests/export/test-comment-elements.test.mjs `testNoCommentAllElementsNamed`。

```code-ref-js
{"path":"scripts/tests/export/test-comment-elements.test.mjs","method":"testNoCommentAllElementsNamed"}
```

##### SC-04 四要素齐全放行（护栏，不登记引用）

- 对应规格：SPEC-01（齐全零诊断，防误报）。
- 输入：场景/输入/预期/单号齐全的紧邻注释。
- 预期：目标规则零诊断。
- 护栏用例：现状即绿（现行规则只要求非空注释）、实现后仍绿，无红灯可登记，不写 code-ref 引用。
- 文件/方法：scripts/tests/export/test-comment-elements.test.mjs `testCompleteElementsPass`。

#### 异常流程

##### SC-05 单号要求沿用现状（护栏，不登记引用）

- 对应规格：SPEC-01（「单号」沿用 requireItemNumberInTest，仅缺单号只报一条）。
- 输入：三要素齐全、无单号的注释，工厂开启 requireItemNumberInTest。
- 预期：仅 `missingItemNumber` 一条，不产生 missingElements。
- 护栏用例：现状即绿，不写 code-ref 引用。
- 文件/方法：scripts/tests/export/test-comment-elements.test.mjs `testItemNumberOptionKept`。

### SPEC-02 报错文案自带四要素写法

> missingElements 与 missingItemNumber 文案直接写明写法：紧邻注释依次标注四项并说明每项写什么（场景＝验证什么，输入＝喂给的数据或操作，预期＝应观察到的结果，单号＝REQ-/BUG- 编号、无归属可省），missingItemNumber 另给格式示例。

#### 正常流程

##### SC-06 缺要素文案含四要素写法与含义

- 对应规格：SPEC-02（missingElements 文案自带写法）。
- 输入：仅含「场景：」「输入：」标记的紧邻注释（缺预期）。
- 预期：文案依次包含「场景：验证什么」「输入：喂给」「预期：应观察到」「单号：归属的 REQ-/BUG- 编号」与「无归属」字样。
- 文件/方法：scripts/tests/export/test-comment-elements.test.mjs `testMessageExplainsFourElements`。

```code-ref-js
{"path":"scripts/tests/export/test-comment-elements.test.mjs","method":"testMessageExplainsFourElements"}
```

#### 异常流程

##### SC-07 缺单号文案含单号格式与出处

- 对应规格：SPEC-02（missingItemNumber 文案自带写法与出处）。
- 输入：三要素齐全、无单号的注释，工厂开启 requireItemNumberInTest。
- 预期：文案含「REQ-YYYYMMDD-NNN」格式示例与默认目录 test-comments.md 出处。
- 文件/方法：scripts/tests/export/test-comment-elements.test.mjs `testItemNumberMessageExplainsFormat`。

```code-ref-js
{"path":"scripts/tests/export/test-comment-elements.test.mjs","method":"testItemNumberMessageExplainsFormat"}
```

### SPEC-03 配置工厂新增 referencesDir 选项

> createConfig 增加 referencesDir（默认 `agent-team-board/runtime/skills/references`），透传七条规则（JS/TS 同参）；非字符串或空字符串抛 TypeError；缺省与显式默认值等价；规则独立注册按同一默认值。

#### 正常流程

##### SC-08 缺省 referencesDir 时文案引用默认路径

- 对应规格：SPEC-03（默认值）+ SPEC-04（no-missing-test-comment 出处）。
- 输入：无紧邻注释的用例，工厂不传 referencesDir。
- 预期：文案含「见 agent-team-board/runtime/skills/references/test-comments.md › 写在哪、写什么」。
- 文件/方法：scripts/tests/export/test-comment-elements.test.mjs `testDefaultReferencesDirInMessage`。

```code-ref-js
{"path":"scripts/tests/export/test-comment-elements.test.mjs","method":"testDefaultReferencesDirInMessage"}
```

##### SC-09 自定义 referencesDir 时 no-missing-test-comment 路径跟随

- 对应规格：SPEC-03（工厂接受自定义值）。
- 输入：工厂传入 referencesDir 'docs/atb' 与无注释用例。
- 预期：文案含「见 docs/atb/test-comments.md › 写在哪、写什么」。
- 文件/方法：scripts/tests/export/test-comment-elements.test.mjs `testCustomReferencesDirInMessage`。

```code-ref-js
{"path":"scripts/tests/export/test-comment-elements.test.mjs","method":"testCustomReferencesDirInMessage"}
```

##### SC-10 自定义 referencesDir 透传到衍生规则

- 对应规格：SPEC-03（透传全部衍生规则）。
- 输入：工厂传入 referencesDir 'docs/atb'，夹具用例内调用 setTimeout。
- 预期：`realTimer` 文案含「见 docs/atb/test-writing.md › 测试设计原则」。
- 文件/方法：scripts/tests/export/test-comment-elements.test.mjs `testCustomReferencesDirFlowsToDerivedRules`。

```code-ref-js
{"path":"scripts/tests/export/test-comment-elements.test.mjs","method":"testCustomReferencesDirFlowsToDerivedRules"}
```

#### 异常流程

##### SC-11 非字符串或空字符串 referencesDir 明确报错

- 对应规格：SPEC-03（fail-loud 校验）。
- 输入：`''`、`1`、`null` 三种非法值。
- 预期：统一 TypeError，文案为「referencesDir 必须为字符串（相对项目根的参考文档目录，缺省 agent-team-board/runtime/skills/references）」。
- 文件/方法：scripts/tests/export/test-comment-elements.test.mjs `testInvalidReferencesDirRejected`。

```code-ref-js
{"path":"scripts/tests/export/test-comment-elements.test.mjs","method":"testInvalidReferencesDirRejected"}
```

##### SC-12 缺省与显式默认值产出一致

- 对应规格：SPEC-03（缺省兼容，现有消费项目无需迁移）。
- 输入：createConfig() 与 createConfig({ referencesDir: 默认值 })。
- 预期：两份配置 deepEqual。
- 文件/方法：scripts/tests/export/test-comment-elements.test.mjs `testDefaultReferencesDirEquivalent`。

```code-ref-js
{"path":"scripts/tests/export/test-comment-elements.test.mjs","method":"testDefaultReferencesDirEquivalent"}
```

##### SC-13 规则独立注册按缺省值引用出处

- 对应规格：SPEC-03（不经工厂手动注册的默认行为）。
- 输入：手动注册插件的裸 'error' 规则与无注释用例。
- 预期：文案含默认目录 test-comments.md 出处。
- 文件/方法：scripts/tests/export/test-comment-elements.test.mjs `testStandaloneRuleUsesDefaultDir`。

```code-ref-js
{"path":"scripts/tests/export/test-comment-elements.test.mjs","method":"testStandaloneRuleUsesDefaultDir"}
```

### SPEC-04 衍生规则的报错文案末尾补文档出处

> 七条规则的每条文案末尾追加「见 <referencesDir>/<文档名>.md › <章节名>」；每条规则取一个真实可触发的代表诊断断言出处（默认路径；自定义路径跟随由 SC-09/SC-10 覆盖）。

#### 正常流程

##### SC-14 no-wrong-access-level 引用 access-levels.md › 四个级别

- 对应规格：SPEC-04。
- 输入：生产文件内未导出且无 f_ 前缀的函数。
- 预期：`notFilePrivate` 文案含「见 agent-team-board/runtime/skills/references/access-levels.md › 四个级别」。
- 文件/方法：scripts/tests/export/rule-doc-citation.test.mjs `testAccessLevelRuleCitesAccessLevelsDoc`。

```code-ref-js
{"path":"scripts/tests/export/rule-doc-citation.test.mjs","method":"testAccessLevelRuleCitesAccessLevelsDoc"}
```

##### SC-15 no-out-of-level-access 引用 access-levels.md › 测试访问业务接口与 helper 接口的边界

- 对应规格：SPEC-04。
- 输入：测试文件导入并调用生产侧 i_ 接口。
- 预期：`testInternalAccess` 文案含对应出处。
- 文件/方法：scripts/tests/export/rule-doc-citation.test.mjs `testOutOfLevelRuleCitesAccessLevelsDoc`。

```code-ref-js
{"path":"scripts/tests/export/rule-doc-citation.test.mjs","method":"testOutOfLevelRuleCitesAccessLevelsDoc"}
```

##### SC-16 no-undeclared-entry-in-test 引用 test-entry.md › 入口从哪里读取

- 对应规格：SPEC-04。
- 输入：export 分区测试仅导入并使用声明面之外的模块。
- 预期：`missingExportEntry` 文案含「见 agent-team-board/runtime/skills/references/test-entry.md › 入口从哪里读取」。
- 文件/方法：scripts/tests/export/rule-doc-citation.test.mjs `testEntryRuleCitesTestEntryDoc`。

```code-ref-js
{"path":"scripts/tests/export/rule-doc-citation.test.mjs","method":"testEntryRuleCitesTestEntryDoc"}
```

##### SC-17 no-missing-bin-tests 引用 test-entry.md › 入口从哪里读取

- 对应规格：SPEC-04。
- 输入：清单 bin 声明 cli 命令且入口存在，bin 分区无守护用例（受检目标为根配置）。
- 预期：`missingBinTestFile` 文案含对应出处。
- 文件/方法：scripts/tests/export/rule-doc-citation.test.mjs `testMissingBinRuleCitesTestEntryDoc`。

```code-ref-js
{"path":"scripts/tests/export/rule-doc-citation.test.mjs","method":"testMissingBinRuleCitesTestEntryDoc"}
```

##### SC-18 no-fixed-sleep-in-test 引用 test-writing.md › 测试设计原则

- 对应规格：SPEC-04。
- 输入：测试文件内直接调用 setTimeout。
- 预期：`realTimer` 文案含「见 agent-team-board/runtime/skills/references/test-writing.md › 测试设计原则」。
- 文件/方法：scripts/tests/export/rule-doc-citation.test.mjs `testFixedSleepRuleCitesTestWritingDoc`。

```code-ref-js
{"path":"scripts/tests/export/rule-doc-citation.test.mjs","method":"testFixedSleepRuleCitesTestWritingDoc"}
```

#### 异常流程

##### SC-19 no-invalid-test-assertions 引用 test-writing.md › 断言规则

- 对应规格：SPEC-04。
- 输入：断言缺诊断消息的夹具用例。
- 预期：`missingAssertMessage` 文案含「见 agent-team-board/runtime/skills/references/test-writing.md › 断言规则」。
- 文件/方法：scripts/tests/export/rule-doc-citation.test.mjs `testInvalidAssertionsRuleCitesTestWritingDoc`。

```code-ref-js
{"path":"scripts/tests/export/rule-doc-citation.test.mjs","method":"testInvalidAssertionsRuleCitesTestWritingDoc"}
```

### SPEC-05 仓库存量用例注释随规则上线一次补齐

豁免专用用例：全仓约 300 处存量注释的补齐是上线时的整体合规动作，其验收即 `npm run lint` 0 错误 0 警告（检查本身由本单实现的规则承担），不存在可先行的单条红灯用例；实现节奏（随规则上线一次补齐）为条目登记时已确认的范围，开发期执行并在 test-report.md 留痕。
