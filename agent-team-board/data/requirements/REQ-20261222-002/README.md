# REQ-20261222-002 exports 守护遗留三缺口：ESM 默认导入采信、只读成员读取算证据、native-reference 守护名豁免

- 状态：submitted（待人工接受）
- 创建：2026-12-22T08:06:40.408Z

## 描述

下游 litenvi-node REQ-20261216-002 对本仓 dev@7aa63d8 仍有 33 条 no-missing-exports-tests 诊断，对应三处规则缺口（人工已定案均改规则）：(1) 证据文件经 ESM 默认导入后以「门面.方法()」调用不被采信，仅认具名导入与 CJS default（26 条）；(2) 只读成员一律不算证据，lite-process 的 argv/env/pid/platform/version/execPath 无调用形态可满足（6 条）；(3) export 分区内 litenvi-node 的原生对照守护文件 native-reference.test.mjs 被统一命名校验判错名，模块豁免侧已认、命名校验侧未放行（1 条）。

## 背景

`atb/no-missing-exports-tests` 要求 `exports` 入口的对外成员有用例实际调用证据。REQ-20261222-001（已合入，`7aa63d8`）把成员按访问级别区分并去掉了原生模块豁免表的硬编码。下游 litenvi-node 把测试文件迁到统一命名后，还剩 33 条诊断，逐项归因如下（证据取自下游 run-20261222-025 的 `lint-full-403.txt`）。

**1. ESM 默认导入的调用不采信（26 条）。** 下游覆盖用例写法是先默认导入门面，再以成员调用：

```js
import liteTimer from 'litenvi-node/lite-timer.mjs';
liteTimer.t_mock({ now: 0 });
```

`scripts/lib/exports-test-analysis.mjs` 第 432 行与第 518 行只把证据归于「具名导入」或「CommonJS 的 default」；ESM 的 `ImportDefaultSpecifier` 虽然被解析成 `default`（第 185 行），但在证据归属处被跳过（`value.imported === 'default' && value.module.cjs` 要求 CJS）。下游探针验证：同一行调用改成具名导入即被采信。分布：lite-browser-clipboard 8、lite-browser 4、lite-browser-events 4、lite-cmd-swift 5、lite-timer 5。

**2. 只读成员不算证据（6 条）。** 下游 `lite-process.mjs` 默认导出对象上的 `argv`、`env`、`pid`、`platform`、`version`、`execPath` 都是 `get` 访问器（第 99–111 行），用例只能读取。规则口径是「只读成员不算证据」，必须实际调用。这 6 条同时受第 1 项影响：用例读取它们时也是经默认导入（`liteProcess.argv`），所以第 1 项修好后可能一并通过；但口径本身仍需定案，故单列。

**3. `native-reference.test.mjs` 被判错名（1 条）。** 这是 litenvi-node 的原生对照守护文件，放在 export 分区。统一命名校验（`scripts/rules/no-missing-exports-tests.mjs` 第 94 行，经 `i_isCoverTestName`）要求前缀对应清单里的入口名，而它对应的是原生对照，不是入口。`scripts/lib/test-module-exceptions.mjs` 已在模块豁免侧按「前缀 `native-reference` 或旧守护名 `native-reference.test.<ext>`」识别它（第 32、48 行），命名校验侧没有同步放行。保持原名或改名都报错，下游无解。

人工定案（2026-12-22）：三项均改规则，下游不迁就。

## 痛点

1. 默认导入是 ESM 的常规写法，规则不认，用例明明调用了却被报缺证据。
2. 只读属性没有调用形态，按「必须调用」永远无法满足。
3. 原生对照守护文件是 litenvi-node 的既有约定，命名校验与模块豁免两处口径不一致，同一文件一边放行一边报错。

## 规格

### SPEC-01 ESM 默认导入的成员调用计为证据

证据文件经 ESM 默认导入入口模块后，以 `默认导入名.成员` 形式调用或读取成员，计为该入口该成员的证据，与具名导入同等对待。

- 适用于默认导出对象上的成员（含方法与访问器）；
- 归属判定仍按被导入模块是否为该入口的目标文件；
- 仅导入、不调用不构成证据（现状不变）。

验收：夹具入口默认导出对象 `{ create, i_helper }`，覆盖用例 `import m from './entry.mjs'; m.create();`，`create` 不报缺证据。

### SPEC-02 只读成员的读取计为证据

成员为访问器（`get`）或只读数据属性时，用例读取该成员即构成证据，不要求调用形态。可调用成员仍要求实际调用。

验收：夹具入口对象含 `get pid() { return 1; }`，覆盖用例读取 `m.pid` 并断言，不报缺证据；同入口的方法 `create` 未被调用时照报。

### SPEC-03 litenvi-node 的 native-reference 守护名豁免命名校验

export 分区内的 `native-reference.test.mjs`（TS 系扩展同理）在包身份为 litenvi-node 时不判错名，沿用现有守护名。豁免条件与原生模块例外同一套包身份校验（清单 `name` 为 `litenvi-node`、`type` 为 `module`、`exports['./lite-*.mjs']` 形状一致），不开放项目例外配置；其他项目或分区外同名文件照报错名。

- 该文件不参与任何入口的覆盖证据核对（现状不变，它不是入口的覆盖文件）；
- 模块豁免侧对该文件的识别（`test-module-exceptions.mjs`）保持不变，两处口径一致。

验收：litenvi-node 身份的夹具项目 export 分区放 `native-reference.test.mjs`，不报错名；非 litenvi-node 身份的夹具项目同名文件照报 `exportsTestNaming`。

### SPEC-04 文档与变更记录同步

README「公开方法覆盖守护」节、FEATURES 规则表、CHANGELOG 未发布节写明：默认导入计为证据、只读成员读取计为证据、native-reference 守护名的豁免条件。

## 未覆盖范围

- 不改统一命名约定（REQ-20261214-003）本身，不恢复 `.test.` 作为通用合规命名。
- 不处理下游 litenvi-node 的其他 lint 存量（用例注释四要素等，归下游 REQ-20261222-001）。
- `no-missing-config-tests` 与 `no-missing-bin-tests` 不在本单范围。

## 验收标准

- [ ] **AC-01（SPEC-01）**：ESM 默认导入后的成员调用被计为证据；仅导入不调用仍不算。
- [ ] **AC-02（SPEC-02）**：访问器与只读数据属性的读取被计为证据；可调用成员未调用照报。
- [ ] **AC-03（SPEC-03）**：litenvi-node 身份下 `native-reference.test.mjs` 不报错名；非该身份照报。
- [ ] **AC-04（SPEC-04）**：README / FEATURES / CHANGELOG 中英文口径与实际行为一致。
- [ ] **AC-05（下游验证）**：下游 litenvi-node 停放工作区（HEAD 2431e9c）升级后，`no-missing-exports-tests` 诊断从 33 条降为 0。
  - 实测结果（2026-12-22）：33 条降为 6 条，三项规格可修部分已全部消除。剩余 6 条的静态证据不可见（页面驱动链与缺失用例），按人工决策归下游：lite-browser-clipboard 的 writeText、readText、t_pendingWrites、t_releaseWrites 与 lite-browser-events 的 t_reset 由下游补直连调用用例，lite-cmd-swift 的 t_commands 由下游补用例（统一归下游 REQ-20261216-002）。本单规则证据口径不放宽，下游补用例后归零并由 REQ-20261216-002 复验。
