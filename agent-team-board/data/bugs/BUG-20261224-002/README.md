# BUG-20261224-002 no-missing-config-tests 的守护测试命名约定搞错了：应保留 .test.mjs 结尾，而不是 -test.mjs

- 状态：submitted（待人工接受）
- 归属：独立 Bug（引入来源见 design.md）
- 创建：2026-12-24T02:31:51.848Z

## 现象

现象：规则 atb/no-missing-config-tests 规定 config 分区守护测试命名为「配置名去扩展名-非空后缀-test.mjs」，并把旧的 .test.mjs 结尾明确判为错名（configTestNaming 提示文案写着「空后缀段与旧命名（.test…」）。人工确认（2026-12-24，用户口头决定）：REQ-20261214-003 定下的这条命名规则是错的，应当保留 .test.mjs 结尾。
影响：本仓已有 99 个测试文件、litenvi-node 已有 22 个测试文件按 -test.mjs 命名并合入；agent-team-board 的 BUG-20261222-008 正在按旧约定改名 8 个文件并因此要改 package.json 的测试脚本（node --test 默认不识别 -test.mjs 结尾，改名后必须加 glob 才不会漏跑）。
期望：规则按「保留 .test.mjs 结尾」重新定义命名约定，命名单一来源 lib/naming-conventions.mjs 与提示文案同步；同步检查其他依赖 -test.mjs 形态的规则与技能文档。
已确认的口径（2026-12-24，用户选定）：只要求以 .test.mjs 结尾，前面的名字随意，不带后缀段也可以。例如 package-fields.test.mjs 与 package.test.mjs 都合规，package-fields-test.mjs 不合规。已按 -test.mjs 命名的存量文件分两处处置（2026-12-24 用户两次决定，以最后一次为准）：本仓 99 个存量文件在本单内一并改名为 .test.mjs 结尾，与规则修改同单合入，避免先合规则后本仓 lint 转红、本单过不了合回前验证；litenvi-node 的 22 个不在本单范围，另立该仓条目 BUG-20261224-001，等本单规则修好并合回后、下游仓重新链接本地插件目录后再做（2026-12-24 用户决定：不发布到 npm，直接用本地目录调试）。本仓的存量改名条目 BUG-20261224-003 并入本单，不再单独处理。
来源：REQ-20261214-003（统一 bin、config、export 分区的测试文件命名）。

## 复现步骤

以下命令都在本仓工作区根目录执行（当前 dev 检出即可复现，无需任何改动）：

1. 跑现有命名用例并观察其断言方向：`node --test scripts/tests/export/no-missing-config-tests-naming-test.mjs`——当前全绿。该文件第一个用例（`test_invalid_根分区与子目录错名文件逐个报告`）在夹具里放了证据齐备的 `scripts/tests/config/package.test.mjs`，并断言它「应」收到 configTestNaming 错名诊断——这正是本单要反转的错误行为。
2. 用最小夹具直接看规则输出：config 分区只放证据齐备（真实读取 + 关键字段断言）的 `package-fields.test.mjs` 与 `eslint.config-rules.test.mjs`，经真实 `Linter.verify` 得到 4 条诊断——两条 configTestNaming（把两个点分文件判为错名）加两条 missingConfigTestFile（说两个配置缺守护测试）。证据齐备的守护测试被判错名且不计入守护，属误报。
3. 反向核对存量：`ls scripts/tests/export/*-test.mjs scripts/tests/config/*-test.mjs | wc -l` 得 99；package.json 的测试脚本是 `node --test "scripts/tests/**/*-test.mjs"`。一旦按新约定把文件改成 .test.mjs 结尾而不同步改脚本，npm test 匹配不到任何测试文件（0 用例静默通过）；同步改脚本后，当前规则又把全部改名文件逐个判错名——改名必须与规则翻转、脚本同步在同一次改动里原子完成。

## 期望行为

预期行为按编号列出（EXPECT-编号，供场景登记与用例映射引用）：

- **EXPECT-01 新命名是合规守护名**：config 分区内 `<配置主干>.test.(mjs|ts|mts|cts)`（不带后缀段）与 `<配置主干>-<后缀段>.test.(mjs|ts|mts|cts)`（带后缀段）都被 no-missing-config-tests 认定为对应配置的守护测试候选；文件真实读取配置并对关键字段断言齐备时守护成立，不产生任何诊断。主干取配置 basename 去扩展名（SKILL.md 按技能目录名，既有口径不变）。
- **EXPECT-02 旧形态退出守护候选，缺守护照报**：`-test.(ext)`（旧单数连字符）与 `-tests.(ext)`（旧复数连字符）不再作为守护候选；某配置在 config 分区只有旧形态守护文件（即使证据齐备）时，按缺守护报 missingConfigTestFile，建议名占位同步更新为新形态（如 package.json → `package.test.mjs` 或 `package-fields.test.mjs`）；这些旧形态文件同时按错名报 configTestNaming。
- **EXPECT-03 分区命名校验只看结尾形态**：config 分区（含 skillsDir 技能目录名）的错名判定只对「属测试文件形态但结尾不是 `.test.(mjs|ts|mts|cts)`」的文件报告（即 `-test.` 与 `-tests.` 两种旧形态）；点分形态文件无论前缀是否对应已登记配置或技能目录名都不再判错名（前缀是否对应仍决定它是否充当守护，见 EXPECT-01/02）。错名诊断照旧附相对仓库根的 POSIX 路径、逐个独立报告、不计入守护。
- **EXPECT-04 bin/export 两分区同步新约定**：no-missing-bin-tests 与 no-missing-exports-tests 的覆盖定位改为 `<前缀>[-<后缀段>].test.(mjs|ts|mts|cts)`（bin 前缀取清单命令名、export 前缀取入口文件名去扩展名，经 exports-test-analysis 的证据文件定位同一口径）；分区命名校验同样只判旧形态错名、不再核前缀与空后缀段；提示文案（missingBinTestFile / missingExportsMethod / binTestNaming / exportsTestNaming）同步更新。litenvi-node 身份的 native-reference 守护名豁免同步扩到新形态（既有两种旧形态在过渡期并存放行，见 design.md）。
- **EXPECT-05 入口规则守护名识别扩族**：no-undeclared-entry-in-test 的 config 分区按新名族认定守护测试文件（`<配置主干>[-<后缀段>].test.(ext)`），带后缀段的新守护名文件不再报 undeclaredConfigTest；不识别名族的文件（如 arbitrary.test.mjs）照旧报 undeclaredConfigTest，证据要求（真实读取 + 断言）不变。

## 验收说明

本单是 Bug 条目，验收以「期望行为」的 EXPECT-01～05 为准；下面把验收面归纳为带唯一编号的规格清单（SPEC-01～06）：SPEC-01～04 是 EXPECT-01～05 的规格化归纳（同一验收面，用例共用），SPEC-05、SPEC-06 是批量改名的护栏条款与范围外声明（核验方式与交接口径见 design.md，豁免专用用例）：


- **SPEC-01 命名约定单一来源翻转**：lib/naming-conventions.mjs 重新定义统一命名——测试文件合规形态为以 `.test.(mjs|ts|mts|cts)` 结尾；守护/覆盖候选定位保留「前缀对应配置主干 / 入口 base / 清单命令名」的锚定，形态为 `<前缀>.test.(ext)` 或 `<前缀>-<非空后缀段>.test.(ext)`；旧 `-test.` 与 `-tests.` 形态返回不匹配。`i_isCoverTestName`、`i_isConfigCoverTestName`、`i_configCoverTestName`（建议占位改为 `<主干>.test.mjs` 口径）按此更新；`i_configTestName` / `i_configTestNames`（点分名族）与 `i_isTestFileName`（入口纪律的测试文件身份）行为不变。
- **SPEC-02 no-missing-config-tests 判定与文案同步**：守护定位走新候选形态；missingConfigTestFile 的建议名与说明（含示例改为 package-fields.test.mjs / package.test.mjs）、configTestNaming 文案（错名只举 -test. 与 -tests. 旧形态，不再写「前缀须对应已登记配置名、空后缀段判错名」）、规则 docs.description 同步；config.mjs 第 36 / 55 / 305 行附近对统一命名的说明文字同步；判定与文案变化由 EXPECT-01、EXPECT-02、EXPECT-03 的用例覆盖。
- **SPEC-03 bin/export 规则与证据定位同步**：no-missing-bin-tests、no-missing-exports-tests 两规则与 lib/exports-test-analysis.mjs 的覆盖文件定位、命名校验、提示文案按 SPEC-01 新口径更新（native-reference 豁免过渡口径见 design.md），由 EXPECT-04 的用例覆盖。
- **SPEC-04 入口规则守护名识别扩族**：no-undeclared-entry-in-test 的 config 分区守护名认定改用 SPEC-01 的新候选谓词（主干 + 可选后缀段 + 点分尾），其余入口纪律不变，由 EXPECT-05 的用例覆盖。
- **SPEC-05 本仓存量改名与引用同步**：scripts/tests 下 99 个 `*-test.mjs` 文件改名为 `.test.mjs` 结尾（前面的名字不变）；package.json 的 test 与 test:coverage 脚本 glob 改为 `scripts/tests/**/*.test.mjs`；同步更新引用这些文件路径的 code-ref 引用块（登记于其他条目 test-cases.md 的 49 处引用块，涉及 12 个文件，清单见 design.md）与本单自己的 test-cases.md 引用路径；README / GUIDE / FEATURES / CHANGELOG / AGENTS 及 `_en` 变体中统一命名的表述、scripts/config.mjs 与规则内注释一并更新。属批量护栏口径，豁免专用用例，核验方式见 design.md。
- **SPEC-06 litenvi-node 侧 22 个文件不在本单范围**：不进 litenvi-node 目录改任何文件；该仓的同步改名由 litenvi-node 仓的 BUG-20261224-001 在本单发布后跟进，本单 design.md 写明交接口径。属范围声明，豁免专用用例。

## 界面展示

不涉及界面改动：本单只改 ESLint 规则判定、提示文案与测试文件命名，无任何 UI 面。
