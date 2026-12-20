# 测试用例 — BUG-20261220-001 删除 LICENSE.md 和LICENSE_en.md

本单是用例修订单：修订版守护测试把「变体存在」的旧断言改为「变体不存在」的新行为断言。先统计与影响说明，再按预期行为分组列出用例；怎么跑、当前红绿情况见「运行命令与红绿现状」。

## 用例统计

- 本单登记的红灯用例：**2 条**（SC-01、SC-02），都在 `scripts/tests/config/package.test.mjs`，对应两个预期行为各 1 条。红灯原因是期望的新行为尚未落地：LICENSE.md 与 LICENSE_en.md 仍在仓库根、files 数组仍列这两项。
- 修订既有用例 2 条：test_release_completed_documents（改读无扩展名 LICENSE，修订后即为绿，不登记红灯）、test_release_package_files（预期清单移除两项，修订后红灯登记为 SC-02）。
- 新增用例 1 条：test_license_markdown_variants_removed（仓库根文件状态防回归，登记红灯 SC-01）。
- 核查不受影响 1 条：test_release_review_record（读取历史核对记录文字而非许可证文件，保留不改）。

| 预期行为 | 用例 | 数量 | 文件 |
| --- | --- | --- | --- |
| EXPECT-01 仓库根只保留无扩展名的 MIT 许可证文件 | SC-01 | 1 | `scripts/tests/config/package.test.mjs` |
| EXPECT-02 npm 分发清单不再携带许可证 markdown 变体 | SC-02 | 1 | 同上 |

### 用例影响（既有用例修订与核查）

| 用例编号与名称 | 实际文件/方法 | 对应预期行为变化 | 受影响输入、预期或副作用 | 修订动作及原因 | 本轮执行命令 |
| --- | --- | --- | --- | --- | --- |
| 补齐的双语设计文档和许可证含发布关键字 | `scripts/tests/config/package.test.mjs` · `test_release_completed_documents` | EXPECT-01 | 输入从「两个变体文件」变为「无扩展名 LICENSE」——原断言在删除后会因文件缺失报加载错误 | 修订：许可证段改读 LICENSE 断言含 MIT；DESIGN 双语段不变 | `node --test scripts/tests/config/package.test.mjs` |
| npm files 清单包含完整的代码和文档路径 | 同文件 · `test_release_package_files` | EXPECT-02 | 预期清单原含 LICENSE.md 与 LICENSE_en.md，反向锁死错误状态 | 修订：预期清单移除两项、断言说明同步；修订后红灯登记为 SC-02 | `node --test --test-name-pattern "npm files 清单包含完整的代码和文档路径" scripts/tests/config/package.test.mjs` |
| 仓库根仅保留无扩展名 MIT 许可（新增） | 同文件 · `test_license_markdown_variants_removed` | EXPECT-01 | 新增防回归断言面：包清单 license 字段、LICENSE 正文、两个变体的存在性反向断言 | 新增；登记红灯 SC-01 | `node --test --test-name-pattern "仓库根仅保留无扩展名 MIT 许可" scripts/tests/config/package.test.mjs` |
| 发布核对记录包含计划、条目和文档结论 | 同文件 · `test_release_review_record` | EXPECT-01（核查不受影响） | 无——该用例读取 REQ-20261218-002 条目 design.md 的历史核对记录行，匹配的是记录文字而非许可证文件 | 不修订；核查依据见 design.md 根因分析第 3 点 | `node --test scripts/tests/config/package.test.mjs` |

### 运行命令与红绿现状

- 关联用例：`node --test scripts/tests/config/package.test.mjs`（整文件 9 例：7 绿 + 2 条登记红灯）。
- 全量回归：`npm test`（先 lint 后全部用例；修订后 1372 例中除本单 2 条登记红灯外全部通过）。
- 静态检查：`npm run lint`（0 错误 0 警告）。
- 红绿现状（分析轮实测）：领取基线 1371 例全绿；本单修订后仅 SC-01、SC-02 两条红灯（断言失败 ERR_ASSERTION，属等待开发的预期红灯），其余 1370 例全部通过，lint 0 错 0 警。开发删除两个文件并修订 files 数组后两例转绿。

## 场景登记

对象「许可证文件」从仓库到达使用者的通道（四道检查步骤一），逐通道登记（Bug 条目无 SPEC 编号规格清单，场景经「未覆盖范围」的 UC 项闭合，括注 README 预期编号只作阅读指引）：

- SCEN-01 仓库根检出视图：使用者检出仓库后直接看到许可证文件，README 预期 EXPECT-01。（处置：UC-01）
- SCEN-02 npm 分发清单：files 数组决定随包发布的文件面，README 预期 EXPECT-02。（处置：UC-02）
- SCEN-03 仓库文档与源码交叉引用：已删文件的引用残留会让使用者拿到死链，README 预期 EXPECT-01。（处置：UC-03）
- SCEN-04 历史发布记录：REQ-20261218-002 的发布核对记录与读取它的既有用例，README 预期 EXPECT-01。（处置：UC-04）
- SCEN-05 npm 包内实际产物：发布后包内的许可证文件构成，README 预期 EXPECT-02。（处置：UC-05）

四道检查适用说明：步骤一已按上节列全并逐通道登记；步骤二不适用——本单不新增、不改动任何控件，全部断言落在文件系统与清单读取上；步骤三不适用——用例直接读取仓库真实文件，无合成测试数据；步骤四见 design.md「根因分析」第 3 点的调用链核对结论。

## 未覆盖范围

- UC-01 仓库根检出视图的专用守护，README 预期 EXPECT-01。（结论：由本单红灯用例 SC-01 守护——Bug 条目无 SPEC 编号可闭合，对应关系在此留账；开发删除两个变体后 SC-01 转绿即验收达成。）
- UC-02 npm 分发清单的专用守护，README 预期 EXPECT-02。（结论：由本单红灯用例 SC-02 守护——修订后的 files 数组精确断言已登记红灯，开发移除两项后转绿即验收达成。）
- UC-03 已删文件的引用残留检查，README 预期 EXPECT-01。（结论：不另设——全仓检索确认引用只有两文件互链与 LICENSE.md 内指向 LICENSE 原文的链接，scripts、eslint 配置与其他根文档均无引用；两文件删除后检索对象消失，无残留可断言。）
- UC-04 历史发布记录与读取它的既有用例，README 预期 EXPECT-01。（结论：不处理——REQ-20261218-002 的发布核对记录是发布留痕，不随本单回改；既有用例 test_release_review_record 读的是记录文字而非许可证文件，删除文件不影响其通过，已核查并留档于用例影响表。）
- UC-05 npm 包内实际产物核验，README 预期 EXPECT-02。（结论：不另设——npm 以 files 数组为显式分发清单，SC-02 的精确断言即包内容契约；npm 自动包含无扩展名 LICENSE 属官方恒定行为，不在本单断言范围，实际包内容随发布流程人工核对。）

## 具体用例

### EXPECT-01 仓库根只保留无扩展名的 MIT 许可证文件：前置环境为检出本仓库条目工作区并在删除完成后查看仓库根；操作为列出仓库根文件、读取 LICENSE 正文并核对 package.json 的 license 字段；预期结果是 LICENSE.md 与 LICENSE_en.md 不再存在于仓库根，LICENSE 保留且正文含 MIT 许可证声明，包清单 license 字段保持 MIT，仓库内无对已删文件的引用残留。

#### 正常流程

##### SC-01 仓库根仅保留无扩展名 MIT 许可（分析阶段登记红灯；开发删除文件后转绿）

- 对应预期行为：EXPECT-01。
- 前置数据：条目工作区仓库根的真实文件状态，经 lite-fs 门面 t_mock 排除目录透传真实文件系统。
- 真实入口操作：读取仓库根 package.json 与 LICENSE 正文，探测 LICENSE.md 与 LICENSE_en.md 的存在性。
- 明确预期：package.json 的 license 字段为 MIT；LICENSE 在位且正文含 MIT；LICENSE.md 与 LICENSE_en.md 均不存在。
- 独立观测：存在性检查与正文读取直接落在真实文件系统，不与清单字段互证——清单说删了而文件还在时该用例照红灯。
- 实际文件/方法：`scripts/tests/config/package.test.mjs` · `test_license_markdown_variants_removed`。
- 当前结果：登记时红灯——两个变体仍在仓库根，存在性反向断言失败 ERR_ASSERTION；开发删除后转绿。

```code-ref-js
{
  "path": "scripts/tests/config/package.test.mjs",
  "method": "test_license_markdown_variants_removed"
}
```

### EXPECT-02 npm 分发清单不再携带许可证 markdown 变体：前置环境为仓库根 package.json 当前内容；操作为读取 files 数组并逐项核对；预期结果是 files 数组不含 LICENSE.md 与 LICENSE_en.md，其余条目——四个代码路径、八对双语发布文档与无扩展名 LICENSE——保持不变，数组整体与预期清单逐项一致、无缺项多项或重复。

#### 正常流程

##### SC-02 npm files 清单恰好包含预期路径（修订既有用例并登记红灯；开发移除两项后转绿）

- 对应预期行为：EXPECT-02。
- 前置数据：仓库根真实 package.json（同一 lite-fs 透传口径）。
- 真实入口操作：解析 files 数组，与修订后的预期清单按排序后的 deepEqual 逐项核对。
- 明确预期：清单恰好包含四个代码路径、八对双语发布文档与无扩展名 LICENSE，共 17 项；不含 LICENSE.md 与 LICENSE_en.md；无缺项、多项、重复。
- 独立观测：对真实清单整体做精确比对，任何一项漂移（含两个变体未被移除）都产生断言差异。
- 实际文件/方法：`scripts/tests/config/package.test.mjs` · `test_release_package_files`。
- 当前结果：修订后红灯——现清单仍含两个变体项，deepEqual 差异断言失败 ERR_ASSERTION；开发修订清单后转绿。

```code-ref-js
{
  "path": "scripts/tests/config/package.test.mjs",
  "method": "test_release_package_files"
}
```
