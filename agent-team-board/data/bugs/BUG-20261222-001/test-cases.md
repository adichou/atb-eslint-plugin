# 用例 — BUG-20261222-001 no-missing-exports-tests 在入口无合规覆盖文件时崩溃：covered.readNames 为 undefined

> 本条目未经分析阶段、由人工直接移入计划，本文件为开发阶段按 v2 模式新建：先登记回归用例并跑红（真实复现 README 记录的 TypeError），再修复转绿；不删改任何既有用例。

## 用例统计

- 总用例数：1（开发新增回归用例 1 条，SC-01／SC-02／SC-03 共用同一条用例、观察口径不同；无修订既有用例、无豁免、无占位用例）
- 预期行为对应：预期行为 1 → SC-01；预期行为 2 → SC-02；预期行为 3 → SC-03
- 涉及文件/方法：scripts/tests/export/no-missing-exports-tests-zerocover-test.mjs › testZeroCoverEntryWithAccessorReportsWithoutCrash（用例名「invalid：入口零合规覆盖且含访问器不崩溃照报」，具名回调，注释四要素齐全、单号 BUG-20261222-001）
- 开发新增用例的红灯记录：修复前该用例真实失败——规则抛 `TypeError: Cannot read properties of undefined (reading 'has')`（scripts/rules/no-missing-exports-tests.mjs:129:53，经 ESLint 规则错误处理器上抛，node --test 报 1 例失败）；随后修复零覆盖分支（covered 对象补 readNames，与 i_invocationEvidence 返回形状一致）转绿（1/1 通过，退出码 0）。红灯发生在修复之前、由测试运行器真实报出，属 v2 开发新增用例的登记红灯留档。
- 用例影响与变更说明（既有用例核查留档）：本单只新增一条用例文件，并对规则零覆盖分支补一行 readNames，不改任何既有用例。同规则既有 5 个覆盖测试文件（no-missing-exports-tests-core／create／evidence／members／naming-test.mjs）走的都是「有覆盖文件」分支，covered 来自 i_invocationEvidence（本就含 readNames），不受本单改动影响；全量 `npm test` 如实复跑确认无回归（见验证记录）。

## 具体用例

### 预期行为 1 入口没有合规覆盖文件时，规则正常完成，不抛异常：错名文件照报 exportsTestNaming，该入口的可调用成员与只读成员照报 missingExportsMethod

README 预期行为 1 全文：入口没有合规覆盖文件时，规则正常完成，不抛异常：错名文件照报 `exportsTestNaming`，该入口的可调用成员与只读成员照报 `missingExportsMethod`。

##### SC-01 入口零合规覆盖且含访问器时规则不崩溃、命名与缺证据诊断照常报出（开发新增回归用例；修复前红灯）

- 对应预期行为：预期行为 1（同时承载预期行为 3 的回归锁定）。
- 前置数据：夹具项目清单 exports 声明一个入口（`.` → `./lib/entry.mjs`），lib/entry.mjs 默认导出对象含 `get pid` 访问器与 `create` 方法；scripts/tests/export/ 分区只放一个旧命名文件 `entry-core-tests.mjs`（内容实际调用了 create 并读取 pid，但旧命名不计入覆盖，构成「零合规覆盖」）。
- 真实入口操作：经真实 ESLint `Linter.verify` 在包根 eslint.config.mjs 上执行 `atb/no-missing-exports-tests` 规则（夹具全部落 lite-fs 内存卷，用例内复位）。
- 明确预期：无 fatal 消息（不抛 TypeError）；`entry-core-tests.mjs` 照报 `exportsTestNaming`；可调用成员 create 与只读成员 pid 各照报一条 `missingExportsMethod`。
- 独立观测与红灯记录：修复前该用例失败，失败原因为规则抛 `TypeError: Cannot read properties of undefined (reading 'has')`（no-missing-exports-tests.mjs:129:53）；修复后用例通过（1/1，退出码 0）。
- 实际文件/方法：scripts/tests/export/no-missing-exports-tests-zerocover-test.mjs › testZeroCoverEntryWithAccessorReportsWithoutCrash。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests-zerocover-test.mjs",
  "method": "testZeroCoverEntryWithAccessorReportsWithoutCrash"
}
```

### 预期行为 2 零覆盖分支的「无证据」结果与「有覆盖文件但没读到证据」的结果形状一致（`nodes`、`names`、`readNames` 三个集合都存在）

README 预期行为 2 全文：零覆盖分支的「无证据」结果与「有覆盖文件但没读到证据」的结果形状一致（`nodes`、`names`、`readNames` 三个集合都存在）。

##### SC-02 零覆盖分支按统一证据形状处理（与 SC-01 同用例，观察口径为形状一致性）

- 对应预期行为：预期行为 2。
- 前置数据与真实入口操作：与 SC-01 同一条夹具与同一次 `Linter.verify` 执行——修复前该分支崩溃正是形状缺口（covered 缺 readNames）的直接可观察后果；黑盒只能经「不崩溃 + 访问器成员正常报出缺证据诊断」间接锁定集合齐全，不另设第二用例。
- 明确预期：零覆盖分支遇到 `requirement.readable` 为真的成员（get pid）时按与 i_invocationEvidence 一致的返回形状（nodes／names／readNames／exhausted 四项齐全）处理，表现为不抛 TypeError 且 pid 正常报出 `missingExportsMethod`。
- 独立观测：与 SC-01 同一执行——修复前崩溃、修复后通过；集合存在性本身属规则内部实现形状，黑盒不直接断言集合成员。
- 实际文件/方法：同 SC-01。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests-zerocover-test.mjs",
  "method": "testZeroCoverEntryWithAccessorReportsWithoutCrash"
}
```

### 预期行为 3 补一条回归用例覆盖「入口零合规覆盖 + 入口含访问器」这条路径，锁定不再崩溃

README 预期行为 3 全文：补一条回归用例覆盖「入口零合规覆盖 + 入口含访问器」这条路径，锁定不再崩溃。

##### SC-03 回归用例锁定「入口零合规覆盖 + 入口含访问器」路径不再崩溃（即 SC-01 登记的用例本身）

- 对应预期行为：预期行为 3。
- 说明：本条登记的就是该回归用例——「入口零合规覆盖 + 入口含访问器」路径由 scripts/tests/export/no-missing-exports-tests-zerocover-test.mjs 专文专例锁定，先红后绿（红灯记录见 SC-01），命名沿 export 分区统一约定（入口 no-missing-exports-tests 去扩展名 + 后缀 zero-cover + -test.mjs），放在该规则既有覆盖测试文件旁。
- 实际文件/方法：同 SC-01。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests-zerocover-test.mjs",
  "method": "testZeroCoverEntryWithAccessorReportsWithoutCrash"
}
```

## 验证记录（2026-12-22，条目工作区 /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261222-001）

- 装配前置：工作区无 node_modules，按规范 `npm ci` 装依赖（node_modules 不入库）。
- 红灯（修复前）：`node --test scripts/tests/export/no-missing-exports-tests-zerocover-test.mjs` → 1 例失败（`# fail 1`），失败原因为规则抛 `TypeError: Cannot read properties of undefined (reading 'has')`，栈指向 scripts/rules/no-missing-exports-tests.mjs:129:53——与 README 复现步骤的崩溃形态一致。
- 修复：scripts/rules/no-missing-exports-tests.mjs 零覆盖分支的 covered 对象补 `readNames: new Set()`，与 i_invocationEvidence 返回形状一致；不改证据口径与命名校验口径。
- 绿灯（修复后）：同条命令 → 1/1 通过（`# pass 1`），退出码 0。
- 命名修正留档：新用例文件首名 `…-zero-cover-test.mjs` 被本仓 lint 判错名（统一命名按主干最后一个连字符切分，后缀段不能含连字符），改为 `…-zerocover-test.mjs` 后通过——用例内容与断言不变，只改文件名。
- 关联用例：`node --test scripts/tests/export/no-missing-exports-tests-zerocover-test.mjs` → 1/1 通过，退出码 0；规则家族 6 个测试文件（core／create／evidence／members／naming／zerocover）同跑 → 46/46 通过，退出码 0。
- lint：`npm run lint` → 0 错误 0 警告，退出码 0。
- 全量：`npm test`（pretest 先 lint，再全部测试）如实跑一次 → 1540 例全通过（基线 1539 + 本单新增 1），0 失败 0 跳过，退出码 0（明细见 test-report.md）。
