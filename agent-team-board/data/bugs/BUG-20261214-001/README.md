# BUG-20261214-001 npm 打包清单只含 README：GUIDE、FEATURES、CHANGELOG、API-export 及英文版不会进包，README 互链发布后失效

- 状态：submitted（待人工接受）
- 归属：独立 Bug（引入来源见 design.md）
- 引入来源：未定位（排查过程见 design.md「引入来源」节）
- 创建：2026-12-14T12:48:23.122Z
- 分析复核：2026-12-22（refine-1，RUN run-20261222-020516-87de）

## 问题现象

package.json 的 `files` 白名单只有 `scripts/plugin.mjs`、`scripts/config.mjs`、`scripts/rules`、`scripts/lib` 和 `README.md`。1.2.0 新增的 `GUIDE.md`、`FEATURES.md`、`CHANGELOG.md`、`API-export.md` 以及全部 `*_en.md` 文档都不在清单里，npm 打包不会带上它们。README 首部指向 CHANGELOG、FEATURES、GUIDE 的链接，以及各文档之间的互链和语言切换行，在 npm 包页面和已安装的包里都是失效链接。

实际执行 `npm pack --dry-run`，包内与文档相关的文件只有 `README.md`（62.2 kB）和 npm 自动带入的许可证文件，共 55 个文件里没有任何一份新文档。

### 复核记录（2026-12-22，当前 dev）

本单登记的缺陷在当前 dev 已被修复，后续开发与验收按「预期行为」的守护用例回归：

- `package.json` 的 `files` 白名单已逐项列出全部双语发布文档与无扩展名 `LICENSE`。修复由 REQ-20261218-002 落账（提交 `bbd13df`「补齐 1.3.0 随包文档清单及测试」）；BUG-20261220-001（提交 `ebe8df8`）随后又移除了 `LICENSE.md` / `LICENSE_en.md` 两个变体条目并删除仓库根对应文件。
- 实测 `npm pack --dry-run`：包内含 `API-export(.md/_en.md)`、`CHANGELOG`、`DESIGN`、`FEATURES`、`GUIDE`、`README` 共 12 份文档与 `LICENSE`，总计 70 个文件；12 份文档正文的相对链接目标全部在包内。
- 守护测试 `scripts/tests/config/package-fields-test.mjs` 已断言 `files` 清单精确匹配（`test_release_package_files`）。（文件名沿用 REQ-20261214-003 的分区命名约定：本单用例初写时叫 `package.test.mjs`，该单统一命名后现为 `package-fields-test.mjs`。）

## 复现步骤

以下步骤针对 1.2.0 与修复前的 dev 代码，用于回溯缺陷本身。在当前 dev 上执行第 1—3 步已不再出现该现象；回归验证改走 test-cases.md 登记的守护用例。

1. 在仓库根目录（修复前工作区只含 `README.md` 一份中文发布文档）执行 `npm pack --dry-run`。
2. 查看「Tarball Contents」清单。
3. 记录结果：清单里只有 `README.md` 与许可证文件，没有 `GUIDE.md`、`FEATURES.md`、`CHANGELOG.md`、`API-export.md`，也没有任何 `*_en.md`。
4. 另一条路径：安装已发布的 1.2.0 包后打开包内目录，`node_modules/atb-eslint-plugin/` 下只有 `README.md`，README 里的 `(./CHANGELOG.md)` 等相对链接指向不存在的文件。

## 预期行为

- EXPECT-01 发布文档随包发布：打包清单与包内容含全部双语发布文档与 LICENSE，包内文档互链逐个可达（验收说明见下）。
- EXPECT-02 新增文档不需要再改打包清单：逐项列举方案下，仓库里的检查能发现新增根文档漏列（验收说明见下）。

### EXPECT-01 发布文档随包发布

- 前置：仓库根存在 README、GUIDE、CHANGELOG、FEATURES、DESIGN、API-export 及其英文版（已人工审核）与无扩展名 `LICENSE`。
- 操作：执行 `npm pack --dry-run`（或发布）。
- 验收说明（逐条可观察判定）：
  - **验收 1（清单与包内容一致）**：`files` 白名单列出上述全部双语发布文档与 `LICENSE`，每个条目指向真实存在的文件；npm 打包清单包含它们。守护：`scripts/tests/config/package-fields-test.mjs` 的 `test_release_package_files`（清单精确匹配）与 `test_release_doc_links_resolve_in_package` 预期 2（白名单文档在仓库根真实存在）。
  - **验收 2（互链在包内可达）**：每份随包文档正文里 `](./…)` 形态的相对链接，目标既真实存在、也都在包内；链接指向未随包文件即本单原始缺陷复现，守护用例失败并点名断链文档与目标。守护：`test_release_doc_links_resolve_in_package`。
- 实现落账：本预期已由 REQ-20261218-002（`bbd13df`）与 BUG-20261220-001（`ebe8df8`）在 dev 实现；本轮分析补齐验收 2 此前缺失的守护用例。

### EXPECT-02 新增文档不需要再改打包清单

- 方案口径：design.md「方案」已定为逐项列举（不用 `*.md` 通配），本预期按原文备选口径验收——仓库里有检查能发现「新增文档漏列」。
- 前置：在仓库根新增一份同语言发布文档（例如一份自定义文档），不改 `package.json`。
- 操作：运行 `npm test`（或单跑 `node --test scripts/tests/config/package-fields-test.mjs`）。
- 验收说明：
  - **验收 1（漏列可发现）**：仓库根每个 `.md`（`AGENTS.md` / `AGENTS_en.md` 除外，是否随包发布待人工确认）都必须列入 `files` 白名单；漏列时守护用例失败并点名缺失文件。守护：`test_release_root_docs_all_listed`（本轮新增）。
  - 说明：既有用例 `test_release_package_files` 按固定清单精确比对，能发现「白名单被改动」，发现不了「新增根文档没进白名单」；漏列兜底由本轮新增用例承担。
- 实现落账：逐项列举本身已随 REQ-20261218-002 落账；漏列兜底检查为本轮分析新增。

### 界面设计

不涉及界面改动：本单只调整 npm 打包清单与打包守护测试，不改任何页面、控件或交互，无需 ui-demo.html。

#### 界面展示

不涉及界面改动。

## 待人工确认

- `AGENTS.md` / `AGENTS_en.md`（Agent 协作规则）是否随包发布仍需确认：当前方案与守护用例把这两份排除在必列清单之外（`test_release_root_docs_all_listed` 的显式豁免名单）。确认随包后，需把它们加入 `files` 白名单，并同步收缩该用例的豁免名单；确认不随包则维持现状，无需改动。
- 许可证说明（已按 BUG-20261220-001 收口）：仓库根只保留无扩展名 `LICENSE`；npm 会自动带入 `LICENSE` 与 `package.json`，不为自动带入而列清单——当前 `files` 里显式保留 `LICENSE` 条目属于双保险，可保留。
