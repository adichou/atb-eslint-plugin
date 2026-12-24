# 测试报告 — BUG-20261224-002 no-missing-config-tests 的守护测试命名约定搞错了：应保留 .test.mjs 结尾，而不是 -test.mjs

- 时间：2026-12-24T04:00:23.442Z
- 执行者：atb-eslint-plugin-BUG-20261224-002-r3
- 测试框架：node

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261224-002
- 上报时工作区 HEAD：5e655b0f832ec5314180291be477e329d59e1691

规则 no-missing-config-tests 命名约定改为以 .test.mjs 结尾并完成本仓 99 个存量测试文件改名；lint 0/0，关联用例 SC-1..SC-6 全绿，npm test 1552/1552，改名核验四条通过；交回重析 refine done 后基线已按新文件名重拍，人工已在看板确认放行改名。

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-24T04:00:45.205Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261224-002 · 5e655b0f832ec5314180291be477e329d59e1691 · `npm run lint` · 通过（退出码 0）
- 2026-12-24T04:00:51.290Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261224-002 · 5e655b0f832ec5314180291be477e329d59e1691 · `node --test --test-name-pattern ^(?:带后缀段点分新名计为守护不再判错名|无后缀段点分新名计为守护不再判错名|旧连字符守护名退出候选缺守护照报|分区命名校验只判旧连字符形态错名|export分区命名同步只判旧形态错名|入口规则按新名族认定config守护文件)$ scripts/tests/export/no-missing-config-tests-dotname.test.mjs` · 通过（退出码 0）

````text
ok 1 - 带后缀段点分新名计为守护不再判错名
ok 2 - 无后缀段点分新名计为守护不再判错名
ok 3 - 旧连字符守护名退出候选缺守护照报
ok 4 - 分区命名校验只判旧连字符形态错名
ok 5 - export分区命名同步只判旧形态错名
ok 6 - 入口规则按新名族认定config守护文件
````

- 2026-12-24T04:00:51.484Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261224-002 · 5e655b0f832ec5314180291be477e329d59e1691 · `node --test --test-name-pattern ^(?:带后缀段新名族被认定为守护文件)$ scripts/tests/export/config-partition.test.mjs` · 通过（退出码 0）

````text
ok 1 - 带后缀段新名族被认定为守护文件
````


## 合回后复验

- 2026-12-24T04:00:52.974Z · /Users/adichou/Documents/src/atb-eslint-plugin · 6064f03e0a557fa21ea74130a86ce5a73de1e6d5 · `npm install` · 通过（退出码 0）

- 2026-12-24T04:00:53.586Z · /Users/adichou/Documents/src/atb-eslint-plugin · 6064f03e0a557fa21ea74130a86ce5a73de1e6d5 · `node --test --test-name-pattern ^(?:带后缀段点分新名计为守护不再判错名|无后缀段点分新名计为守护不再判错名|旧连字符守护名退出候选缺守护照报|分区命名校验只判旧连字符形态错名|export分区命名同步只判旧形态错名|入口规则按新名族认定config守护文件)$ scripts/tests/export/no-missing-config-tests-dotname.test.mjs` · 通过（退出码 0）

````text
ok 1 - 带后缀段点分新名计为守护不再判错名
ok 2 - 无后缀段点分新名计为守护不再判错名
ok 3 - 旧连字符守护名退出候选缺守护照报
ok 4 - 分区命名校验只判旧连字符形态错名
ok 5 - export分区命名同步只判旧形态错名
ok 6 - 入口规则按新名族认定config守护文件
````

- 2026-12-24T04:00:53.837Z · /Users/adichou/Documents/src/atb-eslint-plugin · 6064f03e0a557fa21ea74130a86ce5a73de1e6d5 · `node --test --test-name-pattern ^(?:带后缀段新名族被认定为守护文件)$ scripts/tests/export/config-partition.test.mjs` · 通过（退出码 0）

````text
ok 1 - 带后缀段新名族被认定为守护文件
````


完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/BUG-20261224-002/1798084845095-191181de`。
