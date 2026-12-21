# BUG-20261221-001 BUG-20261220-001 合回后复验红灯：根文档删除未随收口生效

- 状态：submitted（待人工接受）
- 归属：独立 Bug（引入来源见 design.md）
- 创建：2026-12-20T19:11:37.246Z

## 问题现象

BUG-20261220-001（删除仓库根 LICENSE.md 与 LICENSE_en.md，只保留无扩展名 LICENSE）已合回 dev，但复验时全量测试真实红灯：

- 守护用例「仓库根仅保留无扩展名 MIT 许可」（scripts/tests/config/package.test.mjs › test_license_markdown_variants_removed）断言 LICENSE.md 已删除，实际文件仍在（expected false, actual true），用例失败。
- 原因是源单的删除动作没有进入 dev：源单的 fix 提交 ebe8df8 只改了 package.json（从 files 数组移除两个文件引用），两个根文件本身仍被 git 追踪、仍在仓库根（上一轮开发在条目工作区删了文件但没有提交删除，收口只带走已提交改动）。
- 已核实事实（2026-12-21，本单条目工作区 atb/BUG-20261221-001）：`git ls-files` 仍列出 LICENSE.md 与 LICENSE_en.md；`node --test scripts/tests/config/package.test.mjs` 10 例中恰好 1 例失败，即本用例，其余 9 例通过。

后果：dev 全量测试持续红灯，阻断后续条目的复验与发布检查；两个许可证 markdown 变体与无扩展名 LICENSE 并存，源单「仓库根只保留一份许可证」的目标实际未达成。

## 复现步骤

1. 准备环境：在 dev 分支（或与本单工作区同基线）确认仓库根存在两个许可证 markdown 变体——`ls LICENSE*` 可见 LICENSE、LICENSE.md、LICENSE_en.md；`git ls-files` 确认后两者仍被追踪（源单 ebe8df8 之后即如此）。
2. 从真实入口执行：在仓库根运行 `node --test scripts/tests/config/package.test.mjs`（该用例经 lite-fs 排除目录透传，读的是仓库根真实文件状态）。
3. 记录出现问题的位置及结果：用例「仓库根仅保留无扩展名 MIT 许可」在 package.test.mjs 第 183 行断言失败——`fs.existsSync(LICENSE.md)` 期望 false、实际 true（LICENSE_en.md 的同型断言在其后，同样不成立）；其余 9 例通过。修复前该红灯稳定复现，非偶发。

## 预期行为

### EXPECT-01 两个许可证 markdown 变体从仓库根正式删除（删除随本单提交进 dev）

在本单条目工作区用 `git rm LICENSE.md LICENSE_en.md` 删除两文件，并按根第一层产品文档通道随本单提交（持认领锁、显式 pathspec、主题含单号），合回 dev 后：

- 仓库根只剩无扩展名 LICENSE；`git ls-files` 不再列出 LICENSE.md 与 LICENSE_en.md（删除是已提交状态，不是工作区遗留改动）。
- 判定（验收）：`node --test scripts/tests/config/package.test.mjs` 全部通过——本单登记的红灯用例「仓库根仅保留无扩展名 MIT 许可」预期 2 的两个存在性断言由「实际 true」转为 false，红灯转绿。

### EXPECT-02 删除不影响既有引用面，dev 全量恢复绿

删除只移除两个文件本身，其余一切不变：

- package.json 的 files 数组在源单 ebe8df8 已移除两文件引用，本单不再改动清单；全仓产品源码与发布文档中已无指向两文件的引用（2026-12-21 全仓检索核实，唯一出现处是守护用例自身的「不得存在」断言）。
- 判定（验收）：package.test.mjs 其余用例（清单、版本、日志、发布记录等）保持通过；dev 全量测试在删除合回后整体转绿。

### 界面展示

不涉及界面改动：本单是仓库文件删除操作，无任何界面与交互变化。
