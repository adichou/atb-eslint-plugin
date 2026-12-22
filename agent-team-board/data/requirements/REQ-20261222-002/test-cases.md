# 测试用例 — REQ-20261222-002 exports 守护遗留三缺口：ESM 默认导入采信、只读成员读取算证据、native-reference 守护名豁免

> TDD 流程：先在这里列出用例并跑红，再实现代码跑绿。分析阶段无已登记红灯用例（本表由开发轮登记）。

## 用例统计

**总数 17 例，全部为本单新增用例**：红灯 9 例（SC-01、SC-02、SC-05、SC-07、SC-09、SC-11、SC-12、SC-15、SC-16，实现前断言失败）+ 护栏 8 例（SC-03、SC-04、SC-06、SC-08、SC-10、SC-13、SC-14、SC-17，锁定行为不随实现回归）。两份用例文件：`scripts/tests/export/no-missing-exports-tests-evidence-test.mjs`（新增，SC-01～SC-10、SC-15～SC-16）、`scripts/tests/export/no-missing-exports-tests-naming-test.mjs`（既有文件追加 SC-11～SC-14，既有用例未改动）。

| 规格 | 用例 | 数量 | 所在文件 |
| --- | --- | --- | --- |
| SPEC-01 ESM 默认导入的成员调用计为证据 | SC-01～SC-04、SC-15～SC-17 | 7 | `scripts/tests/export/no-missing-exports-tests-evidence-test.mjs`（新增） |
| SPEC-02 只读成员的读取计为证据 | SC-05～SC-10 | 6 | `scripts/tests/export/no-missing-exports-tests-evidence-test.mjs`（新增） |
| SPEC-03 litenvi-node 的 native-reference 守护名豁免命名校验 | SC-11～SC-14 | 4 | `scripts/tests/export/no-missing-exports-tests-naming-test.mjs`（追加） |
| SPEC-04 文档与变更记录同步 | 无独立用例（豁免行） | — | — |

- 两份用例文件均在 export 分区，入口为清单 `./rules/*.mjs` 自引用导入（前缀 = 规则文件名去扩展名），helper 仅 `scripts/tests/lint-fixture.mjs` 的 `i_createFixture`（lite-fs 内存卷装配，`finally` 中 `t_unmock` 复位）；经真实 ESLint `Linter.verify` 驱动，不执行受检源码。
- SPEC-02 口径说明（实现核实后明确）：只读数据属性按值形态区分——字面量、成员引用等只读值成员列为证据要求（读取即算）；对象/数组容器成员（如规则 `meta`）内部读取面不可静态穷举，维持既有口径不单列要求（SC-08 锁定）。下游 litenvi-node 的 `lite-process` 六个缺证据成员均为 `get` 访问器（argv/env/pid/platform/version/execPath），由 SC-05 形态覆盖。

## 用例明细

### SPEC-01 ESM 默认导入的成员调用计为证据（README 规格原文）

证据文件经 ESM 默认导入入口模块后，以 `默认导入名.成员` 形式调用或读取成员，计为该入口该成员的证据，与具名导入同等对待。

- 适用于默认导出对象上的成员（含方法与访问器）；
- 归属判定仍按被导入模块是否为该入口的目标文件；
- 仅导入、不调用不构成证据（现状不变）。

验收：夹具入口默认导出对象 `{ create, i_helper }`，覆盖用例 `import m from './entry.mjs'; m.create();`，`create` 不报缺证据。

##### SC-01 简写引用成员经默认导入调用采信

入口顶层导出函数 create 与包内 i_helper 经默认导出对象简写聚合（`export default { create, i_helper }`），覆盖用例默认导入后调用 `m.create()`，预期 0 条诊断（红灯——简写引用的函数声明引用链此前不解析）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-evidence-test.mjs","method":"testDefaultImportShorthandCallCovered"}
```

##### SC-02 const 门面聚合后默认导入调用采信

下游门面形状（具名导出函数经 `const facade = { t_mock, t_unmock }` 聚合后 `export default facade`），覆盖用例默认导入后调用两个成员，预期 0 条诊断（红灯）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-evidence-test.mjs","method":"testDefaultImportViaConstFacadeCovered"}
```

##### SC-03 默认导入仅存在性读取不算

覆盖用例默认导入后只做 `m !== undefined` 存在性断言、不实际调用，预期恰好 1 条 missingExportsMethod 点名 build（仅导入不算的现状不变；护栏）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-evidence-test.mjs","method":"testDefaultImportWithoutCallStillReported"}
```

##### SC-04 非入口模块默认导入不采信

用例默认导入非入口模块 helper.mjs 并调用同名方法 run，入口 entry.mjs 的 run 照报，预期恰好 1 条 missingExportsMethod 点名 run（归属判定按被导入模块；护栏）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-evidence-test.mjs","method":"testNonEntryDefaultImportNotAttributed"}
```

##### SC-15 动态导入命名空间成员调用采信

开发阶段新增（SPEC-01 补充形态）：下游 lite-cmd-swift 用例经 `await import(...)` 动态导入后以「命名空间.成员」调用（与静态 `import * as ns` 同语义），预期 0 条诊断（红灯——此前动态导入返回值不解析）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-evidence-test.mjs","method":"testDynamicImportNamespaceCallCovered"}
```

##### SC-16 装配函数中转的动态导入采信

开发阶段新增（SPEC-01 补充形态）：下游装配习惯 `async function f_load() { return import(spec).catch(() => null); }` 中转后 `await f_load()` 再调用成员，预期 0 条诊断（红灯——本地函数 return 值链此前不追踪）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-evidence-test.mjs","method":"testLoaderMediatedDynamicImportCovered"}
```

### SPEC-02 只读成员的读取计为证据（README 规格原文）

成员为访问器（`get`）或只读数据属性时，用例读取该成员即构成证据，不要求调用形态。可调用成员仍要求实际调用。

验收：夹具入口对象含 `get pid() { return 1; }`，覆盖用例读取 `m.pid` 并断言，不报缺证据；同入口的方法 `create` 未被调用时照报。

##### SC-05 getter 读取算证据、方法未调用照报

入口默认导出对象含 `get pid()` 与方法 create，覆盖用例只读取 `m.pid` 并断言，预期恰好 1 条 missingExportsMethod 点名 create、pid 不报（红灯——此前 pid 读取不算证据照报）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-evidence-test.mjs","method":"testGetterReadCountsAsEvidence"}
```

##### SC-06 字面量数据属性读取采信

入口默认导出对象含只读常量 `version: "1.0"`，覆盖用例读取并断言，预期 0 条诊断（护栏——实现后该成员列为证据要求，读取即算）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-evidence-test.mjs","method":"testScalarPropertyReadCounts"}
```

##### SC-07 字面量数据属性未读取照报

入口含只读常量 version 与方法 used，覆盖用例只调用 used，预期恰好 1 条 missingExportsMethod 点名 version（红灯——此前数据属性不列为要求，从不报）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-evidence-test.mjs","method":"testScalarPropertyWithoutReadReported"}
```

##### SC-08 容器成员不单列要求

入口含对象容器成员 meta 与方法 create，覆盖用例调用 create、不读 meta，预期 0 条诊断（容器内部读取面不可静态穷举，维持不单列；护栏）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-evidence-test.mjs","method":"testContainerPropertyNotRequired"}
```

##### SC-09 简写方法与 getter 组合采信

const 门面简写引用方法 create 并含 `get pid()` 访问器，覆盖用例调用 create 并读取 pid，预期 0 条诊断（红灯——SPEC-01 与 SPEC-02 组合形态）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-evidence-test.mjs","method":"testShorthandMethodAndGetterCombined"}
```

##### SC-10 可调用成员只读不调用照报

覆盖用例对方法 create 只做 typeof 成员读取、不实际调用，预期恰好 1 条 missingExportsMethod 点名 create（可调用成员仍要求实际调用；护栏）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-evidence-test.mjs","method":"testCallableMemberReadNotEvidence"}
```

### SPEC-03 litenvi-node 的 native-reference 守护名豁免命名校验（README 规格原文）

export 分区内的 `native-reference.test.mjs`（TS 系扩展同理）在包身份为 litenvi-node 时不判错名，沿用现有守护名。豁免条件与原生模块例外同一套包身份校验（清单 `name` 为 `litenvi-node`、`type` 为 `module`、`exports['./lite-*.mjs']` 形状一致），不开放项目例外配置；其他项目或分区外同名文件照报错名。

- 该文件不参与任何入口的覆盖证据核对（现状不变，它不是入口的覆盖文件）；
- 模块豁免侧对该文件的识别（`test-module-exceptions.mjs`）保持不变，两处口径一致。

验收：litenvi-node 身份的夹具项目 export 分区放 `native-reference.test.mjs`，不报错名；非 litenvi-node 身份的夹具项目同名文件照报 `exportsTestNaming`。

##### SC-11 litenvi 身份旧守护名不判错名

litenvi-node 身份夹具（清单 name/type/exports 形状与下游一致）export 分区放 `native-reference.test.mjs`，预期 0 条 exportsTestNaming（红灯——此前判错名）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-naming-test.mjs","method":"testLitenviNativeReferenceLegacyNameAllowed"}
```

##### SC-12 litenvi 身份统一命名对照不判错名

同一身份下原生对照按统一命名改名（`native-reference-core-test.mjs`），预期 0 条 exportsTestNaming（红灯——前缀非入口名此前判错名；豁免识别与角色授权同一口径）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-naming-test.mjs","method":"testLitenviNativeReferenceUnifiedNameAllowed"}
```

##### SC-13 非 litenvi 身份旧守护名照报

普通项目夹具的同名 `native-reference.test.mjs`，预期恰好 1 条 exportsTestNaming（豁免不开放给其他项目；护栏）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-naming-test.mjs","method":"testNonLitenviNativeReferenceStillReported"}
```

##### SC-14 litenvi 身份非守护名照报

litenvi-node 身份下 export 分区放 `other.test.mjs`，预期恰好 1 条 exportsTestNaming（豁免只认 native-reference 守护名；护栏）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-naming-test.mjs","method":"testLitenviOtherDotNameStillReported"}
```

##### SC-17 同一实现多公开名共享证据

开发阶段新增（护栏）：实现 SPEC-01 作用域修正后，`export default createConfig` 形式的 default 需求首次可静态识别（此前因绑定缺陷不被列为要求），按 README「同一实现的多个公开名共享证据」口径，具名调用应同时满足 default 与具名导出——预期 0 条诊断（写出时即绿）。

```code-ref-js
{"path":"scripts/tests/export/no-missing-exports-tests-evidence-test.mjs","method":"testSharedImplementationEvidence"}
```

### SPEC-04 文档与变更记录同步（README 规格原文）

README「公开方法覆盖守护」节、FEATURES 规则表、CHANGELOG 未发布节写明：默认导入计为证据、只读成员读取计为证据、native-reference 守护名的豁免条件。

> 豁免行：SPEC-04 是文档同步行为，无独立可执行用例，随 AC-04 在收尾时人工逐份核对（README / FEATURES / CHANGELOG 中英文共 6 份）。

## 执行记录（2026-12-22，实现前红灯）

```bash
# 第一批（SC-01～SC-14）：
node --test scripts/tests/export/no-missing-exports-tests-evidence-test.mjs scripts/tests/export/no-missing-exports-tests-naming-test.mjs
# tests 16 / pass 9 / fail 7——失败恰为本批登记的 7 例红灯（SC-01/02/05/07/09/11/12），护栏全绿；
# 均为断言失败（如 SC-01 实际 1 条 missingExportsMethod 点名 create 预期 0 条、
# SC-11 实际 1 条 exportsTestNaming 预期 0 条），无加载错误、无环境故障。
# 第二批（SC-15～SC-16，实现动态导入采信前单独跑）：
node --test scripts/tests/export/no-missing-exports-tests-evidence-test.mjs
# tests 12 / pass 10 / fail 2——新增两例红灯（动态导入命名空间与装配中转形态各 1）。
# 合计红灯 9 例（SC-01/02/05/07/09/11/12/15/16），实现后全部转绿。
```
