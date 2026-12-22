# 测试用例 — REQ-20261222-001 原生模块豁免表去硬编码，exports 守护按访问级别区分 i_/t_/只读成员

> v1 开发流程：先在这里列出用例并跑红，再实现代码跑绿。分析阶段无已登记红灯用例（本表由开发轮登记）。

## 用例统计

**总数 15 例，全部为本单新增用例**：红灯 8 例（SC-01、SC-02、SC-05、SC-07、SC-11、SC-12、SC-14、SC-15，实现前断言失败）+ 护栏 7 例（SC-03、SC-04、SC-06、SC-08、SC-09、SC-10、SC-13，锁定行为不随实现回归）。另按规格修订 1 份既有测试文件里的 3 处夹具路径（断言不变，见「既有用例影响」）。

| 规格 | 用例 | 数量 | 所在文件 |
| --- | --- | --- | --- |
| SPEC-01 原生模块例外按「文件角色 + 命名约定」识别 | SC-01～SC-10 | 10 | `scripts/tests/export/no-blacklist-module-imports-exception-test.mjs`（新增） |
| SPEC-02 exports 守护按访问级别区分成员 | SC-11～SC-15 | 5 | `scripts/tests/export/no-missing-exports-tests-members-test.mjs`（新增） |
| SPEC-04 文档与变更记录同步 | 无独立用例（豁免行） | — | — |

- SPEC-03（只读访问器证据口径）已于开发核实后移除，无用例：核实过程与结论见 design.md「SPEC-03 核实结论」——下游报出的 `t_` 缺证据成员全部为可调用形态，不存在 `get` 访问器。
- 两份新测试文件均在 export 分区，入口为清单 `./rules/*.mjs` 自引用导入（前缀 = 规则文件名去扩展名），helper 仅 `scripts/tests/lint-fixture.mjs` 的 `i_createFixture`（lite-fs 内存卷装配，`finally` 中 `t_unmock` 复位）；经真实 ESLint `Linter.verify` 驱动，不执行受检源码。
- 测试文件内的夹具（被检项目源码与清单）是写入内存卷的字符串，黑名单与 exports 守护针对内存卷文件名与清单，不受本仓 lint 的测试文件身份规则影响。

## 既有用例影响（规格变化 → 修订动作）

SPEC-01 把 litenvi 测试文件豁免从「精确文件名」改为「文件角色 + 命名约定」后，lite-os 角色按规格只认统一命名（`<前缀>-<非空后缀>-test.<ext>`），旧点分命名不再豁免。`no-blacklist-module-imports-core-test.mjs` 的 f_CASES 表有 3 行以旧名作夹具，随规格只换夹具文件名为统一命名，断言与预期全部不变：

| 用例（位置） | 修订动作与原因 | 修订后结果 |
| --- | --- | --- |
| 「OS 对照保留独立事实源」 | 夹具 `scripts/tests/export/lite-os.test.mjs` → `lite-os-core-test.mjs`：旧名按新规格不再豁免，统一命名的同前缀文件保留 node:os 授权 | 实现前红（旧实现只认旧名），实现后绿 |
| 「原生对照内置授权」 | 夹具 `native-reference.test.mjs` → `native-reference-core-test.mjs`：统一命名的原生对照保留五模块授权（旧守护名另由本单 SC-06 锁定） | 实现前红，实现后绿 |
| 「OS 对照不获进程权限」 | 夹具 `lite-os.test.mjs` → `lite-os-core-test.mjs`：lite-os 角色只授予 node:os，child_process 照拦 | 双向绿（预期不变） |

- `no-undeclared-entry-in-test-required-test.mjs` 未修订：其 builtinReference 用例的缺省夹具保持旧守护名 `native-reference.test.mjs`——该规则按既有测试文件身份（`.test.`/`-tests.` 形态，REQ-20261214-003 口径：`-test.` 新形态暂不纳入逐例检查）识别测试文件，旧守护名由本单实现中的「原生对照旧形态并行识别」保持授权，既有预期（放行/拦截两类）全部不变，用例继续有效。

## 用例明细

### SPEC-01 原生模块例外不再依赖测试文件的精确文件名（README 规格原文）

litenvi-node 例外表里测试文件那两行，改为按「文件角色 + 命名约定」识别，不再写死文件名：export 分区里前缀等于入口名 `lite-os` 的覆盖测试（即 `lite-os-<后缀>-test.<ext>`，与 `naming-conventions.mjs` 的统一命名同源），允许加载 `node:os`；原生对照测试（前缀 `native-reference`）允许加载现有的原生模块集合；生产文件那几行（`scripts/lite-fs.mjs` 等）保持精确路径不变；包身份校验（`name`、`type`、`exports` 形状）保持不变，防止别的项目借同名文件借用权限。验收：夹具项目的 export 分区里放 `lite-os-core-test.mjs`，加载 `node:os` 不报错；改名为 `lite-os-other-test.mjs` 仍不报错；前缀不是 `lite-os` 的文件加载 `node:os` 照报。

##### SC-01 新命名 lite-os 覆盖测试可加载 node:os

litenvi 身份夹具的 export 分区放统一命名 `lite-os-core-test.mjs`，静态导入 `node:os`，预期 0 条诊断（红灯）。

```code-ref-js
{"path":"scripts/tests/export/no-blacklist-module-imports-exception-test.mjs","method":"testLiteOsCoverTestLoadsOsByRole"}
```

##### SC-02 改后缀仍按前缀豁免

同一前缀换非空后缀（`lite-os-other-test.mjs`）仍加载 `node:os`，预期 0 条诊断（红灯）。

```code-ref-js
{"path":"scripts/tests/export/no-blacklist-module-imports-exception-test.mjs","method":"testLiteOsPrefixAnySuffixAllowed"}
```

##### SC-03 非 lite-os 前缀照报

export 分区其他前缀（`other-core-test.mjs`）加载 `node:os`，预期恰好 1 条 deniedModule（护栏）。

```code-ref-js
{"path":"scripts/tests/export/no-blacklist-module-imports-exception-test.mjs","method":"testNonLiteOsPrefixStillReported"}
```

##### SC-04 lite-os 角色不扩大模块

`lite-os-core-test.mjs` 加载 `node:fs`，预期恰好 1 条 deniedModule（角色只授予登记的 node:os；护栏）。

```code-ref-js
{"path":"scripts/tests/export/no-blacklist-module-imports-exception-test.mjs","method":"testLiteOsRoleDoesNotWidenModules"}
```

##### SC-05 原生对照统一命名获得既有五模块集合

`native-reference-core-test.mjs` 逐一导入 node:child_process / node:fs / node:http / node:net / node:os，预期 5 例均 0 条诊断（红灯）。

```code-ref-js
{"path":"scripts/tests/export/no-blacklist-module-imports-exception-test.mjs","method":"testNativeReferenceRoleKeepsModuleSet"}
```

##### SC-06 原生对照旧守护名保持授权

旧守护名 `native-reference.test.mjs` 导入 `node:child_process`，预期 0 条诊断——旧形态与统一命名并行识别，下游改名前不失去授权（护栏）。

```code-ref-js
{"path":"scripts/tests/export/no-blacklist-module-imports-exception-test.mjs","method":"testNativeReferenceLegacyNameStillAllowed"}
```

##### SC-07 旧点分命名的 lite-os 文件不再豁免

旧命名 `lite-os.test.mjs` 导入 `node:os`，预期恰好 1 条 deniedModule（`.test.` 形态按 REQ-20261214-003 判错名，lite-os 角色按规格只认统一命名；红灯）。

```code-ref-js
{"path":"scripts/tests/export/no-blacklist-module-imports-exception-test.mjs","method":"testLegacyDotNameLosesExemption"}
```

##### SC-08 空后缀段不豁免

`lite-os-test.mjs`（空后缀段）导入 `node:os`，预期恰好 1 条 deniedModule（护栏）。

```code-ref-js
{"path":"scripts/tests/export/no-blacklist-module-imports-exception-test.mjs","method":"testEmptySuffixNotExempted"}
```

##### SC-09 普通项目同名前缀文件不放行

普通项目夹具（包名 fixture）的 `lite-os-core-test.mjs` 导入 `node:os`，预期恰好 1 条 deniedModule（包身份校验不变；护栏）。

```code-ref-js
{"path":"scripts/tests/export/no-blacklist-module-imports-exception-test.mjs","method":"testOrdinaryProjectSamePrefixNotExempted"}
```

##### SC-10 生产文件精确路径豁免不变

litenvi 夹具的 `scripts/lite-os.mjs` 导入 `node:os`，预期 0 条诊断（生产文件行保持精确路径；护栏）。

```code-ref-js
{"path":"scripts/tests/export/no-blacklist-module-imports-exception-test.mjs","method":"testProductionExactPathUnchanged"}
```

### SPEC-02 exports 守护按访问级别区分成员（README 规格原文）

`no-missing-exports-tests` 识别入口成员时调用 `i_accessLevelOf` 按前缀分类：无前缀成员：要求测试调用证据（现状不变）；`i_` 成员：不要求证据，也不报错——按访问级别纪律，测试本来就不能调用生产侧的 `i_`；`t_` 成员：要求证据（已定案，见本节末）；`f_` 成员被导出：不属于本条规则的范围，仍由 `no-wrong-access-level` 等规则处理，本规则不重复报告。验收：夹具入口同时导出 `create`（无覆盖）、`i_helper`（无覆盖）、`t_mock`（有覆盖），只报 `create` 缺证据一条。

##### SC-11 混合级别只报无前缀真实缺口

入口同时导出 create（无覆盖）、i_helper（无覆盖）、t_mock（有覆盖），覆盖文件只调用 t_mock，预期恰好 1 条 missingExportsMethod 且点名 create（红灯）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-members-test.mjs","method":"testMixedLevelsReportOnlyRealGap"}
```

##### SC-12 i_ 成员无覆盖不报

入口只导出 i_helper 且无覆盖文件，预期 0 条诊断（红灯）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-members-test.mjs","method":"testInternalMemberWithoutCoverNotReported"}
```

##### SC-13 t_ 成员缺证据照报

入口只导出 t_mock 且无覆盖文件，预期恰好 1 条 missingExportsMethod 且点名 t_mock（护栏）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-members-test.mjs","method":"testTestOnlyMemberStillRequiresEvidence"}
```

##### SC-14 f_ 导出成员不在本规则范围

入口只导出 f_build 且无覆盖文件，预期 0 条本规则诊断（红灯）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-members-test.mjs","method":"testFilePrivateExportOutOfScope"}
```

##### SC-15 默认导出对象成员同口径

默认导出对象含 known（有覆盖）、i_helper（无覆盖）、t_reset（无覆盖），预期恰好 1 条 missingExportsMethod 且点名 t_reset（红灯）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-members-test.mjs","method":"testDefaultObjectMembersSameRule"}
```

### SPEC-04 文档与变更记录同步（README 规格原文）

README「公开方法覆盖守护」节、FEATURES 规则表、CHANGELOG 未发布节写明：访问级别的区分口径，以及 litenvi-node 例外的识别方式。

> 豁免行：SPEC-04 是文档同步行为，无独立可执行用例，随 AC-04 在收尾时人工逐份核对（README / FEATURES / CHANGELOG 中英文共 6 份）。

## 执行记录（2026-12-22，实现前红灯）

```bash
node --test scripts/tests/export/no-blacklist-module-imports-exception-test.mjs scripts/tests/export/no-missing-exports-tests-members-test.mjs
# tests 15 / pass 7 / fail 8——失败恰为本单登记的 8 例红灯（SC-01/02/05/07/11/12/14/15），
# 7 例护栏全绿；均为断言失败（如 SC-01 实际 ['deniedModule'] 预期 []、SC-11 实际 2 条预期 1 条），
# 无加载错误、无环境故障。
```

## 执行记录（2026-12-22，实现后跑绿）

```bash
node --test scripts/tests/export/no-blacklist-module-imports-exception-test.mjs scripts/tests/export/no-missing-exports-tests-members-test.mjs scripts/tests/export/no-blacklist-module-imports-core-test.mjs scripts/tests/export/no-blacklist-module-imports-create-test.mjs scripts/tests/export/no-undeclared-entry-in-test-required-test.mjs scripts/tests/export/no-missing-exports-tests-core-test.mjs scripts/tests/export/no-missing-exports-tests-naming-test.mjs scripts/tests/export/no-missing-exports-tests-create-test.mjs
# tests 178 / pass 178 / fail 0——登记的 15 例（SC-01～SC-15）与受影响既有文件全部转绿
npm run lint   # 0 错误 0 警告（exit 0）
npm test       # tests 1520 / pass 1520 / fail 0（基线 1505 + 本单新增 15）
```
