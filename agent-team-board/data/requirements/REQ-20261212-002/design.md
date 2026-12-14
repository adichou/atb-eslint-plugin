# 设计 — REQ-20261212-002 检查 npm 包的每个 bin 命令是否有测试用例

> 由 Agent 在 /dev 开发前补充，人可随时批注。

## 背景

现有入口检查（`atb/no-undeclared-entry-in-test`）从测试用例出发：bin 分区的用例必须调用声明入口。反方向没有检查——往 package.json 新增 bin 命令后，即使没有任何用例调用它，检查仍然全绿。本单补上反方向：从 bin 声明出发，逐个命令核对是否有实际调用其入口的测试用例。

## 方案

（技术选型、接口设计、影响面）

**开源选型（REQ-20260909-015）**：无新增依赖。bin 枚举与驱动证据全部复用本仓既有实现——`lib/test-entry-analysis.mjs` 的 `i_testEntryManifest`（清单 bin 字段枚举）与 `i_analyzeTestEntries`（用例实际调用入口的静态调用图），文件读取走已有运行时依赖 `litenvi-node` 的 `lite-fs`；未引入开源库，自研理由是这条规则就是本仓规则库的一部分，引用的是自家 lib（不存在 licenses.md 要求）。

### 规则形态：atb/no-missing-bin-tests

- **锚点与报告位置**：包根 `eslint.config.mjs` 的 Program 节点，与 `atb/no-missing-config-tests` 同一锚定口径——规则挂在其上必然接线（fail-loud），且不需要 JSON parser。每个缺少覆盖的 bin 命令报一条诊断。
- **命令枚举**：受检文件向上找最近 package.json 确定包根（家族自锚定），读真实清单的 `bin` 字段——字符串形态按包名短名认定单命令，对象形态逐键枚举（与入口规则的清单口径一致）。
- **候选用例定位**：`<testDir>/bin/`（缺省 `scripts/tests/bin/`）内递归收集文件，跳过 node_modules 与点号目录；文件名须匹配 `<入口文件名去掉扩展名>-<后缀>-tests.mjs`（后缀至少一个字符，如 `cli-help-tests.mjs`）。入口 base 取入口文件 basename 去掉最后一个扩展名。
- **覆盖认定（README 规格第 4 条「多个命令共用同一入口文件时如何认定覆盖，在分析阶段明确」——分析未记录，本设计明确）**：
  - 覆盖按**入口文件**认定：命名匹配的候选用例经静态调用图（`i_analyzeTestEntries`，全文件、不逐例）实际驱动了该入口文件——进程驱动的目标路径等于清单解析出的入口绝对路径、且不在收尾（cleanup）阶段——即算覆盖。多个命令共用同一入口文件时，这批用例同时覆盖共用它的全部命令；诊断仍逐命令给出命令名与其入口文件。
  - 只读取清单、在字符串或注释里提到命令名、驱动其他命令的入口、`npm pack` / `npm install` 交付类调用与无法解析目标的宿主工具调用，都不能归因到具体入口，一律不算覆盖。
  - **存在才要求**：bin 指向的入口文件在仓库中不存在时不设该条要求（与配置守护「清单条目不存在不设要求」同口径；入口缺失属清单错误，不由本规则报）。
- **诊断分级**：bin 分区无命名匹配文件报 `missingBinTestFile`；有命名匹配文件但无一实际驱动入口报 `binTestNoDrive`；候选用例静态分析失败（helper 解析失败、超出预算）报 `binTestAnalysisFailed` 并不计入覆盖；清单不可读报 `binManifestUnreadable`。静态分析不执行受检命令与测试。
- **选项**：`{ testDir }`（缺省 `scripts/tests`，绝对路径传入即抛，家族口径）。工厂在 `eslint.config.mjs` 规则块内以 `['error', { testDir }]` 接线。

### 测试文件名识别同步（README 尾注「接入时须同步验证 ESLint 和 npm 测试发现能识别新文件名」）

- `atb/no-undeclared-entry-in-test` 的测试文件识别从 `.test.[cm]?js` 扩展为同时接受 `-tests.mjs`（命名格式固定 `.mjs` 后缀），新命名文件同样落入分区并接受逐例入口检查；
- `atb/no-test-case-imports-in-test` 的「测试文件」目标识别同步接受 `-tests.mjs`，测试之间不能互导新命名的测试文件；
- 其余测试纪律规则按 testDir 目录身份管辖，不依赖文件名，无需改动；`module-access` 的测试目标判定已含 testDir 成员判定。
- npm 测试发现：本仓自身没有 bin 命令、也没有 `-tests.mjs` 文件，`npm test` 的 `scripts/tests/**/*.test.mjs` glob 无需改动；接入方按自身测试发现配置收录新命名文件（接入说明写入 README）。

## 影响面

- 新增 `scripts/rules/no-missing-bin-tests.mjs`；`scripts/plugin.mjs` 注册与具名导出；`scripts/config.mjs` 在根配置规则块接线。
- 修改 `scripts/rules/no-undeclared-entry-in-test.mjs`、`scripts/rules/no-test-case-imports-in-test.mjs` 的测试文件名识别正则。
- README 规则一览、bin 分区说明与接入提示同步。
- 本仓自检不受影响：本仓 package.json 未声明 bin，规则零报告；仓库内无 `-tests.mjs` 文件，识别扩展不改变存量结论。

## 风险与边界

- 静态调用图不执行受检代码；无法解析的动态驱动不猜测，宁可如实报缺覆盖（宁误报不漏报的家族口径）。
- 与并行的 REQ-20261212-001（export 分区同款覆盖规则）和 REQ-20261212-003（config 守护命名统一）共享命名格式，但不改动对方负责的分区逻辑；plugin/config/README 的合入冲突由收口合并处理。
- bin 分区里非 `-tests.mjs` 命名的文件不参与覆盖认定，也不由本规则另报（分区纪律由入口规则按用例负责）。
