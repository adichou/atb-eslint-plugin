# 设计 — BUG-20261220-001 删除 LICENSE.md 和LICENSE_en.md

> 由 Agent 在 /dev 开发前补充，人可随时批注。

## 引入来源（源单）

本 Bug 由哪个需求 / Bug 引入？登记时可暂空或写「未定位」，修复阶段必须归因（三选一，禁止编造）：

- 引入来源：REQ-20261218-002（经 `atb list` 核验真实存在，当前 merged）
- 排查过程：`git log --all -- LICENSE.md LICENSE_en.md` 显示 LICENSE.md 首次进入仓库是发布文档轮 BLD-20261214-001（提交 aab5623，发布文档批量提交，无对应 REQ/BUG 单号）；LICENSE_en.md 的补入和两个变体写进 package.json files 数组发生在 REQ-20261218-002 的 1.3.0 发布检查（提交 3cbb256「doc: 1.3.0 发布检查第 1 次 REQ-20261218-002」，该提交同时改动 package.json 与守护测试）。取 REQ-20261218-002 为引入来源：错误状态（双语许可证变体进入仓库并被分发清单与守护测试锁死）由该单补全成形。

## 根因分析

1. 口径误扩展：BLD-20261214-001 发布文档轮把「面向使用方的文档每种语言各一份」的口径扩展到了许可证。许可证不是普通文档——ATB 生态约定（agent-team-board 仓库 REQ-20261220-007）明确许可证文件恒为无扩展名的 LICENSE，不建 markdown 变体；npm 官方机制本就自动把无扩展名 LICENSE 打进包里，markdown 变体没有分发价值。
2. 发布检查固化偏差：REQ-20261218-002 发布检查以「补齐双语文档清单」为目标核对全部根文档，未把许可证从双语文档口径中排除，补入 LICENSE_en.md 并把两个变体登记进 files 数组；同轮按「清单恰好包含」口径新增的守护测试（npm files 精确断言、双语许可证 MIT 断言）把当时的错误状态固化成断言。后续全量测试一直全绿，偏差不可见。
3. 影响面（上下文调用链核对）：全仓检索 LICENSE 引用，命中的只有三处——两个变体文件自身（互相链接及指向 LICENSE 原文的链接）、package.json files 数组两项、守护测试 scripts/tests/config/package.test.mjs 三个位置（第 129 行历史记录断言按记录文字匹配、第 157 行起双语许可证 MIT 断言、第 193 行起 files 预期清单）。没有其他源码、配置或文档引用；无同名能力其他使用点需要连带处理。

## 方案

纯文件与清单整理，不引入任何开源库（无 licenses.md）：

1. 删除仓库根 LICENSE.md 与 LICENSE_en.md（Git 移除跟踪）。
2. package.json 的 files 数组移除 "LICENSE.md" 与 "LICENSE_en.md" 两项，其余条目不动。
3. 修订 scripts/tests/config/package.test.mjs：
   - 用例「补齐的双语设计文档和许可证含发布关键字」（test_release_completed_documents）：许可证断言从读取两个变体改为读取无扩展名 LICENSE 并断言含 MIT；DESIGN 双语断言不变。
   - 用例「npm files 清单包含完整的代码和文档路径」（test_release_package_files）：预期清单移除两个变体项，断言说明同步。
   - 新增用例「仓库根仅保留无扩展名 MIT 许可」（test_license_markdown_variants_removed）：断言包清单 license 字段为 MIT、LICENSE 在位且正文含 MIT、两个变体不存在——防回归守护。
   - 用例「发布核对记录包含计划、条目和文档结论」（test_release_review_record）不改：它读取的是 REQ-20261218-002 条目 design.md 里的历史核对记录文字（含 "| LICENSE.md / LICENSE_en.md |" 行），不是许可证文件本身，删除文件不影响其通过。
4. 上述测试修订与新增在分析阶段完成并登记：两条红灯用例（新增用例与修订后的 files 清单用例）见 test-cases.md；开发按 README 规格清单删除文件并修订清单后转绿。

## 风险与边界

- npm 包内许可证不会丢失：npm 对无扩展名 LICENSE 的自动包含是官方恒定行为，不随 files 数组写法变化；实际包内容仍随发布流程人工核对（见 test-cases.md UC-05）。
- 历史留痕不回改：REQ-20261218-002 条目 design.md 的发布核对记录、CHANGELOG 等发布材料是当时事实的记录，不因本单回改；本单约束的是仓库现状与后续版本。
- 已发布的 1.3.0 包内容不回改；本单生效后下一个版本起 npm 包不再携带许可证 markdown 变体。
- 不触碰英文文档体系本身：README/GUIDE 等双语发布文档口径不变，只有许可证回归「单一无扩展名文件」口径。
