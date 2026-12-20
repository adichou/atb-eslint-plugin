# 测试报告 — BUG-20261220-001 删除 LICENSE.md 和LICENSE_en.md

- 时间：2026-12-20T19:09:44.264Z
- 执行者：atb-eslint-plugin-BUG-20261220-001
- 测试框架：node

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261220-001
- 上报时工作区 HEAD：7482275f47e1afeec662bc4736d22d435fc95e50

删除仓库根 LICENSE.md 与 LICENSE_en.md，package.json files 数组同步移除两项（保留无扩展名 LICENSE 与 MIT license 字段）；引入来源 REQ-20261218-002（经 design.md 归因核验）；npm run lint 0 错 0 警，关联用例 scripts/tests/config/package.test.mjs 10/10 通过（SC-01/SC-02 红灯转绿），全仓无引用残留

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-20T19:10:29.886Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261220-001 · 7482275f47e1afeec662bc4736d22d435fc95e50 · `npm run lint` · 通过（退出码 0）
- 2026-12-20T19:10:35.641Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261220-001 · 7482275f47e1afeec662bc4736d22d435fc95e50 · `node --test --test-name-pattern ^(?:仓库根仅保留无扩展名 MIT 许可|npm files 清单包含完整的代码和文档路径)$ scripts/tests/config/package.test.mjs` · 通过（退出码 0）

````text
ok 1 - 仓库根仅保留无扩展名 MIT 许可
ok 2 - npm files 清单包含完整的代码和文档路径
````


## 合回后复验

- 2026-12-20T19:10:36.042Z · /Users/adichou/Documents/src/atb-eslint-plugin · ebe8df890d2e2e55e85326548f32f87a30238201 · `npm install` · 通过（退出码 0）

- 2026-12-20T19:10:36.659Z · /Users/adichou/Documents/src/atb-eslint-plugin · ebe8df890d2e2e55e85326548f32f87a30238201 · `node --test --test-name-pattern ^(?:仓库根仅保留无扩展名 MIT 许可|npm files 清单包含完整的代码和文档路径)$ scripts/tests/config/package.test.mjs` · 失败（退出码 1）

````text
not ok 1 - 仓库根仅保留无扩展名 MIT 许可
ok 2 - npm files 清单包含完整的代码和文档路径
````


已合回，复验失败：关联用例未通过（1 条）：仓库根仅保留无扩展名 MIT 许可；期望 false，实际 true

完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/BUG-20261220-001/1797793829809-391af461`。
