# REQ-20261226-001 1.4.0 发布检查第 1 次

- 状态：submitted（待人工接受）
- 创建：2026-12-26T00:51:35.199Z

## 描述

本需求由看板在版本从不稳定变为稳定时自动创建，创建即置为已接受，仅作本次发布检查的留痕记录，不阻塞版本稳定性与发布；发布动作清单如下，如需执行可交 AI 开发按说明处理，处理结论写进本需求的 test-report.md。

## 发布检查（第 1 次）

- 版本计划：BLD-20261226-001 · 1.4.0
- 本次是第 1 次发布检查。
- 依据当前已合入条目（21 个）：REQ-20261213-001（新增规则：检测代码读写的未声明环境变量）、BUG-20261214-001（npm 打包清单只含 README：GUIDE、FEATURES、CHANGELOG、API-export 及英文版不会进包，README 互链发布后失效）、REQ-20261214-003（统一 bin、config 和 export 分区的测试文件命名与递归校验）、REQ-20261215-001（默认配置拦截宽松依赖版本范围并补齐回归测试）、REQ-20261215-002（集中管理 ESLint 行内禁用指令）、REQ-20261215-005（测试注释规则逐项检查四要素；规则报错文案自带要求并引用参考文档，文档路径可配置）、REQ-20261216-001（在 createConfig 中统一启用 bin 与 exports 测试覆盖检查）、REQ-20261216-002（默认模块黑名单加入 playwright，并移除 no-unmanaged-js 规则 zcode-new-req）、REQ-20261217-002（新增 lint 规则：禁止使用未登记的环境变量）、REQ-20261217-003（界面按钮点击后必须有结果断言的测试规则）、REQ-20261218-001（no-business-imports-in-lib：动态加载目标落在 lib 目录内时不报 unresolvedTarget）、REQ-20261218-002（1.3.0 发布检查第 1 次）、REQ-20261218-003（在 package.json 显式声明 ATB 项目语言为 JS）、BUG-20261220-001（删除 LICENSE.md 和LICENSE_en.md）、BUG-20261221-001（BUG-20261220-001 合回后复验红灯：根文档删除未随收口生效）、REQ-20261221-002（修正 REQ-20261217-003 的归属与文档：点击后断言规则不覆盖没点击的用例）、REQ-20261222-001（原生模块豁免表去硬编码，exports 守护按访问级别区分 i_/t_/只读成员）、REQ-20261222-002（exports 守护遗留三缺口：ESM 默认导入采信、只读成员读取算证据、native-reference 守护名豁免）、BUG-20261222-001（no-missing-exports-tests 在入口无合规覆盖文件时崩溃：covered.readNames 为 undefined）、BUG-20261224-001（no-missing-config-tests 的递归命名校验漏掉 skillsDir：按技能目录名命名的守护测试被必判错名）、BUG-20261224-002（no-missing-config-tests 的守护测试命名约定搞错了：应保留 .test.mjs 结尾，而不是 -test.mjs）

### 一、把版本号写入 dev 并提交

- 把版本号 1.4.0 写入项目里所有带版本字段的位置（package.json、package-lock.json、存在的插件清单等），并提交到 dev 分支。其中 package.json 的顶层 version 字段按栈目录 package-info 的定点写回口径（setVersion：只替换 version 字符串值、保留文件原格式与其余内容）写入；写回失败（清单读不到、没有可写回的 version 字段等）即停在这里如实说明，不得跳过或伪造，后续发布动作不再执行。

### 二、本次发布变更清单（清单对比）

- 以下变更清单与清单对比页同源（未发布版本以 main 为基准比较 dev），按 SKILLS 文件 / 配置文件 / 产品使用文档 / 对外接口文件四组逐项列出，每个变更项都要检查到。
- 对外接口与配置文件逐项核对路径可达性：文件在仓库里真实存在，package.json（bin、exports 等声明入口）等清单声明能找到它。
- 产品使用文档逐项核对描述准确性：文档内容与这一版实际行为一致。
#### 配置文件

- 修改 eslint.config.mjs
- 修改 package.json

#### 产品使用文档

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

#### 对外接口文件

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

### 三、逐份核对发布文档是否需要优化

- 逐份核对以下发布文档是否需要随本版内容优化（不存在的自动创建）：README.md、GUIDE.md、CHANGELOG.md、FEATURES.md、AGENTS.md、DESIGN.md 及其语言变体。
- CHANGELOG.md 需要有版本 1.4.0 对应的变更记录段落。
- 根目录只保留一份许可证正文：许可证文件恒为根目录无扩展名的 LICENSE（REQ-20261220-007 口径）；先检查 LICENSE 是否已存在，已有合法许可证时沿用其原许可与版权信息，不再另生成一份。
- 存在多份重复许可证正文时，保留有效主文件并删除多余副本，同步更新发布文档清单与引用；候选文件许可条款有实质差异时，先由人工确认有效许可再清理。
- 完全没有许可证文件时才准备一份：沿用项目清单已声明的许可协议；项目未声明时默认按 MIT 协议准备。
- 需要优化的文档随本需求的 AI 开发完成修改，并完成各语言翻译；翻译沿用「文档与翻译」页签的翻译流程。

### 四、处理结论留痕

- 开发完成后在本需求 test-report.md 写明：本次是第几次、依据了哪些条目或 Bug、每份文档的处理结论，以及本次发布变更清单里每个变更项的检查结论（路径可达性 / 描述准确性，按变更项逐项留痕；四组均无变更时写明已按既有清单复查）。

## 验收标准

- [ ] （待补充）
