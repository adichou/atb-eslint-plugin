# 用例 — BUG-20261221-001 BUG-20261220-001 合回后复验红灯：根文档删除未随收口生效

## 用例统计

- 总用例数：1（登记红灯用例 1，见 SC-01；豁免 1 项见 EXPECT-02；无占位用例、无未覆盖范围项）
- 预期行为对应：EXPECT-01 → SC-01（1 例，当前红灯）；EXPECT-02 → 豁免专用用例（验收由既有用例承担，不重复登记）
- 涉及文件/方法：scripts/tests/config/package.test.mjs › test_license_markdown_variants_removed（用例名「仓库根仅保留无扩展名 MIT 许可」，具名回调）
- 用例影响与变更说明：
  - SC-01 沿用源单 BUG-20261220-001 开发新增的守护用例（提交 1928119 随该单进 dev），本单不修改它的断言与文件，只在本条目登记为红灯用例：当前 dev 仍追踪两个许可证 markdown 变体，用例预期 2 的存在性断言真实失败——这个红灯检出的正是本单要修的行为（删除未随收口生效）。
  - 既有用例核查（影响反查留档）：同文件其余 9 例逐一核对，读取对象为 package.json、package-lock.json、CHANGELOG.md、DESIGN.md 与无扩展名 LICENSE，均不在本单删除范围，不受影响、不修订；本单不改任何源码与清单。全仓检索确认产品源码与发布文档中已无指向 LICENSE.md / LICENSE_en.md 的引用（唯一出现处即该守护用例的「不得存在」断言注释），无其他调用同一行为的使用点需要同步（四道检查步骤四核查，详见 design.md 根因分析）。
- 验证记录（2026-12-21，条目工作区 /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261221-001）：
  - 装配前置：工作区补装依赖（npm ci，node_modules 不入库）——缺失时伴生 peer 清单读不到，lint 会假红，见 design.md 方案第 5 条；另按核验提示在 package.json 声明 `"atb": { "language": "js" }`（本仓源码全为 .mjs，事实上的 JS 项目），既有 .mjs 用例通过引用核验。
  - 关联用例：`node --test scripts/tests/config/package.test.mjs` → 10 例中 1 失败（SC-01 红灯，失败点 package.test.mjs:183，expected false / actual true；其余 9 例通过）。
  - lint：`npm run lint` → 0 错误 0 警告。
  - 开发侧命令：修复（git rm 两文件并随本单提交）合回 dev 后复跑同条命令，预期 10 例全通过。

## 具体用例

### EXPECT-01 两个许可证 markdown 变体从仓库根正式删除（删除随本单提交进 dev）

README 预期行为 EXPECT-01 全文：在本单条目工作区用 `git rm LICENSE.md LICENSE_en.md` 删除两文件，并按根第一层产品文档通道随本单提交，合回 dev 后仓库根只剩无扩展名 LICENSE，`git ls-files` 不再列出两文件；判定条件：`node --test scripts/tests/config/package.test.mjs` 全部通过，其中守护用例预期 2 的两个存在性断言由「实际 true」转为 false，红灯转绿。

#### 正常流程

##### SC-01 守护用例检出两个变体仍在仓库根（修复前红灯）

- 对应预期行为：EXPECT-01。
- 前置数据：仓库根（dev / 本单工作区）仍存在 LICENSE.md 与 LICENSE_en.md 且被 git 追踪（修复前状态，已用 `git ls-files` 与 `ls` 核实）。
- 真实入口操作：`node --test scripts/tests/config/package.test.mjs`；被引用用例经 lite-fs 排除目录透传读取仓库根真实文件状态，断言分两组——预期 1（LICENSE 本体在位且为 MIT）当前通过，预期 2（两个 markdown 变体 existsSync 为 false）当前失败。
- 明确预期（修复合回后）：manifest.license 为 MIT、LICENSE 在位且正文标明 MIT、LICENSE.md 与 LICENSE_en.md 的存在性断言均为 false。
- 独立观测与当前实际（红灯）：失败由测试运行器真实报出，位置 package.test.mjs:183——`fs.existsSync(LICENSE.md)` expected false / actual true；LICENSE_en.md 的同型断言随后同样不成立。修复前该红灯稳定复现，不是环境或装配问题。
- 实际文件/方法：scripts/tests/config/package.test.mjs › test_license_markdown_variants_removed。

```code-ref-js
{
  "path": "scripts/tests/config/package.test.mjs",
  "method": "test_license_markdown_variants_removed"
}
```

### EXPECT-02 删除不影响既有引用面，dev 全量恢复绿

豁免专用用例：本项断言的是「不变」——删除两文件不改变既有断言面。其验收由同文件既有用例承担（如 test_release_package_files「npm files 清单包含完整的代码和文档路径」、test_release_completed_documents 等，已随源单 BUG-20261220-001 / REQ-20261218-002 登记），这些用例当前全部通过且不受本单改动影响（逐例核查见用例统计）；分析阶段只登记本单新行为的红灯用例，故不再重复登记非红灯用例。
