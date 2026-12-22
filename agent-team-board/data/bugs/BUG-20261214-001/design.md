# 设计 — BUG-20261214-001 npm 打包清单只含 README：GUIDE、FEATURES、CHANGELOG、API-export 及英文版不会进包，README 互链发布后失效

> 由 Agent 在 /dev 开发前补充，人可随时批注。

## 引入来源（源单）

本 Bug 由哪个需求 / Bug 引入？登记时可暂空或写「未定位」，修复阶段必须归因（三选一，禁止编造）：

- 引入来源：未定位（排查过程：`files` 白名单在初始提交 `2099df4` 就是现在这份，当时只列了 `README.md`；1.2.0 通过发布文档流程新增了 GUIDE、FEATURES、CHANGELOG、API-export 与各语言版本，但没有任何环节提示同步更新 `files`。缺口是「新增文档」与「打包清单」两处改动没有联动造成的，没有找到某一笔提交明确引入它，所以不归到具体单号。修复阶段如能定位到引入这些文档的看板需求，可以改为对应 REQ 编号。）

## 根因分析

npm 按 `package.json` 的 `files` 白名单打包。白名单是逐项列举的，仓库里后来新增的发布文档没有加进去，npm 不会自动带上。README 的相对链接在仓库里可达，在包里指向的文件不存在。

## 方案

已落账（方向 1 的逐项列举形态）：

- REQ-20261218-002（提交 `bbd13df`「补齐 1.3.0 随包文档清单及测试」）把 API-export、CHANGELOG、DESIGN、FEATURES、GUIDE、README 的双语版本与无扩展名 `LICENSE` 逐项列入 `package.json` 的 `files`，并在 `scripts/tests/config/package-fields-test.mjs` 断言清单精确匹配（`test_release_package_files`）。
- BUG-20261220-001（提交 `ebe8df8`）随后移除 `LICENSE.md` / `LICENSE_en.md` 两个变体条目，并删除仓库根对应文件。
- `*.md` 通配方案不再采用：会把仓库根所有 Markdown 都带上，包括 `AGENTS.md` 和未审核草稿（原风险仍成立）。

本轮分析补齐（2026-12-22，只动测试与条目文档，不改业务源码）：

- EXPECT-01 验收 2（包内互链可达）此前没有守护，新增 `scripts/tests/config/package-fields-test.mjs` 的 `test_release_doc_links_resolve_in_package`：白名单文档必须在仓库根存在，正文 `](./…)` 相对链接目标必须存在且在包内。
- EXPECT-02 按备选口径（检查发现漏列）新增同文件的 `test_release_root_docs_all_listed`：仓库根每个 `.md`（`AGENTS.md` / `AGENTS_en.md` 显式豁免，待人工确认）都必须列入 `files`。
- 方向 2（看板发布流程打包后核对链接）维持原判：不在本仓库范围；仓库内已有上述守护兜底。

**开源选型（REQ-20260909-015）**：本条只改 `package.json` 的 `files` 字段并补守护测试，不引入任何开源库，不涉及选型，不创建 licenses.md。

## 开发实施记录（2026-12-22，dev 轮）

- 续用分析轮产出：两道守护用例（`test_release_doc_links_resolve_in_package`、`test_release_root_docs_all_listed`）随分析轮提交已在工作区分支上；本轮合并 dev 时，守护文件经 REQ-20261214-003 的分区命名统一由 `package.test.mjs` 改名 `package-fields-test.mjs`，两例用例断言零改动迁入。`package.json` 的 `files` 白名单本轮无需再动——EXPECT-01 已由 REQ-20261218-002 与 BUG-20261220-001 在 dev 落账，本轮核验通过。
- 检出能力变异验证（验证后已还原现场）：变异 A 在仓库根新增 `DRAFT-release-note.md` 而不改清单，`test_release_root_docs_all_listed` 红灯并点名文件；变异 B 从 `files` 移除双语 GUIDE 条目，清单精确匹配、互链可达、漏列兜底三例同时红灯（其余 9 例绿）。两项预期行为的守护面与 README 验收说明一致。
- 验证结果（条目工作区实测）：`npm run lint` 0 错误 0 警告（退出码 0）；`npm test` 全量 1507/1507 通过（pretest 先跑 lint，退出码 0）；`npm pack --dry-run` 70 个文件，12 份双语发布文档与 LICENSE 全部在包内。
- 条目文档同步：README / test-cases / 本文的守护文件路径统一更新为 `package-fields-test.mjs`，执行记录按分析轮与开发轮两轮口径留痕。

## 风险与边界

- `AGENTS.md` / `AGENTS_en.md` 是否随包发布待人工确认：当前守护用例用显式豁免名单排除这两份，确认后按 README「待人工确认」节的口径同步白名单与豁免名单。
- 只影响 npm 打包内容，不影响规则和配置工厂的行为。
- 包体积已增大（开发轮 `npm pack --dry-run` 实测压缩后 241.4 kB、解压后 787.0 kB、70 个文件），属预期代价。
