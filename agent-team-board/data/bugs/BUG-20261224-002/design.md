# 设计 — BUG-20261224-002 no-missing-config-tests 的守护测试命名约定搞错了：应保留 .test.mjs 结尾，而不是 -test.mjs

> 由 Agent 在 /dev 开发前补充，人可随时批注。

## 开发实施批注（2026-12-24，开发阶段回填）

按本设计实施后，四点实现口径与上文有出入或需留痕，均不改变验收面：

1. **旧解析函数形状**：`f_parseCoverTestName`（前缀/后缀段切分）改为 `f_coverTestTrunkOf`（按字面 `.test.<ext>` 尾切出主干）——按「主干整段相等，或 `<主干>-<非空后缀段>`」做锚定比对。不再按「主干最后一个连字符」切分前缀，避免连字符主干（如命令名 `atb-loop`）在无后缀段形态下锚定失败。
2. **死导出收敛**：`i_isPartitionTestName` 在三条分区规则改用新导出的 `i_isLegacyCoverTestName`（受检三类集合中「结尾非点分」的成员，集合定义不变）后不再有跨文件消费方，按仓库 `atb/no-unused-exports` 规则的要求收敛为本文件私有（`f_` 前缀）。`i_configTestName` / `i_configTestNames` 按上文「行为不变」保留：入口规则的守护名认定按改动面清单第 5 条在原有点分名族上**追加**新候选谓词（`i_isConfigCoverTestName`），两者保持被消费，不删。
3. **改名实数**：分析阶段登记「99 个存量 `-test.mjs`」指 git 已跟踪文件；工作区另有分析阶段新增、未跟踪的红灯用例文件（`no-missing-config-tests-dotname-test.mjs`），随本单一并改名为 `no-missing-config-tests-dotname.test.mjs`。故改名后实况为：`*-test.mjs` 存量 0、`.test.mjs` 共 100（99 个 git 改名 + 1 个红灯文件改名，收口时随测试组入库），护栏第 1 条按「开发另增文件按实数核对」口径执行。
4. **新增用例**：config-partition.test.mjs 补 1 个入口规则扩族放行用例（design 影响清单第 10 行的修订方向），已按 v2 契约登记进本单 test-cases.md（SC-6 下「开发新增」条目）。

## 交回重析：用例保护基线（2026-12-24，第 1 次交回）

**现象**：开发实施与验证全部通过（lint 0/0、npm test 1552/1552、改名护栏四条全过），但两轮 `atb report` 被「已确认用例被修改」保护拦下：446 / 440 个已确认用例被判删除（`runtime/dispatch/runs/run-20261224-047` / `run-20261224-048` 拦截输出），重新认领后依旧，故交回分析。

**机制结论**（读 agent-team-board `scripts/lib/test-baseline.mjs` 与上报拦截实现）：「已确认用例」的对照基准是**认领那一刻**从条目工作区留存的测试文件内容快照（`runtime/dispatch/baseline/items/<ID>.json`），上报时按「文件路径 + 用例标题 + 正文」逐例对照。基线只在三种情形下重拍：干净周期首次认领、上一份记录缺失、**认领之间有新一轮分析完成**（refine 索引为 refined 且 runId 相对上一份基线记录变化）。本单两轮开发之间没做过 `refine done`——交回分析已把 refine 索引重置，基线记录里的 refineRunId 仍是 `run-20261224-110044-0738`——重拍条件不成立，重认领沿用了改名前的旧快照，99 个旧文件名里的 440 个用例自然全部「被删除」。

**处置**：不属于保护逻辑缺陷，也不需要逐例登记「旧文件名 → 新文件名」对照（BUG-20261222-008 的对照表做法适用于基线之后仍要继续改同名文件的场景；本单基线整体重拍后，新文件名直接成为对照基准）。本次交回重析重新走完一轮分析（refine done，runId `run-20261224-115716-ce2b`），把 refine 索引推进为 refined + 新 runId；下一次开发认领时基线按工作区现状重拍（100 个 `.test.mjs` 文件），上报对照即为同名同用例，保护自然通过。本次核对口径（全部通过）：

1. 本单 test-cases.md 的 7 处 code-ref-js 引用块（SC-1..SC-6 六处 + SC-6 下开发新增一处）与本次领取记录逐字一致，且都解析到工作区真实文件与方法（`no-missing-config-tests-dotname.test.mjs` 六个具名用例、`config-partition.test.mjs` 一个）。
2. 4 个跨条目文档（REQ-20261214-003 / BUG-20261224-001 / BUG-20261222-001 / REQ-20261221-002）的 49 处引用块 path 全部指向工作区实际存在的新文件名、方法名逐一在位；`grep '"path": "scripts/tests/[^"]*-test\.mjs"' agent-team-board/data` 为空（test-report.md 护栏第 4 条复核）。
3. 工作区 `scripts/tests` 下 `*-test.mjs` 存量 0、`.test.mjs` 共 100，与 test-report.md 护栏第 1 条一致（停放现场未动）。

## 引入来源（源单）

- 引入来源：REQ-20261214-003（统一 bin、config、export 分区的测试文件命名）。该需求把守护/覆盖测试统一成 `<前缀>-<非空后缀>-test.(ext)` 形态，并把点分 `.test.` 与复数 `-tests.` 判为错名；2026-12-24 人工确认这个统一方向选错了后缀形态，应保留 `.test.mjs` 结尾。源单条目在看板数据目录真实存在（`agent-team-board/data/requirements/REQ-20261214-003/`），编号经核对无误。

## 根因分析

REQ-20261214-003 在统一三分区命名时选择了「连字符单数 `-test.` + 非空后缀段」作为唯一合规形态，并把此前仓库实际在用的点分形态（`<名>.test.mjs`）反判为错名。这个选择有两个直接恶果：

1. 与 Node 生态和 node --test 的默认识别（`*.test.mjs`）相反，导致本仓 99 个测试文件必须靠 package.json 里手写的 glob（`"scripts/tests/**/*-test.mjs"`）才能被测试发现，忘改 glob 就静默漏跑全部用例（复现步骤 3）。
2. 命名判定与守护判定耦合过紧：点分文件被判错名且不计入守护，证据齐备的守护测试也遭误报（复现步骤 2）。

命名的唯一来源在 `scripts/lib/naming-conventions.mjs`（`f_parseCoverTestName` 按 `^(.+)-test\.(mjs|ts|mts|cts)$` 解析、`i_isCoverTestName` 强制后缀段非空），三条分区规则与 `lib/exports-test-analysis.mjs` 都引用它，所以翻转必须从这个单一来源开始，不能在各规则里各自改判。

## 方案

### 核心设计点：「某个配置缺守护测试」怎么判定（已定，按此实现）

**保留「前缀对应配置主干」作为守护定位锚，只把结尾形态从 `-<非空后缀>-test.(ext)` 翻转成 `.test.(ext)`（后缀段可选）。** 具体：

- 守护候选 = config 分区（testDir 下 config 目录递归，跳过 node_modules 与点号目录）内 basename 命中 `^<配置主干>(?:-.+)?\.(?:mjs|ts|mts|cts)$`（即 `package.test.mjs` 或 `package-fields.test.mjs`）的文件；`i_isConfigCoverTestName` / `i_isCoverTestName` 改按此解析（主干整段相等；`-` 后必须还有非空字符，防止 `package-.test.mjs` 这类残缺名混入）。
- 候选定位到之后，证据三级（文件存在 → 真实读取 → 关键字段断言）完全不变；一个配置的所有候选都不满足证据时按现有 messageId 层级报告（缺文件 → missingConfigTestFile，有读取缺断言 → configTestNoFieldAssertion，全无读取 → configTestNoRead）。
- `i_configCoverTestName`（缺守护时的建议名占位）改为 `<主干>.test.mjs` 口径（如 package.json → `package.test.mjs`），提示文案示例同步给出带后缀段变体 `package-fields.test.mjs`。

**落选方案与取舍（为什么不做内容反查）**：另一条可行路线是「config 分区内任何 `.test.mjs` 文件，只要证据分析认定它读取并断言了该配置，就算守护」——不靠文件名定位。不选它，原因：

1. 配置到文件的映射失去确定性，missingConfigTestFile 的建议名失去指向；
2. 无关测试偶然读取同一配置（例如读 package.json 核对别的字段）会被误当守护，守护强度实际下降；
3. 每个配置要对分区内全部测试文件跑证据分析，成本随分区文件数线性放大，而命名锚定让每配置只分析自己的候选。

**明写的放宽（相对旧约定的全部放宽，只有这三条）**：

1. 后缀段从「非空强制」放宽为「可省略」（`package.test.mjs` 合规）；
2. 分区命名校验不再核「前缀须对应已登记配置/入口/命令」，只判结尾形态——`-test.` 与 `-tests.` 两种旧形态判错名，点分形态一律放行（`helper-note.test.mjs` 这类非守护名文件不再报 configTestNaming）。守护作用没有被削弱：某配置缺前缀锚定的守护文件时 missingConfigTestFile 照报，守护证据三级原样保留；
3. bin/export 两分区同步同口径（覆盖定位 `<命令名|入口base>[-<后缀段>].test.(ext)`）。

**保持不变的既有口径**（防止误伤面扩大）：

- `i_configTestName` / `i_configTestNames`（`<主干>.test.(ext)` 名族）：no-undeclared-entry-in-test 现有识别路径的基础，行为不变；本单只把该识别**扩族**到带后缀段的新形态（SPEC-04）——不改它，本单改名后全仓 config 分区守护文件（`package-fields.test.mjs` 等）会被入口规则判 undeclaredConfigTest，lint 全红。
- `i_isTestFileName`（`.test.` + `-tests.` 两类，入口纪律与互导禁令的测试文件身份）不变；`-test.` 单数形态继续不纳入逐例入口检查（沿用 REQ-20261214-003 时的范围决定，本单不扩大）。
- `i_isPartitionTestName` 的三类形态集合不变（`.test.` / `-tests.` / `-test.` 都算「受检的测试文件形态」），变的只是判定结果的方向。
- TS 系扩展集合（ts/mts/cts）与 TS 解析器懒加载机制不变；plugin-ts-test 里的 TS 变体命名夹具按新形态修订。
- litenvi-node 身份的 native-reference 守护名豁免：在既有两种放行形态（`native-reference.test.mjs` 旧点分、`native-reference-<后缀>-test.mjs` 旧统一命名）基础上**追加**新形态 `native-reference[-<后缀>].test.(ext)` 放行；两种旧形态在过渡期继续放行（litenvi-node 侧 22 个文件改名完成前，下游仍会出现旧守护名），过渡结束后的收敛另行登记，不在本单删。

### 判定办法的落点（改动面清单，开发按此执行）

1. `scripts/lib/naming-conventions.mjs`：`f_parseCoverTestName` → 新解析（点分尾 + 可选后缀段）；`i_isCoverTestName`、`i_isConfigCoverTestName`、`i_configCoverTestName` 按上节更新；`f_isHyphenTestName` 保留（旧形态识别仍是分区命名校验的受检集合）；文件头注释的形态说明同步。
2. `scripts/rules/no-missing-config-tests.mjs`：`guardOf` 定位注释与文案（missingConfigTestFile 示例改 `package.test.mjs` / `package-fields.test.mjs`）、configTestNaming 文案（错名只举 `-test.` / `-tests.`，删「前缀须对应已登记配置名」「空后缀段」表述）、docs.description、文件头注释第 12-15 行与 20-25 行同步。
3. `scripts/rules/no-missing-bin-tests.mjs` 与 `scripts/rules/no-missing-exports-tests.mjs`：binTestNaming / exportsTestNaming / missingBinTestFile / missingExportsMethod 文案、`<命令名>-<后缀>-test.mjs` 占位（改 `<命令名>.test.mjs` 口径）、docs.description 同步；分区命名校验逻辑不动（走单一来源自动翻转）。
4. `scripts/lib/exports-test-analysis.mjs`：证据文件定位走 `i_isCoverTestName`，单一来源翻转后自动生效；核对其注释与 native-reference 豁免谓词的过渡期追加（见上节）。
5. `scripts/rules/no-undeclared-entry-in-test.mjs`：config 分区守护名认定从「等于 `i_configTestName` 或属于 `i_configTestNames`」扩为「命中新候选谓词（含无后缀段名族）」，对应注释同步。
6. `scripts/config.mjs`：第 36、55、305 行附近对统一命名的说明文字按新口径同步（用户可见的工厂文档）。
7. `package.json`：`test` 与 `test:coverage` 脚本 glob 改为 `"scripts/tests/**/*.test.mjs"`。
8. 随包文档（无 skills/ 目录，见下节）：README / GUIDE / FEATURES / CHANGELOG / AGENTS 及 `_en` 变体中统一命名的表述按新口径改写。已知集中位置：README.md 第 22、23、74、75、76、101、103、225、229、231、235、243、249、261、304 行附近（以「后缀-test」「旧命名」检索为准）；AGENTS.md 第 17-20 行；GUIDE / FEATURES / CHANGELOG 同步检索。注意 `-test.mjs` 也是 `no-fixed-sleep-in-test.mjs` 这类规则文件名的子串，逐处核对上下文，别把规则名改坏。
9. **没有随包分发的 skills/ 目录**：本仓不存在 `skills/**` 实体目录（skillsDir 只是规则选项，技能文档主体在 agent-team-board 应用侧，其文档不含 `-test.mjs` 命名表述，已核对主仓 `agent-team-board/runtime/skills/` 全目录无匹配）。因此「技能文档同步」在本单没有实体改动，此结论留档。

### 本仓存量改名（SPEC-05）

- 范围：`scripts/tests/` 下全部 99 个 `*-test.mjs`（export 分区 97 个 + config 分区 2 个），改名规则 = 结尾 `-test.mjs` → `.test.mjs`，前面的名字一字不动（`package-fields-test.mjs` → `package-fields.test.mjs`、`config-core-test.mjs` → `config-core.test.mjs`、`eslint.config-rules-test.mjs` → `eslint.config-rules.test.mjs`）。含本单新增的红灯用例文件。
- 命令形态：`for f in $(find scripts/tests -name '*-test.mjs'); do git mv "$f" "${f%-test.mjs}.test.mjs"; done`（在条目工作区执行，保持 git 追踪）。
- 改名必须与第 1-7 项代码改动、第 7 项 glob 同一次提交原子完成——中途任何半态都会让 lint（错名诊断）或 npm test（glob 漏配）翻红。
- 随之必须同步的引用（按实际检索为准，命令见核验方式）：
  - **code-ref 引用块**：其他条目 test-cases.md 里指向被改名文件的 `"path"`，当前共 49 处、涉及 12 个测试文件——REQ-20261214-003（40 处）、BUG-20261224-001（4 处）、BUG-20261222-001（3 处）、REQ-20261221-002（2 处）。这些是结构化登记（refine 核验按路径解析），必须逐处把 path 改成新文件名；历史条目的叙述正文（非引用块）是过往事实记录，不改。
  - **本单自己的 test-cases.md**：开发改名后把本单登记的引用路径同步为新名（分析登记时用当时存在的旧名，`refine done` 已核验过）。
  - **测试内容里的夹具与断言**（详见下节用例影响清单）：fixture 文件名、诊断路径断言、建议名断言。

### 改名核验方式（护栏口径，不逐个登记用例）

1. `find scripts/tests -name '*-test.mjs' | wc -l` 为 0，`find scripts/tests -name '*.test.mjs' | wc -l` 为 99（本单红例文件改名后计入；开发若另增文件按实数核对）；两清单的文件名集合除结尾外逐一相同（`git status` 里只出现 Rename）。
2. 规则翻转后全量 `npm run lint` 无任何 configTestNaming / binTestNaming / exportsTestNaming 诊断（红灯用例转绿后应为 0 错误 0 警告；先按环境事实 npm ci 再跑）。
3. `npm test` 发现的用例数不少于改名前基线 1545（`node --test` 汇总 `# tests 1545 pass 1545`，2026-12-24 在工作区实测）；glob 漏配会表现为用例数骤降为 0 或个位数，一眼可辨。
4. 49 处引用块同步后，`grep -r '"path": "scripts/tests/[^"]*-test\.mjs"' agent-team-board/data` 为空。

### 受影响的既有用例（开发阶段逐个修订，全部列档）

命名翻转后以下既有用例的夹具/断言按新口径修订（v2 契约：受影响用例逐个列档并修订，不得留给开发期猜测；修订时保持断言强度，不得删用例换通过）：

| 测试文件（现名） | 受影响用例/夹具 | 修订方向 |
| --- | --- | --- |
| scripts/tests/export/no-missing-config-tests-naming-test.mjs | 全部 2 例 | valid/invalid 方向反转：点分形态（含错前缀点分名）放行；`-test.`/`-tests.` 判错名；删「错误前缀/空后缀判错名」断言，改为「旧形态判错名」 |
| scripts/tests/export/no-missing-config-tests-core-test.mjs | 守护夹具 `package-fields-test.mjs` / `eslint.config-rules-test.mjs`（约 44-45 行）及建议名断言 | 夹具改点分名；建议名断言改 `<主干>.test.mjs` 口径 |
| scripts/tests/export/no-missing-config-tests-skills-test.mjs | 技能守护夹具 `atb-req-<后缀>-test.mjs` 形态 | 技能守护夹具改 `atb-req[-<后缀>].test.mjs`；错名对照改旧形态 |
| scripts/tests/export/no-missing-bin-tests-naming-test.mjs | 3 例（夹具 `cli-help-test.mjs` 等、错误前缀/空后缀断言） | 夹具与断言按新口径反转（同 config 方向） |
| scripts/tests/export/no-missing-bin-tests-core-test.mjs | bin 守护建议名/候选定位夹具 | 同上 |
| scripts/tests/export/no-missing-exports-tests-naming-test.mjs | 6 例（含 litenvi native-reference 豁免 4 例） | 非 litenvi 3 例按新口径反转；litenvi 豁免 4 例补新形态放行、旧形态过渡期放行断言保留 |
| scripts/tests/export/no-missing-exports-tests-core-test.mjs / -evidence / -members / -zerocover | 覆盖定位夹具名、诊断建议名 | 夹具改点分名，断言文案同步 |
| scripts/tests/export/config-core-test.mjs | 约 41-45 行守护夹具、754-766 行 `main-core-test.mjs` 覆盖夹具、TS 说明注释 | 夹具改点分名 |
| scripts/tests/export/config-hooks-test.mjs | 41-42 行守护夹具、75-78 行 `hooks-guard-test.mjs` | 改 `hooks-guard.test.mjs` |
| scripts/tests/export/config-partition-test.mjs | 守护名认定用例（`eslint.config.test.mjs` 等点分名已合规，`arbitrary.test.mjs` 仍应报 undeclaredConfigTest） | 补带后缀段新名族（`package-fields.test.mjs`）放行用例 |
| scripts/tests/export/plugin-ts-test.mjs | TS 变体命名夹具（`greet-checks-test.mjs`、`eslint.config-rules-test.ts`） | 改点分 TS 变体（`greet-checks.test.mjs`、`eslint.config-rules.test.ts`） |
| scripts/tests/export/no-undeclared-entry-in-test-*（core/create/required） | 涉及 config 分区守护名认定的用例 | 与 SPEC-04 扩族对齐 |

### 环境事实与交接

- 条目工作区检出后**没有 node_modules**，依赖沿上级目录解析到旧版本包，会触发一个与本单无关的 `atb/no-unused-runtime-dependencies-in-package` 错误（typescript 判未使用）；主仓 checkout（已安装依赖）全量 lint 干净为对照。**开发开工先在工作区 `npm ci`**（2026-12-24 分析阶段已执行并复跑全量 lint，恢复 0 错误 0 警告），不要把这个误报当本单问题修。
- 改动顺序建议：lib 单一来源 → 三条分区规则与入口规则、文案 → config.mjs 说明 → 本单红例转绿 → 99 文件 git mv + glob → 引用块与文档同步 → 全量 lint + npm test 核对护栏四条。

### litenvi-node 的后续（SPEC-06 交接）

litenvi-node 仓按旧约定命名的 22 个测试文件**不在本单范围**：本单不进 litenvi-node 目录改任何文件。本单发布（新版本插件可用）后，由 litenvi-node 仓的 BUG-20261224-001 执行同样的改名与引用同步（其 package.json 测试脚本同样要换成 `*.test.mjs` glob）。过渡期兼容由本单的 native-reference 豁免过渡口径承担（见上节）：下游 litenvi-node 在完成改名前，其旧 `-test.mjs` 文件会被新插件判错名（这是预期推动力，不是兼容性事故），native-reference 守护名的旧形态在过渡期继续放行以保证其模块豁免不中断。

**开源选型（REQ-20260909-015）**：本单为既有规则的判定与命名修正，不引入任何新依赖，无 vendor 复制，无需 licenses.md。

## 风险与边界

- **原子性风险**：规则翻转、99 文件改名、glob 切换必须同一提交完成，半态会让 lint 或 npm test 翻红（护栏 1-3 条可在收口前自查）。
- **联动面风险**：BUG-20261224-001（skillsDir，已合入）与 BUG-20261222-008（agent-team-board 侧按旧约定改名的在途单）都引用旧形态；后者按旧约定做的改名会在本单合入后再次翻红，属预期二次修正，不阻塞本单。
- **过渡期边界**：本单合入后、litenvi-node 改名前，新插件会把 litenvi-node 的旧 `-test.mjs` 用例判错名（预期推动力）；native-reference 豁免旧形态过渡放行，收敛时机另行登记。
- **范围边界**：不进 litenvi-node 目录；不改 `i_isTestFileName` 的入口纪律口径；不动 TS 扩展集合与解析器机制；不做内容反查式守护定位。
