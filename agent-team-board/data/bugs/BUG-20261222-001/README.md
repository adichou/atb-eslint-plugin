# BUG-20261222-001 no-missing-exports-tests 在入口无合规覆盖文件时崩溃：covered.readNames 为 undefined

- 状态：submitted（待人工接受）
- 归属：独立 Bug（引入来源见 design.md）
- 创建：2026-12-22T10:14:49.879Z
- 引入来源：REQ-20261222-002（访问器与只读属性的读取计入证据，新增 covered.readNames；零覆盖分支的 covered 对象没有同步补该字段）

## 现象

`atb/no-missing-exports-tests` 规则在某个 exports 入口没有任何统一命名的覆盖文件时直接抛异常，整仓 lint 无法运行：

```
TypeError: Cannot read properties of undefined (reading 'has')
Occurred while linting <项目根>/eslint.config.mjs:12
Rule: "atb/no-missing-exports-tests"
    at Program (.../scripts/rules/no-missing-exports-tests.mjs:129:53)
```

下游 litenvi-node 的 dev 分支实测：`eslint . --max-warnings 0` 退出码 2。它的 export 分区测试文件还是旧命名（`lite-xxx.test.mjs`），按统一命名全部判错名，于是每个入口都是「零合规覆盖」。

影响面：这是使用方从旧命名迁移到统一命名之前必然会经过的状态，任何尚未迁移的使用方在升级到含 REQ-20261222-002 的版本后 lint 都会崩溃，而不是收到命名诊断。

## 复现步骤

1. 准备一个项目：`package.json` 的 `exports` 声明一个入口（如 `./index.mjs`），入口默认导出对象含一个 `get` 访问器（如 `get pid() { return 1; }`）和一个方法。
2. `scripts/tests/export/` 分区内只放一个旧命名的测试文件（如 `index-core-tests.mjs`），不放任何 `<入口名>-<后缀>-test.mjs` 文件。
3. 根配置经 `createConfig()` 接线后，在项目根执行 `npx eslint eslint.config.mjs`。
4. 观察到上述 TypeError，lint 以退出码 2 结束。

对照：把该文件改名为 `index-core-test.mjs` 后，同一命令正常完成，只报命名诊断或缺证据诊断。

## 期望行为

1. 入口没有合规覆盖文件时，规则正常完成，不抛异常：错名文件照报 `exportsTestNaming`，该入口的可调用成员与只读成员照报 `missingExportsMethod`。
2. 零覆盖分支的「无证据」结果与「有覆盖文件但没读到证据」的结果形状一致（`nodes`、`names`、`readNames` 三个集合都存在）。
3. 补一条回归用例覆盖「入口零合规覆盖 + 入口含访问器」这条路径，锁定不再崩溃。

## 未覆盖范围

- 下游 litenvi-node 的测试文件改名迁移属下游 REQ-20261216-002，不在本单。
- 本单不改规则的证据口径与命名校验口径。
