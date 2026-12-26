# REQ-20261226-001 1.4.0 发布检查第 1 次

## 背景

看板在 1.4.0 版本从不稳定变为稳定时自动创建本条目（创建即置为已接受），仅作本次发布检查的留痕记录，不阻塞版本稳定性与发布。版本计划为 BLD-20261226-001 · 1.4.0，本次是第 1 次发布检查。人工接受后可交 AI 开发按下方规格执行检查，处理结论写进本条目 test-report.md，供发布人员逐项核对。

本轮依据 21 个已合入条目：

- REQ-20261213-001 新增规则：检测代码读写的未声明环境变量。
- BUG-20261214-001 npm 打包清单只含 README：GUIDE、FEATURES、CHANGELOG、API-export 及英文版不会进包，README 互链发布后失效。
- REQ-20261214-003 统一 bin、config 和 export 分区的测试文件命名与递归校验。
- REQ-20261215-001 默认配置拦截宽松依赖版本范围并补齐回归测试。
- REQ-20261215-002 集中管理 ESLint 行内禁用指令。
- REQ-20261215-005 测试注释规则逐项检查四要素；规则报错文案自带要求并引用参考文档，文档路径可配置。
- REQ-20261216-001 在 createConfig 中统一启用 bin 与 exports 测试覆盖检查。
- REQ-20261216-002 默认模块黑名单加入 playwright，并移除 no-unmanaged-js 规则 zcode-new-req。
- REQ-20261217-002 新增 lint 规则：禁止使用未登记的环境变量。
- REQ-20261217-003 界面按钮点击后必须有结果断言的测试规则。
- REQ-20261218-001 no-business-imports-in-lib：动态加载目标落在 lib 目录内时不报 unresolvedTarget。
- REQ-20261218-002 1.3.0 发布检查第 1 次。
- REQ-20261218-003 在 package.json 显式声明 ATB 项目语言为 JS。
- BUG-20261220-001 删除 LICENSE.md 和 LICENSE_en.md。
- BUG-20261221-001 BUG-20261220-001 合回后复验红灯：根文档删除未随收口生效。
- REQ-20261221-002 修正 REQ-20261217-003 的归属与文档：点击后断言规则不覆盖没点击的用例。
- REQ-20261222-001 原生模块豁免表去硬编码，exports 守护按访问级别区分 i_/t_/只读成员。
- REQ-20261222-002 exports 守护遗留三缺口：ESM 默认导入采信、只读成员读取算证据、native-reference 守护名豁免。
- BUG-20261222-001 no-missing-exports-tests 在入口无合规覆盖文件时崩溃：covered.readNames 为 undefined。
- BUG-20261224-001 no-missing-config-tests 的递归命名校验漏掉 skillsDir：按技能目录名命名的守护测试被必判错名。
- BUG-20261224-002 no-missing-config-tests 的守护测试命名约定搞错了：应保留 .test.mjs 结尾，而不是 -test.mjs。

领取时的基线事实（在条目工作区核实）：package.json 顶层 version 仍为 1.3.0；CHANGELOG.md 与 CHANGELOG_en.md 里本版内容目前记在「未发布」段下，还没有 1.4.0 段；根目录已有无扩展名的 LICENSE，LICENSE.md 与 LICENSE_en.md 已随本轮合入删除；package.json 没有声明 bin。

## 痛点

发布前需要把 dev 里的版本元数据、面对使用者的发布文档与实际变更对齐。本轮合入了 21 个条目（含三条新规则、多条行为修正与两份许可证文件的删除），若只更新部分版本字段或部分文档，使用方从 npm 装到的包和随包文档会互相矛盾，发布人员也无法从单一提交和检查记录确认实际发行版本及文档覆盖范围。

## 规格

### 正常流程

- SPEC-01 前置：目标分支 dev 已包含本次发布内容。操作：把版本号 1.4.0 写入项目里所有带版本字段的位置——package.json 顶层 version 按 setVersion 定点写回口径（只替换 version 字符串值，保留文件原格式与其余内容）写入，package-lock.json 的顶层 version 与 packages[""].version 两处同步更新（本项目只有根清单，没有其他插件清单）。预期：两份清单的版本字段统一为 1.4.0 并提交到 dev 分支，依赖包版本字段不随本项目版本更新；验收以 dev 对应提交中的版本值为准。

- SPEC-02 前置：附录「本次发布变更清单」与看板清单对比页同源（未发布版本以 main 为基准比较 dev）。操作：按 SKILLS 文件 / 配置文件 / 产品使用文档 / 对外接口文件四组逐项核对每个变更项。预期：配置文件与对外接口文件逐项路径可达——文件在仓库里真实存在，package.json 的 exports 等清单声明能找到它（本包无 bin 声明）；产品使用文档逐项描述准确——文档内容与这一版实际行为一致；结论按变更项逐项记入 test-report.md。

- SPEC-03 前置：本轮合入范围即背景所列 21 个条目。操作：逐份核对 README.md、GUIDE.md、CHANGELOG.md、FEATURES.md、AGENTS.md、DESIGN.md 及其语言变体是否需要随本版内容优化，需要优化的随本需求开发完成修改，并沿「文档与翻译」流程完成各语言翻译。预期：CHANGELOG.md 与 CHANGELOG_en.md 有 1.4.0 对应的变更记录段（现记在「未发布」段下的内容落到 1.4.0 段），两种语言内容一致且覆盖本轮已合入变更；每份文档的处理结论记入 test-report.md。

- SPEC-04 前置：根目录已有无扩展名的 LICENSE。操作与预期：按 REQ-20261220-007 口径根目录只保留这一份许可证正文，沿用其原许可与版权信息、不再另生成许可证；LICENSE.md 与 LICENSE_en.md 保持已删除状态，发布文档清单与互链不再指向它们；package.json files 里的 LICENSE 路径可达。

- SPEC-05 前置：SPEC-01 至 SPEC-04 的核对已完成。操作：在本条目 test-report.md 写明本次是第几次检查、依据了哪些条目或 Bug、每份文档的处理结论，以及本次发布变更清单里每个变更项的检查结论（路径可达性 / 描述准确性）。预期：四组变更项逐项留痕、无遗漏；某组确无变更时写明已按既有清单复查。

### 异常流程

- SPEC-06 版本写回失败（清单读不到、没有可写回的 version 字段等）时，停在版本写入步骤如实说明，不得跳过或伪造，后续发布动作（变更清单核对、文档优化、结论留痕）不再执行。

- SPEC-07 发现待核对的发布文档缺失时，创建缺失文档并沿「文档与翻译」流程补齐对应语言版本；完全没有许可证文件时才准备一份，沿用项目清单已声明的许可协议（本包 package.json 声明 MIT），未声明时默认按 MIT；候选许可证条款有实质差异时先由人工确认有效许可再清理。补齐后按 SPEC-03、SPEC-04 同一口径验收。

### 界面展示

不涉及界面改动。

### 验收方式

SPEC-01 与 SPEC-04 的版本和许可字段属包清单事实，开发阶段可用可执行用例核对发行版本与包清单；SPEC-02、SPEC-03、SPEC-05 是逐项人工核对，结论逐项写进 test-report.md 交人工核对。本条目是看板自动创建的发布检查记录单，分析阶段按发布检查类条目的人工检查口径不登记红灯用例。SPEC-01、SPEC-03、SPEC-05 对应的三个版本耦合守护用例沿上一轮发布检查（REQ-20261218-002）登记的护栏逐轮更新：本轮已随交回分析在条目工作区把断言修订到 1.4.0 口径（发行版本、双语 1.4.0 日志、核对记录三例），属护栏用例不登记引用块，开发上报时按登记约定补录到 test-cases.md 对应 SC 块。

## 附录：本次发布变更清单

与看板清单对比页同源；未发布版本以 main 为基准比较 dev，每个变更项都要检查到。

### 配置文件

- 修改 eslint.config.mjs
- 修改 package.json

### 产品使用文档

- 修改 AGENTS_en.md
- 修改 AGENTS.md
- 修改 API-export_en.md
- 修改 API-export.md
- 修改 CHANGELOG_en.md
- 修改 CHANGELOG.md
- 修改 FEATURES_en.md
- 修改 FEATURES.md
- 修改 GUIDE_en.md
- 修改 GUIDE.md
- 删除 LICENSE_en.md
- 删除 LICENSE.md
- 修改 README_en.md
- 修改 README.md

### 对外接口文件

- 修改 scripts/config.mjs
- 修改 scripts/plugin.mjs
- 修改 scripts/rules/no-blacklist-module-imports.mjs
- 修改 scripts/rules/no-business-imports-in-lib.mjs
- 修改 scripts/rules/no-fixed-sleep-in-test.mjs
- 修改 scripts/rules/no-invalid-test-assertions.mjs
- 修改 scripts/rules/no-missing-bin-tests.mjs
- 修改 scripts/rules/no-missing-config-tests.mjs
- 修改 scripts/rules/no-missing-exports-tests.mjs
- 修改 scripts/rules/no-missing-test-comment.mjs
- 修改 scripts/rules/no-out-of-level-access.mjs
- 修改 scripts/rules/no-test-case-imports-in-test.mjs
- 新增 scripts/rules/no-unasserted-page-click-in-test.mjs
- 修改 scripts/rules/no-undeclared-entry-in-test.mjs
- 新增 scripts/rules/no-unregistered-env-values.mjs
- 新增 scripts/rules/no-unregistered-eslint-disable.mjs
- 修改 scripts/rules/no-wrong-access-level.mjs
