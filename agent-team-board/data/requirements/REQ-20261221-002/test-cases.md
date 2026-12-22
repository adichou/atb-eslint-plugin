# 测试用例 — REQ-20261221-002 修正 REQ-20261217-003 的归属与文档：点击后断言规则不覆盖没点击的用例

> 本单是纯文档改正单：不改规则实现与规则测试，没有新增可执行行为。分析阶段未落账无红灯声明，按上报核验要求为每项规格登记一个既有用例引用作为「实现与规则测试不变、全绿」的锚点（引用的测试文件本单零改动，均非开发新增用例）；验证按项目原有要求全量执行。

## 用例统计

- 总数：0 个可执行新用例；开发新增用例 0 个；登记既有用例引用 2 个（锚点，见各规格条目）。
- 验证方式：
  1. 文档核对——grep 确认「直接发写请求归 atb/no-fake-page-interactions-in-test 管」的不成立表述在 REQ-20261217-003 的 README 与根目录 README/FEATURES 中英文里不再出现，如实表述已落位；
  2. 锚点用例——两条规则的既有行为/装配用例随全量跑绿，锚定实现与规则测试不变；
  3. 全量回归——`npm run lint` 0 错误 0 警告、`npm test` 全量通过（本轮实测 1505/1505，0 失败 0 跳过）。
- 未覆盖范围：本单不交付「保存按钮页面操作用例」；SC-TR-03 的修正由 agent-team-board REQ-20261221-014 承接。

## 具体用例

### SPEC-01 REQ-20261217-003 文档改正

规格原文：REQ-20261217-003 文档改正：README 规格表与 SPEC-04 中「直接发写请求归 atb/no-fake-page-interactions-in-test 管」改为如实表述——该规则的 `directHttp` 只识别全局 `fetch` 与 `XMLHttpRequest`，且 `banDirectHttp` 默认关闭；「界面用例没有页面请求断言」由本仓库 REQ-20261221-001 的规则拦截。README 验收标准中「修复前红灯」一条改为：本单不交付该用例，SC-TR-03 的修正由 agent-team-board REQ-20261221-014 承接。规则实现、规则测试不变。

锚点用例（既有用例，本单零改动；随全量回归跑绿，锚定点击后断言规则行为不变）：

```code-ref-js
{
  "path": "scripts/tests/export/no-unasserted-page-click-in-test-core-test.mjs",
  "method": "testPageHandleClickChecked"
}
```

豁免专用用例：纯文档改正，无新增可执行行为可断言；上列为既有锚点引用而非本单新用例，验证为文档 grep 核对加全量回归（npm run lint + npm test）。

### SPEC-02 文档同步

规格原文：文档同步：改动记入 CHANGELOG 中英文。

锚点用例（既有用例，本单零改动；锚定 no-fake-page-interactions-in-test 装配面不变，即 CHANGELOG 条目「规则实现与规则测试均不变」的事实依据）：

```code-ref-js
{
  "path": "scripts/tests/export/no-fake-page-interactions-in-test-create-test.mjs",
  "method": "testNoFakePageInteractionsInTestCreateReturnsVisitor"
}
```

豁免专用用例：同上，纯文档同步改动；CHANGELOG 中英文条目由文档核对验证，锚点引用随全量回归跑绿。
