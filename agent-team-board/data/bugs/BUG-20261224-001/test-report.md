# 测试报告 — BUG-20261224-001 no-missing-config-tests 的递归命名校验漏掉 skillsDir：按技能目录名命名的守护测试被必判错名

- 时间：2026-12-23T18:47:02.631Z
- 执行者：atb-eslint-plugin-BUG-20261224-001
- 测试框架：node:test (litenvi v2)

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261224-001
- 上报时工作区 HEAD：9d01baa525a938e546ee75e2f66ba941e7f7bc81

no-missing-config-tests 补齐 skillsDir：schema 接受可选字符串并传入 i_configEntries，技能目录名计入命名校验已登记配置名；guard:false 技能条目不设守护要求；工厂与 hooksDir 同形透传（缺省携带空串）。未启用项目行为逐项不变。偏差一处：lib skillsDir 非法值报错文本补「技能目录」前缀以同时满足护栏用例断言与不改校验逻辑（只调措辞，无测试断言旧文本）。lint 退出码 0；SC-01~04 及护栏、受影响既有用例共 171 例全绿。

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-23T18:50:57.063Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261224-001 · 9d01baa525a938e546ee75e2f66ba941e7f7bc81 · `npm run lint` · 通过（退出码 0）
- 2026-12-23T18:51:03.704Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261224-001 · 9d01baa525a938e546ee75e2f66ba941e7f7bc81 · `node --test --test-name-pattern ^(?:valid：启用 skillsDir 后技能守护文件不再判错名|valid：技能条目不强制守护测试)$ scripts/tests/export/no-missing-config-tests-skills-test.mjs` · 通过（退出码 0）

````text
ok 1 - valid：启用 skillsDir 后技能守护文件不再判错名
ok 2 - valid：技能条目不强制守护测试
````

- 2026-12-23T18:51:03.933Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261224-001 · 9d01baa525a938e546ee75e2f66ba941e7f7bc81 · `node --test --test-name-pattern ^(?:skillsDir 经工厂传给入口检查与配置守护)$ scripts/tests/export/config-hooks-test.mjs` · 通过（退出码 0）

````text
ok 1 - skillsDir 经工厂传给入口检查与配置守护
````

- 2026-12-23T18:51:04.628Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261224-001 · 9d01baa525a938e546ee75e2f66ba941e7f7bc81 · `node --test --test-name-pattern ^(?:valid：最佳模板默认包含清单检查)$ scripts/tests/export/config-core-test.mjs` · 通过（退出码 0）

````text
ok 1 - valid：最佳模板默认包含清单检查
````


## 合回后复验

依赖清单和锁文件无变更，无需安装。

- 2026-12-23T18:51:05.729Z · /Users/adichou/Documents/src/atb-eslint-plugin · ba5c6664ddef8c14dfbfff7566328f5b3ff0cd63 · `node --test --test-name-pattern ^(?:valid：启用 skillsDir 后技能守护文件不再判错名|valid：技能条目不强制守护测试)$ scripts/tests/export/no-missing-config-tests-skills-test.mjs` · 通过（退出码 0）

````text
ok 1 - valid：启用 skillsDir 后技能守护文件不再判错名
ok 2 - valid：技能条目不强制守护测试
````

- 2026-12-23T18:51:05.935Z · /Users/adichou/Documents/src/atb-eslint-plugin · ba5c6664ddef8c14dfbfff7566328f5b3ff0cd63 · `node --test --test-name-pattern ^(?:skillsDir 经工厂传给入口检查与配置守护)$ scripts/tests/export/config-hooks-test.mjs` · 通过（退出码 0）

````text
ok 1 - skillsDir 经工厂传给入口检查与配置守护
````

- 2026-12-23T18:51:06.441Z · /Users/adichou/Documents/src/atb-eslint-plugin · ba5c6664ddef8c14dfbfff7566328f5b3ff0cd63 · `node --test --test-name-pattern ^(?:valid：最佳模板默认包含清单检查)$ scripts/tests/export/config-core-test.mjs` · 通过（退出码 0）

````text
ok 1 - valid：最佳模板默认包含清单检查
````


完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/BUG-20261224-001/1798051856972-f6214039`。
