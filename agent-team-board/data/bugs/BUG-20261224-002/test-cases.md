# 用例 — BUG-20261224-002 no-missing-config-tests 的守护测试命名约定搞错了：应保留 .test.mjs 结尾

## 用例统计

- 本单登记红灯用例 6 例，全部集中在 `scripts/tests/export/no-missing-config-tests-dotname-test.mjs`（现按仓库当前命名约定以 `-test.mjs` 结尾，随 SPEC-05 批量改名后为 `no-missing-config-tests-dotname.test.mjs`），均经真实 `Linter.verify` 驱动实际规则（含 no-missing-config-tests、no-missing-exports-tests、no-undeclared-entry-in-test 三条规则的真实实现），夹具全部在 lite-fs 内存卷。
- 开发阶段新增登记 1 例（SC-6 扩族补充放行用例，位于 `scripts/tests/export/config-partition.test.mjs`，见 SC-6 下方的开发新增条目）：本单合计登记 7 例。
- 当前红绿结果（2026-12-24，工作区 `/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261224-002`，已 `npm ci`）：6 例全部断言红灯（规则尚未翻转，属预期的开发输入）；`npx eslint scripts/tests/export/no-missing-config-tests-dotname-test.mjs --max-warnings 0` 为 0 错误 0 警告。
- 关联用例命令（分析交接，实现完成后应转绿）：
  - `node --test scripts/tests/export/no-missing-config-tests-dotname-test.mjs`
  - `npm run lint`（全量 0 错误 0 警告，含存量 1545 用例的 `node --test "scripts/tests/**/*-test.mjs"` 基线，改名为 `*.test.mjs` glob 后用例数不得少于 1545）
- 影响说明：命名翻转波及的既有用例（三条分区规则的命名/核心用例、技能守护用例、config 工厂用例、plugin-ts 用例、入口规则用例）逐文件逐用例列档于 design.md「受影响的既有用例」表，开发阶段按表修订，方向都是「点分新名放行、旧连字符形态判错名」，不得删用例或弱化断言换通过。
- 本单为规则判定修正，无 UI 面；测试不需要 litenvi 之外的新依赖。
- 验收规格对照：README「验收说明」的 SPEC-01～04 归纳 EXPECT-01～05 的同一验收面（用例共用，各 EXPECT 条目内标注归属 SPEC），SPEC-05（批量改名）、SPEC-06（litenvi-node 范围外）为护栏与范围条款，走护栏核验与范围声明，豁免专用用例（见未覆盖范围 UC-1 / UC-2）。

## 场景登记

- SCEN-1 带后缀段点分新名（package-fields.test.mjs 形态）证据齐备时计为守护候选且不再判错名（对应：EXPECT-01 SC-1）
- SCEN-2 无后缀段点分新名（package.test.mjs 形态）同样计为守护候选（对应：EXPECT-01 SC-2）
- SCEN-3 旧连字符形态（-test. 与 -tests.）退出守护候选，配置缺守护照报 missingConfigTestFile（对应：EXPECT-02 SC-3）
- SCEN-4 config 分区命名校验方向反转：只对旧形态判错名，非守护名点分文件放行（对应：EXPECT-03 SC-4）
- SCEN-5 export 分区覆盖定位与命名校验同步新约定（对应：EXPECT-04 SC-5）
- SCEN-6 入口规则 config 分区守护名识别扩到新名族（对应：EXPECT-05 SC-6）
- SCEN-7 本仓 99 个 *-test.mjs 存量改名与引用同步（处置：UC-1）
- SCEN-8 litenvi-node 22 个文件改名跟进（处置：UC-2）

### EXPECT-01 新命名是合规守护名

**EXPECT-01 新命名是合规守护名**：config 分区内 `<配置主干>.test.(mjs|ts|mts|cts)`（不带后缀段）与 `<配置主干>-<后缀段>.test.(mjs|ts|mts|cts)`（带后缀段）都被 no-missing-config-tests 认定为对应配置的守护测试候选；文件真实读取配置并对关键字段断言齐备时守护成立，不产生任何诊断。主干取配置 basename 去扩展名（SKILL.md 按技能目录名，既有口径不变）。（归属验收规格 SPEC-01、SPEC-02）

##### SC-1 带后缀段点分新名计为守护不再判错名

- 对应：SPEC-01 / SPEC-02；输入：config 分区放证据齐备的 `package-fields.test.mjs` 与 `eslint.config-rules.test.mjs`；预期：真实 Linter.verify 零诊断（守护成立、不再判错名）；实际：scripts/tests/export/no-missing-config-tests-dotname-test.mjs › test_带后缀段点分新名计为守护不再判错名（当前红灯：现状得 configTestNaming×2 + missingConfigTestFile×2）。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-config-tests-dotname.test.mjs",
  "method": "test_带后缀段点分新名计为守护不再判错名"
}
```

##### SC-2 无后缀段点分新名计为守护不再判错名

- 对应：SPEC-01 / SPEC-02；输入：config 分区放证据齐备的 `package.test.mjs` 与 `eslint.config.test.mjs`（无后缀段）；预期：零诊断；实际：scripts/tests/export/no-missing-config-tests-dotname-test.mjs › test_无后缀段点分新名计为守护不再判错名（当前红灯：现状按空后缀判错名，且缺守护建议名仍是旧形态 `package-<后缀>-test.mjs`）。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-config-tests-dotname.test.mjs",
  "method": "test_无后缀段点分新名计为守护不再判错名"
}
```

### EXPECT-02 旧形态退出守护候选，缺守护照报

**EXPECT-02 旧形态退出守护候选，缺守护照报**：`-test.(ext)`（旧单数连字符）与 `-tests.(ext)`（旧复数连字符）不再作为守护候选；某配置在 config 分区只有旧形态守护文件（即使证据齐备）时，按缺守护报 missingConfigTestFile，建议名占位同步更新为新形态（如 package.json → `package.test.mjs` 或 `package-fields.test.mjs`）；这些旧形态文件同时按错名报 configTestNaming。（归属验收规格 SPEC-01、SPEC-02）

##### SC-3 旧连字符守护名退出候选缺守护照报

- 对应：SPEC-01 / SPEC-02；输入：config 分区只有证据齐备的旧 `-test.mjs` 形态守护文件；预期：两条 missingConfigTestFile（双配置各一）加两条 configTestNaming（旧形态错名）；实际：scripts/tests/export/no-missing-config-tests-dotname-test.mjs › test_旧连字符守护名退出候选缺守护照报（当前红灯：现状零诊断，旧形态仍计守护）。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-config-tests-dotname.test.mjs",
  "method": "test_旧连字符守护名退出候选缺守护照报"
}
```

### EXPECT-03 分区命名校验只看结尾形态

**EXPECT-03 分区命名校验只看结尾形态**：config 分区（含 skillsDir 技能目录名）的错名判定只对「属测试文件形态但结尾不是 `.test.(mjs|ts|mts|cts)`」的文件报告（即 `-test.` 与 `-tests.` 两种旧形态）；点分形态文件无论前缀是否对应已登记配置或技能目录名都不再判错名（前缀是否对应仍决定它是否充当守护，见 EXPECT-01/02）。错名诊断照旧附相对仓库根的 POSIX 路径、逐个独立报告、不计入守护。（归属验收规格 SPEC-02）

##### SC-4 分区命名校验只判旧连字符形态错名

- 对应：SPEC-02；输入：config 分区混放守护名点分文件、非守护名点分文件（helper-note.test.mjs）与两种旧形态文件；预期：命名诊断恰两条且都指向旧形态文件，非守护名点分文件不报，仅 eslint.config.mjs 报缺守护；实际：scripts/tests/export/no-missing-config-tests-dotname-test.mjs › test_分区命名校验只判旧连字符形态错名（当前红灯：现状报 4 条命名诊断含两个点分文件）。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-config-tests-dotname.test.mjs",
  "method": "test_分区命名校验只判旧连字符形态错名"
}
```

### EXPECT-04 bin/export 两分区同步新约定

**EXPECT-04 bin/export 两分区同步新约定**：no-missing-bin-tests 与 no-missing-exports-tests 的覆盖定位改为 `<前缀>[-<后缀段>].test.(mjs|ts|mts|cts)`（bin 前缀取清单命令名、export 前缀取入口文件名去扩展名，经 exports-test-analysis 的证据文件定位同一口径）；分区命名校验同样只判旧形态错名、不再核前缀与空后缀段；提示文案（missingBinTestFile / missingExportsMethod / binTestNaming / exportsTestNaming）同步更新。litenvi-node 身份的 native-reference 守护名豁免同步扩到新形态（既有两种旧形态在过渡期并存放行，见 design.md）。（归属验收规格 SPEC-03）

##### SC-5 export分区命名同步只判旧形态错名

- 对应：SPEC-03；输入：export 分区放点分覆盖名 entry-core.test.mjs（实际调用入口两方法）、旧连字符名 entry-legacy-test.mjs 与非守护名 helper-note.test.mjs；预期：exportsTestNaming 恰一条指向旧形态文件，无 missingExportsMethod（点分覆盖证据被采纳），非守护名点分文件放行；实际：scripts/tests/export/no-missing-config-tests-dotname-test.mjs › test_export分区命名同步只判旧形态错名（当前红灯：现状把两个点分文件判错名并报方法缺失）。bin 分区与 export 分区走同一 `i_isCoverTestName` 单一来源，SC-5 的翻转覆盖两规则共用谓词；bin 侧既有用例按 design.md 影响清单修订。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-config-tests-dotname.test.mjs",
  "method": "test_export分区命名同步只判旧形态错名"
}
```

### EXPECT-05 入口规则守护名识别扩族

**EXPECT-05 入口规则守护名识别扩族**：no-undeclared-entry-in-test 的 config 分区按新名族认定守护测试文件（`<配置主干>[-<后缀段>].test.(ext)`），带后缀段的新守护名文件不再报 undeclaredConfigTest；不识别名族的文件（如 arbitrary.test.mjs）照旧报 undeclaredConfigTest，证据要求（真实读取 + 断言）不变。（归属验收规格 SPEC-04）

##### SC-6 入口规则按新名族认定config守护文件

- 对应：SPEC-04；输入：入口规则受检文件名 `package-fields.test.mjs`，内容为真实读取清单并断言 name 字段；预期：messageId 空数组（不报 undeclaredConfigTest）；实际：scripts/tests/export/no-missing-config-tests-dotname-test.mjs › test_入口规则按新名族认定config守护文件（当前红灯：现状报 undeclaredConfigTest，不改会导致改名后全仓 lint 翻红）。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-config-tests-dotname.test.mjs",
  "method": "test_入口规则按新名族认定config守护文件"
}
```

- 开发新增（实施阶段登记，非红灯用例）：入口规则扩族的补充放行用例，放 config-partition.test.mjs（该文件既有入口规则 config 分区用例的同族文件）；输入：文件名 package-fields.test.mjs，内容为真实读取清单并断言 name 字段；预期：messageId 空数组（SPEC-04 扩族后新名族被认定为已登记配置的守护文件）。

```code-ref-js
{
  "path": "scripts/tests/export/config-partition.test.mjs",
  "method": "test_带后缀段新名族被认定为守护文件"
}
```

## 未覆盖范围

- UC-1（对应 SCEN-7）：99 个文件的改名不逐个登记红灯用例——批量机械改名按护栏口径核验（见 SPEC-05 豁免理由与 design.md 四条核验），其中被波及的既有用例修订已逐文件列档于 design.md 影响清单。（结论：已答复——改名随本单一次完成、不逐个登记，2026-12-24 用户选定口径；落实：开发按 design.md「改名核验方式」四条护栏核验，并同步 49 处引用块与 package.json glob）
- UC-2（对应 SCEN-8）：litenvi-node 仓的 22 个文件改名不在本单执行——由该仓 BUG-20261224-001 在本单发布后跟进，本单只保证过渡期豁免口径。（结论：另立单——litenvi-node 仓 BUG-20261224-001（跨仓条目）跟进，2026-12-24 用户已定口径；落实：本单 design.md 留存交接口径与 native-reference 豁免过渡方案，本单不进 litenvi-node 目录）
