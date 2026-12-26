# 测试用例 — REQ-20261226-001

## 用例统计

本条目是看板自动创建的发布检查记录单（1.4.0 发布检查第 1 次，版本计划 BLD-20261226-001），验收方式为按发布动作清单逐项人工核对、结论留痕 test-report.md。分析阶段按发布检查类条目的人工检查口径不登记红灯用例（随 `refine done --no-red-tests` 声明交人工核对），用例文档不设 code-ref 引用块；三个版本耦合守护用例属发布护栏，分析阶段不登记引用块；开发上报时已按登记约定把三个用例的 code-ref-js 引用块补录到 SC-01、SC-03、SC-05 块（本次开发未新增用例，只修订断言到 1.4.0 口径并补录登记）。

7 项规格各有 1 个 SC 用例说明块，其中 3 个（SPEC-01、SPEC-03、SPEC-05）有修订后的可执行守护用例支撑，4 个（SPEC-02、SPEC-04、SPEC-06、SPEC-07）为人工核对或对照场景；SPEC-02、SPEC-04 另有既有守护用例持续覆盖，SPEC-06、SPEC-07 本版未触发。

### 用例影响：本单规格对既有用例的修订

上一轮发布检查（REQ-20261218-002）登记的三个守护用例把发行版本、双语日志段与核对记录冻结在 1.3.0 口径，与本单 SPEC-01（版本写回 1.4.0）、SPEC-03（CHANGELOG 落 1.4.0 段）冲突：版本写回后旧断言必红，用例保护检查会拦下上报。开发按此交回分析，本轮已在条目工作区修订 `scripts/tests/config/package-fields.test.mjs`（修订稿随停放现场保留，本轮逐例核对确认无误）：

| 用例编号与名称（原登记） | 实际文件/方法（修订后） | 对应规格 | 受影响断言与副作用 | 修订动作及原因 |
| --- | --- | --- | --- | --- |
| 发行版本在包清单和锁文件中统一为 1.3.0 · test_release_version_for_1_3_0 | scripts/tests/config/package-fields.test.mjs · test_release_version_for_1_4_0 | SPEC-01 | 三处版本断言 1.3.0 → 1.4.0，注释单号换为本单 SPEC-01 | 修改：版本写回后旧断言必红；发布检查护栏随目标版本逐轮更新 |
| 中英文 1.3.0 日志覆盖四个条目 · test_release_changelog | 同文件 · test_release_changelog_1_4_0 | SPEC-03 | 版本段 1.3.0 → 1.4.0；覆盖清单从上轮 4 项换为本轮 17 个有使用方可见变化的条目 | 修改：CHANGELOG 1.4.0 段须与本轮条目清单逐项对应 |
| 发布核对记录包含计划、条目和文档结论 · test_release_review_record | 同文件 · test_release_review_record_1_4_0 | SPEC-05 | 记录目录换为本条目 design.md；版本计划换 BLD-20261226-001；双语文档结论行补 API-export，无扩展名 LICENSE 单独一行断言 | 修改：随条目目录与本轮发布文档清单更新 |

反查记录：三个旧方法名在 `scripts/` 下已无引用；仍提及它们的只有 REQ-20261218-002 及其后续条目（如 BUG-20261220-001）的已合入登记文档，属历史留痕，不在本单修订范围。三个修订用例断言的是本版既成事实（工作区内已随版本写回与文档更新为绿），属护栏用例，分析阶段不登记 code-ref 引用块，开发上报时已补录登记。

核对范围覆盖 7 项规格：SPEC-01（版本字段写入 dev）、SPEC-02（变更清单逐项核对）、SPEC-03（发布文档逐份核对与双语一致）、SPEC-04（许可证单一化口径）、SPEC-05（处理结论留痕）为正常流程，SPEC-06（版本写回失败即停）、SPEC-07（缺失文档补建）为异常流程。

未覆盖范围：各语言翻译质量、「文档与翻译」流程的实际执行、dev 提交差异复核不在本单用例范围内，按人工核对口径由发布人员检查。

### 场景登记

- SCEN-01 核对 dev 中的发行版本字段（对应：SPEC-01 SC-01）
- SCEN-02 逐组逐项核对发布变更清单（对应：SPEC-02 SC-02）
- SCEN-03 逐份核对发布文档与双语一致（对应：SPEC-03 SC-03）
- SCEN-04 核对许可证单一化口径（对应：SPEC-04 SC-04）
- SCEN-05 核对处理结论留痕（对应：SPEC-05 SC-05）
- SCEN-06 版本写回失败即停（对应：SPEC-06 SC-06）
- SCEN-07 缺失发布文档的补建（对应：SPEC-07 SC-07）

## 具体用例

### SPEC-01 前置：目标分支 dev 已包含本次发布内容。操作：把版本号 1.4.0 写入项目里所有带版本字段的位置——package.json 顶层 version 按 setVersion 定点写回口径（只替换 version 字符串值，保留文件原格式与其余内容）写入，package-lock.json 的顶层 version 与 packages[""].version 两处同步更新（本项目只有根清单，没有其他插件清单）。预期：两份清单的版本字段统一为 1.4.0 并提交到 dev 分支，依赖包版本字段不随本项目版本更新；验收以 dev 对应提交中的版本值为准。

##### SC-01 核对包清单及锁文件的发行版本

从条目工作区加载真实 npm 文件，检查公共插件入口可加载，断言包清单、锁文件顶层和锁文件根项目版本均为 1.4.0（沿 REQ-20261218-002 SPEC-01 登记的发行版本守护，随 1.4.0 目标版本更新断言与方法名）。合回 dev 后以 dev 对应提交复核依赖版本无差异。执行守护：`scripts/tests/config/package-fields.test.mjs` 的 `test_release_version_for_1_4_0`（已随停放现场修订到 1.4.0 口径，开发上报补录引用块）。

```code-ref-js
path: scripts/tests/config/package-fields.test.mjs
method: test_release_version_for_1_4_0
```

### SPEC-02 前置：附录「本次发布变更清单」与看板清单对比页同源（未发布版本以 main 为基准比较 dev）。操作：按 SKILLS 文件 / 配置文件 / 产品使用文档 / 对外接口文件四组逐项核对每个变更项。预期：配置文件与对外接口文件逐项路径可达——文件在仓库里真实存在，package.json 的 exports 等清单声明能找到它（本包无 bin 声明）；产品使用文档逐项描述准确——文档内容与这一版实际行为一致；结论按变更项逐项记入 test-report.md。

##### SC-02 逐组逐项核对变更清单

按 README 附录的四组清单逐项检查：配置文件与对外接口文件核对文件真实存在且能被 package.json 的 exports 等声明入口找到（新增的 no-unasserted-page-click-in-test、no-unregistered-env-values、no-unregistered-eslint-disable 三条规则文件重点核对）；产品使用文档核对描述与本版实际行为一致。每个变更项的结论（含发现的修复动作）写进 test-report.md。四组清单的逐项核对属发布检查的人工核对口径；包内发布文档相对链接可达性另由 BUG-20261214-001 登记的守护用例（同文件 `test_release_doc_links_resolve_in_package`）持续覆盖，本单无新增可测代码行为。

豁免专用用例：变更清单逐项核对属人工检查口径，结论留痕 test-report.md；链接可达性由既有守护用例持续覆盖。

### SPEC-03 前置：本轮合入范围即背景所列 21 个条目。操作：逐份核对 README.md、GUIDE.md、CHANGELOG.md、FEATURES.md、AGENTS.md、DESIGN.md 及其语言变体是否需要随本版内容优化，需要优化的随本需求开发完成修改，并沿「文档与翻译」流程完成各语言翻译。预期：CHANGELOG.md 与 CHANGELOG_en.md 有 1.4.0 对应的变更记录段（现记在「未发布」段下的内容落到 1.4.0 段），两种语言内容一致且覆盖本轮已合入变更；每份文档的处理结论记入 test-report.md。

##### SC-03 逐份核对发布文档与双语一致

读取 CHANGELOG.md 与 CHANGELOG_en.md，断言各有与包清单版本一致的 1.4.0 段，且本轮 17 个有使用方可见变化的条目编号在两种语言的 1.4.0 段都出现（沿 REQ-20261218-002 SPEC-02 登记的日志守护，随 1.4.0 目标版本与条目清单更新断言与方法名）；逐份核对与随本单的文档修正结论见 design.md「发布核对记录」与 test-report.md，翻译经「文档与翻译」流程人工复核。执行守护：`scripts/tests/config/package-fields.test.mjs` 的 `test_release_changelog_1_4_0`（已随停放现场修订到 1.4.0 口径，开发上报补录引用块）。

```code-ref-js
path: scripts/tests/config/package-fields.test.mjs
method: test_release_changelog_1_4_0
```

### SPEC-04 前置：根目录已有无扩展名的 LICENSE。操作与预期：按 REQ-20261220-007 口径根目录只保留这一份许可证正文，沿用其原许可与版权信息、不再另生成许可证；LICENSE.md 与 LICENSE_en.md 保持已删除状态，发布文档清单与互链不再指向它们；package.json files 里的 LICENSE 路径可达。

##### SC-04 核对许可证单一化口径

断言根目录只有无扩展名的 LICENSE，LICENSE.md 与 LICENSE_en.md 不存在，发布文档与互链不再引用这两个文件名，package.json 的 files 数组含 LICENSE 且路径可达，LICENSE 内容保持原许可与版权信息未被重写。上述断言由既有守护用例持续覆盖：同文件 `scripts/tests/config/package-fields.test.mjs` 的 `test_license_markdown_variants_removed`（BUG-20261220-001 登记）与 `test_release_package_files`、`test_release_doc_links_resolve_in_package`（REQ-20261218-002 / BUG-20261214-001 登记），本单未新增许可证相关行为，不再重复建用例。

豁免专用用例：许可证口径由既有守护用例持续覆盖，本单无新增许可证行为。

### SPEC-05 前置：SPEC-01 至 SPEC-04 的核对已完成。操作：在本条目 test-report.md 写明本次是第几次检查、依据了哪些条目或 Bug、每份文档的处理结论，以及本次发布变更清单里每个变更项的检查结论（路径可达性 / 描述准确性）。预期：四组变更项逐项留痕、无遗漏；某组确无变更时写明已按既有清单复查。

##### SC-05 核对处理结论留痕

读取本条目 design.md 的「发布核对记录」，断言记录版本与包清单一致、含「第 1 次检查」与 BLD-20261226-001、含本轮 17 个可见变化条目的编号、七对双语文档与无扩展名 LICENSE 各有处理结论（沿 REQ-20261218-002 SPEC-03 登记的记录守护，随条目目录与本轮文档清单更新断言与方法名）；正式 test-report.md 由 ATB 上报生成，生成后按同一清单复核。执行守护：`scripts/tests/config/package-fields.test.mjs` 的 `test_release_review_record_1_4_0`（已随停放现场修订到 1.4.0 口径，开发上报补录引用块）。

```code-ref-js
path: scripts/tests/config/package-fields.test.mjs
method: test_release_review_record_1_4_0
```

### SPEC-06 版本写回失败（清单读不到、没有可写回的 version 字段等）时，停在版本写入步骤如实说明，不得跳过或伪造，后续发布动作（变更清单核对、文档优化、结论留痕）不再执行。

##### SC-06 版本写回失败的处置

对照场景：清单读不到或没有可写回的 version 字段时，检查记录如实说明失败原因，不出现跳过或伪造的版本结论，变更清单核对、文档优化与结论留痕不产生「已完成」的记录。本版实际写回成功（SPEC-01 已核），该异常分支未触发；触发时按规格停在版本写入步骤并在 test-report.md 如实记录，无既定可自动化行为，不预设用例。

豁免专用用例：异常分支本版未触发，触发时按规格停在版本写入步骤并如实记录。

### SPEC-07 发现待核对的发布文档缺失时，创建缺失文档并沿「文档与翻译」流程补齐对应语言版本；完全没有许可证文件时才准备一份，沿用项目清单已声明的许可协议（本包 package.json 声明 MIT），未声明时默认按 MIT；候选许可证条款有实质差异时先由人工确认有效许可再清理。补齐后按 SPEC-03、SPEC-04 同一口径验收。

##### SC-07 缺失发布文档的补建

对照场景：任一发布文档（含语言变体）缺失时，检查缺失文档被重建、语言变体同步补齐并满足 SPEC-03 的同一验收口径；许可证完全缺失的场景按 package.json 已声明的 MIT（未声明时默认 MIT）准备一份，候选文件许可条款有实质差异时先留人工确认记录再清理，补齐后满足 SPEC-04 的同一验收口径。本版七对发布文档与 LICENSE 齐备（逐项核对见 test-report.md），补建分支未触发；触发时沿「文档与翻译」流程人工核对，不预设用例。

豁免专用用例：补建分支本版未触发，触发时沿「文档与翻译」流程人工核对。
