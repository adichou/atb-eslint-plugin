# BUG-20261214-001 用例清单

## 用例统计

- **登记红灯用例：0**（无红灯声明，理由见文末「红灯声明」；声明后条目不保留任何引用块）。
- 预期行为与守护映射：
  - EXPECT-01 发布文档随包发布 → 既有守护 `test_release_package_files` + 本轮新增护栏 `test_release_doc_links_resolve_in_package`；
  - EXPECT-02 新增文档不需要再改打包清单 → 本轮新增护栏 `test_release_root_docs_all_listed`。
  - 三者都在 `scripts/tests/config/package-fields-test.mjs`，回调均为具名函数。
- 本轮新增护栏用例 2 条；护栏用例按口径不登记进条目用例，本文只记录位置与断言内容供人工与开发核对。
- 实际执行记录（2026-12-22，两轮，均在条目工作区）：
  - 分析轮 run-20261222-020516-87de（当时守护文件名 `package.test.mjs`）：`npm run lint` 0 错误 0 警告；守护文件单跑 12/12 通过（含既有 10 例）；`npm test` 全量 1498/1498 通过（pretest 先跑 lint）；`npm pack --dry-run` 实测 70 个文件，12 份双语发布文档与 LICENSE 全部在包内。
  - 开发轮（本轮）：REQ-20261214-003 统一测试分区命名后守护文件改名为 `package-fields-test.mjs`，本轮两例护栏随工作区合并 dev 迁入改名后的文件，断言零改动。`npm run lint` 0 错误 0 警告（退出码 0）；守护文件单跑 12/12；`npm test` 全量 1507/1507 通过（pretest 先跑 lint，退出码 0）；`npm pack --dry-run` 实测 70 个文件（压缩后 241.4 kB、解压后 787.0 kB），12 份双语发布文档与 LICENSE 全部在包内。
  - 检出能力变异验证（开发轮，证明护栏真能发现缺陷；验证后现场已还原，未留在仓库）：
    - 变异 A（EXPECT-02 场景）：仓库根新增 `DRAFT-release-note.md` 而不改 `package.json` → `test_release_root_docs_all_listed` 红灯，诊断点名「仓库根存在未列入 npm files 白名单的发布文档：DRAFT-release-note.md」。
    - 变异 B（EXPECT-01 回归场景）：从 `files` 移除 `GUIDE.md` 与 `GUIDE_en.md` → `test_release_package_files`、`test_release_doc_links_resolve_in_package`、`test_release_root_docs_all_listed` 三例同时红灯（其余 9 例保持绿），与 README 两项预期的守护面一致；还原 `package.json` 后单跑转绿。

### 用例影响（既有用例核查）

本单不改动 `package.json`、规则与配置工厂，只新增守护用例和条目文档，逐项核查既有用例后结论如下：

| 用例编号与名称 | 实际文件/方法 | 对应预期行为变化 | 受影响输入、预期或副作用 | 修订动作及原因 | 本轮执行命令 |
| --- | --- | --- | --- | --- | --- |
| 既有 10 例：清单关键字段 / exports 面 / TS 运行时依赖 / 1.3.0 版本 / 中英文 CHANGELOG / 发布核对记录 / 双语设计与许可证 / LICENSE 变体删除 / files 清单精确匹配 / registry 指向 | `scripts/tests/config/package-fields-test.mjs` 各具名回调 | EXPECT-01/02 不改变清单内容本身，只补互链与漏列两道守护 | 无：`files` 白名单内容未动，断言输入不变 | 保留不动。核查依据：新增两例后全量 `npm test` 1498 例全部通过，既有断言零改动 | `npm test` |

## 场景登记

按影响通道推导（打包面 → 安装面 → 展示面），关键场景如下：

- SCEN-01 `npm pack` 包含全部双语发布文档与 LICENSE（对应：EXPECT-01 SC-01）
- SCEN-02 包内文档互链目标逐个可达且随包（对应：EXPECT-01 SC-02）
- SCEN-03 仓库根新增发布文档漏列 `files` 被守护发现（对应：EXPECT-02 SC-03）
- SCEN-04 安装后的包目录内容与 pack 清单一致（处置：UC-01）
- SCEN-05 npm 包页面上 README 相对链接可达（处置：UC-02）

## 具体用例

### EXPECT-01 发布文档随包发布

README 预期原文：前置为仓库根存在 README、GUIDE、CHANGELOG、FEATURES、DESIGN、API-export 及其英文版与无扩展名 LICENSE；操作为 `npm pack --dry-run`；验收 1 清单与包内容一致，验收 2 互链在包内可达。

#### 正常流程

##### SC-01 白名单与包内容一致

- 对应预期行为：EXPECT-01 验收 1。
- 前置与输入：仓库根真实的 `package.json` 与各发布文档文件。
- 操作与观测：读取真实清单，断言 `files` 数组精确匹配约定清单（含双语发布文档与无扩展名 LICENSE，不含 `LICENSE.md` / `LICENSE_en.md` 变体）。
- 实际位置：`scripts/tests/config/package-fields-test.mjs` 的 `test_release_package_files`（既有守护：REQ-20261218-002 SPEC-01 落账、BUG-20261220-001 调整；本轮核查未受影响）。
- 现状：绿。

##### SC-02 包内互链逐个可达

- 对应预期行为：EXPECT-01 验收 2。
- 前置与输入：真实 `files` 白名单合并 npm 固定带入的 `package.json` / `README.md` / `LICENSE`，构成包内文件集合。
- 操作与观测：每份白名单文档必须在仓库根真实存在；每份文档正文里 `](./…)` 相对链接的目标必须真实存在且在包内集合；链接指向不存在或未随包的文件时用例失败，并点名断链文档与目标。
- 实际位置：`scripts/tests/config/package-fields-test.mjs` 的 `test_release_doc_links_resolve_in_package`（本轮新增护栏）。
- 现状：绿（实现已落账，护栏防回归）。

#### 异常流程

EXPECT-01 无独立异常分支：文档缺失即 SC-01 / SC-02 的失败形态（清单条目指向已删除文件、链接断链），由上述护栏捕获并给出点名诊断。

### EXPECT-02 新增文档不需要再改打包清单

README 预期原文：方案采用逐项列举（见 design.md「方案」），按备选口径验收——仓库里有检查能发现「新增文档漏列」；在仓库根新增一份同语言发布文档而不改 `package.json`，运行 `npm test` 应能发现问题。

#### 正常流程

##### SC-03 仓库根发布文档无漏列

- 对应预期行为：EXPECT-02 验收 1。
- 前置与输入：仓库根目录真实存在的 `.md` 文件清单（readdir 读取）与 `files` 白名单。
- 操作与观测：除 `AGENTS.md` / `AGENTS_en.md`（Agent 协作规则，是否随包发布待人工确认，守护用例显式豁免）外，仓库根每个 `.md` 都必须在白名单；出现漏列时数组断言失败并点名缺失文件。
- 实际位置：`scripts/tests/config/package-fields-test.mjs` 的 `test_release_root_docs_all_listed`（本轮新增护栏）。
- 现状：绿（兜底检查本身即用例，写出即生效）。

## 未覆盖范围

- UC-01（SCEN-04 安装面）：不单独安装 npm 包验证目录内容——npm 安装就是解包同一个 tarball，pack 清单一致即安装内容一致（结论：不处理——pack 清单已等价覆盖安装内容，真实安装验证归发布流程人工核对）。
- UC-02（SCEN-05 展示面）：npm registry 页面对 README 相对链接的渲染改写属于 npm 服务端行为，仓库不可控；仓库侧能保证的前提（包内文件齐全）已由 SC-01 / SC-02 覆盖（结论：不处理——渲染策略非本仓库可控面，包内文件齐全是仓库侧全部前提）。

## 红灯声明

本单无登记红灯用例（refine done 按 --no-red-tests 声明）。理由：

1. EXPECT-01 已由 REQ-20261218-002（提交 `bbd13df`）与 BUG-20261220-001（提交 `ebe8df8`）在 dev 落账实现，且有 `test_release_package_files` 守护清单本身；实测 `npm pack --dry-run` 已包含全部双语发布文档，互链目标全在包内，行为无缺口。
2. EXPECT-02 采用 design.md 定下的逐项列举 + 兜底检查方案；兜底检查本身即本轮新增的守护用例（`test_release_root_docs_all_listed`），写入即生效，不存在"等待开发实现"的未实现行为。
3. 因此两项预期行为均无"尚未实现、可断言红灯"的本单新行为；本轮产出为两道护栏（互链可达、漏列兜底）加文档补全，全部在当前实现下为绿。
