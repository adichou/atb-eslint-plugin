# BUG-20261214-001 npm 打包清单只含 README：GUIDE、FEATURES、CHANGELOG、API-export 及英文版不会进包，README 互链发布后失效

- 状态：submitted（待人工接受）
- 归属：独立 Bug（引入来源见 design.md）
- 引入来源：未定位（排查过程见 design.md「引入来源」节）
- 创建：2026-12-14T12:48:23.122Z

## 现象

package.json 的 `files` 白名单只有 `scripts/plugin.mjs`、`scripts/config.mjs`、`scripts/rules`、`scripts/lib` 和 `README.md`。1.2.0 新增的 `GUIDE.md`、`FEATURES.md`、`CHANGELOG.md`、`API-export.md` 以及全部 `*_en.md` 文档都不在清单里，npm 打包不会带上它们。README 首部指向 CHANGELOG、FEATURES、GUIDE 的链接，以及各文档之间的互链和语言切换行，在 npm 包页面和已安装的包里都是失效链接。

实际执行 `npm pack --dry-run`，包内与文档相关的文件只有 `README.md`（62.2 kB）和 npm 自动带入的 `LICENSE.md`，共 55 个文件里没有任何一份新文档。

## 复现步骤

1. 在仓库根目录（当前工作区已包含 GUIDE.md、FEATURES.md、CHANGELOG.md、API-export.md 和五个 `*_en.md`）执行 `npm pack --dry-run`。
2. 查看「Tarball Contents」清单。
3. 记录结果：清单里只有 `README.md` 与 `LICENSE.md`，没有 `GUIDE.md`、`FEATURES.md`、`CHANGELOG.md`、`API-export.md`，也没有任何 `*_en.md`。
4. 另一条路径：安装已发布的包后，打开包内目录，`node_modules/atb-eslint-plugin/` 下只有 `README.md`，README 里的 `(./CHANGELOG.md)` 等相对链接指向不存在的文件。

## 期望行为

### EXPECT-01 发布文档随包发布

- 前置：仓库根存在 README、GUIDE、CHANGELOG、FEATURES、AGENTS、API-export 及其英文版（已人工审核）。
- 操作：执行 `npm pack --dry-run`。
- 验收条件：
  - 清单包含 `GUIDE.md`、`FEATURES.md`、`CHANGELOG.md`、`API-export.md` 及对应的 `*_en.md`。
  - README 首部及各文档之间的相对链接，在包内目录逐个解析到真实存在的文件。

### EXPECT-02 新增文档不需要再改打包清单

- 前置：在仓库根新增一份同语言的发布文档（例如再增加一份自定义文档）。
- 操作：执行 `npm pack --dry-run`。
- 验收条件：新文档出现在清单里，不需要再手动改 `package.json` 的 `files`。（如果方案选择逐项列举而不是通配，这条改为「发布流程里有检查能发现漏列」，具体以设计为准。）

## 待人工确认

- `AGENTS.md` / `AGENTS_en.md` 是给 Agent 看的协作规则，是否也要随包发布，需要确认。npm 会自动带入 `LICENSE.md`，不需要写进清单。
