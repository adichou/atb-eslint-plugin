# 测试报告 — BUG-20261222-001 no-missing-exports-tests 在入口无合规覆盖文件时崩溃：covered.readNames 为 undefined

- 时间：2026-12-22T10:38:52.203Z
- 执行者：zcode-worker-up-c
- 测试框架：node:test（真实 ESLint Linter.verify 夹具用例）+ ESLint 引擎（npm run lint --max-warnings 0）

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261222-001
- 上报时工作区 HEAD：1d37bca63670d7f32cb918024ee6091ff153c38a

新增回归用例复现「入口零合规覆盖 + 入口含访问器」崩溃路径：修复前 node --test 该用例真实失败（规则抛 TypeError: Cannot read properties of undefined (reading 'has')，no-missing-exports-tests.mjs:129:53）；修复为 scripts/rules/no-missing-exports-tests.mjs 零覆盖分支 covered 对象补 readNames（与 i_invocationEvidence 返回形状一致，不改证据与命名口径）后转绿。验证：npm run lint 0 错 0 警退出码 0；本单新增用例 1/1 退出码 0，规则家族 6 文件 46/46 退出码 0；全量 npm test 1540/1540（基线 1539+1）退出码 0。用例已登记 test-cases.md（SC-01～SC-03）。引入来源 REQ-20261222-002。

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-22T10:39:46.739Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261222-001 · 1d37bca63670d7f32cb918024ee6091ff153c38a · `npm run lint` · 通过（退出码 0）
- 2026-12-22T10:39:52.204Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261222-001 · 1d37bca63670d7f32cb918024ee6091ff153c38a · `node --test --test-name-pattern ^(?:invalid：入口零合规覆盖且含访问器不崩溃照报)$ scripts/tests/export/no-missing-exports-tests-zerocover-test.mjs` · 通过（退出码 0）

````text
ok 1 - invalid：入口零合规覆盖且含访问器不崩溃照报
````


## 合回后复验

依赖清单和锁文件无变更，无需安装。

- 2026-12-22T10:39:52.754Z · /Users/adichou/Documents/src/atb-eslint-plugin · ad94b477dcc0f7d636bb9189f336a3fa72c83207 · `node --test --test-name-pattern ^(?:invalid：入口零合规覆盖且含访问器不崩溃照报)$ scripts/tests/export/no-missing-exports-tests-zerocover-test.mjs` · 通过（退出码 0）

````text
ok 1 - invalid：入口零合规覆盖且含访问器不崩溃照报
````


完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/BUG-20261222-001/1797935986646-f2cf8577`。
