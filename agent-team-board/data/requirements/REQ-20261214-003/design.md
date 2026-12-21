# 设计 — REQ-20261214-003 统一 bin、config 和 export 分区的测试文件命名与递归校验

> 由 Agent 在 /dev 开发前补充，人可随时批注。

## 背景

三条分区覆盖规则的命名口径当前不一致（bin/export 认 `-tests.` 复数形态、config 认 `.test.` 点分形态，bin 前缀取入口文件名），且错名文件没有独立诊断。条目 README 的规格清单（SPEC-01～SPEC-06）是本设计的唯一依据。

## 方案

（技术选型、接口设计、影响面）

- **命名约定单一来源扩展（scripts/lib/naming-conventions.mjs）**：新增统一覆盖测试命名判定与解析——形态 `<前缀>-<非空后缀>-test.(mjs|ts|mts|cts)`：按最后一个 `-test.<ext>` 取主干，再按主干最后一个连字符切分前缀与后缀段，后缀段非空才合规；测试文件身份在既有 `.test.`、`-tests.` 两类之上补 `-test.` 连字符单数形态（供分区命名校验圈定受检文件）。三条规则与既有 `i_isCoverTestName` / `i_configTestNames` 的调用点全部切换到同一来源，不在规则内重复写尾巴。
- **三条规则各加一道「递归命名扫描」**：复用各自的分区递归枚举（bin 的 f_walkBinPartition、config/export 的 f_walkFiles，均已跳过 node_modules 与点号目录），对枚举出的每个测试文件形态文件按本分区目标集合核对前缀（bin 目标=清单命令名，含字符串形态包名短名；config 目标=登记配置 basename 去扩展名；export 目标=各入口 base），错名文件逐个 `context.report`，data 携带相对仓库根的 POSIX 相对路径。命名扫描按文件名判定，不读内容、不解析；放在既有覆盖核对之前，两者互不影响。
- **覆盖候选定位切换到新形态**：bin/export 的 `i_isCoverTestName` 与 config 的 `i_configTestNames` 改按统一形态匹配 / 枚举；缺用例与缺守护报告的建议名（`{{test}}`）改为 `<前缀>-<后缀>-test.mjs` 占位写法。行为证据分析（i_analyzeTestEntries / i_configTestEvidence / i_invocationEvidence）不动。
- **规则文案与文档同步**：三条规则的 messages、docs.description 更新为新口径；README / GUIDE / FEATURES / AGENTS / CHANGELOG 中英文同步命名约定变化。

**开源选型（REQ-20260909-015）**：本单是本仓库自研 ESLint 规则家族既有命名约定的演进，无成熟开源库提供同一套分区命名校验，继续自研（引入成本高于自研的原因：外部库无此约定，改造适配成本高于在 naming-conventions 内扩展约 30 行纯函数）。

## 影响面与交付清单（开发须逐项落实）

1. **本仓自检同单迁移**：工厂把三条规则接线到本仓自身，统一命名落地后 `scripts/tests/export/`（约 80 份 `.test.mjs` / `-tests.mjs`）与 `scripts/tests/config/`（2 份点分守护）全部变为错名，须整体改名为 `<入口名去扩展名>-<后缀>-test.mjs`，并同步 `package.json` 的 `test` / `test:coverage` glob（现 glob 只匹配 `*.test.mjs` 与 `*-tests.mjs`，匹配不到新形态）。迁移时同步更新本单与本仓历史条目 test-cases.md 里指向改名文件的 code-ref path。
2. **分析产出的红灯用例**（本单 test-cases.md 已登记 41 例）随实现转绿：三个既有规则测试文件里的修订用例 + 三个新命名校验测试文件，规格映射见条目 test-cases.md。
3. **使用方可见变化记入 CHANGELOG**；README 的接入说明与命名示例（`atb-help-test.mjs`、`package-fields-test.mjs`、`client-connect-test.mjs`）按新口径改写。

## 风险与边界

- **测试文件身份口径**：本单只在三条分区规则内圈定 `-test.` 新形态受检；`no-undeclared-entry-in-test` 等其他规则的身份判定（`.test.` / `-tests.`）不动，否则影响面外溢。`-test.mjs` 文件暂不被入口规则逐例检查，属已知边界，README「范围与未覆盖」已写明。
- **兼容性**：`-tests.` 与 `.test.` 旧形态从「合规」变为「错名」，属破坏性口径变化，须在 CHANGELOG 与各文档显著说明；本仓自检迁移与规则切换必须同一提交内完成，避免中间态 lint 全红。
- **fail-loud 与选项不变**：testDir / packageJsonPath 绝对路径抛错、锚点限定、「存在才要求」口径保持；递归候选定位（覆盖证据可放子目录）保持，仅命名校验新增逐文件报告。
