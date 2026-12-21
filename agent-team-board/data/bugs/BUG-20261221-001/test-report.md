# 测试报告 — BUG-20261221-001 BUG-20261220-001 合回后复验红灯：根文档删除未随收口生效

- 时间：2026-12-21T00:40:58.687Z
- 执行者：atb-eslint-plugin-worker-2
- 测试框架：node:test

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261221-001
- 上报时工作区 HEAD：c2b2054fa58109a7ed4c6633d1f4fd0c57c03df7

已修复：在条目工作区 git rm LICENSE.md 与 LICENSE_en.md 并按根第一层产品文档通道随本单提交（0aae543），仓库根仅保留无扩展名 LICENSE。引入来源：BUG-20261220-001（该单删除未随收口生效，fix 提交 ebe8df8 只清了 package.json files 引用）。验证：lint 0 错 0 警；关联用例 node --test scripts/tests/config/package.test.mjs 修复前 10 例 1 红（test_license_markdown_variants_removed，package.test.mjs:183 expected false/actual true），修复后 10 例全绿；未新增用例、未改任何断言与 lint 规则。

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-21T00:43:11.973Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261221-001 · 0a55d1d6e3022c4973e43d758ccf91b8acb0423a · `npm run lint` · 通过（退出码 0）
- 2026-12-21T00:43:16.490Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261221-001 · 0a55d1d6e3022c4973e43d758ccf91b8acb0423a · `node --test --test-name-pattern ^(?:仓库根仅保留无扩展名 MIT 许可)$ scripts/tests/config/package.test.mjs` · 通过（退出码 0）

````text
ok 1 - 仓库根仅保留无扩展名 MIT 许可
````


## 合回后复验

- 2026-12-21T00:43:16.795Z · /Users/adichou/Documents/src/atb-eslint-plugin · 9195fff1bc63b7e61c781359df0d8a6936c90095 · `npm install` · 通过（退出码 0）

- 2026-12-21T00:43:17.425Z · /Users/adichou/Documents/src/atb-eslint-plugin · 9195fff1bc63b7e61c781359df0d8a6936c90095 · `node --test --test-name-pattern ^(?:仓库根仅保留无扩展名 MIT 许可)$ scripts/tests/config/package.test.mjs` · 通过（退出码 0）

````text
ok 1 - 仓库根仅保留无扩展名 MIT 许可
````


完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/BUG-20261221-001/1797813791915-75e06b45`。
