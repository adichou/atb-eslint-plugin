# 测试报告 — REQ-20261217-003 界面按钮点击后必须有结果断言的测试规则

- 时间：2026-12-21T01:06:09.665Z
- 执行者：atb-eslint-plugin-worker-2
- 测试框架：node:test

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261217-003
- 上报时工作区 HEAD：8d797466084c32b01c1a63fdca7dfef4b71f55b3

复验轮：复用上轮实现（规则 atb/no-unasserted-page-click-in-test，八种点击类操作后须有结果断言，helper 按调用点归因，钩子与 evaluate 合成点击不检查；系统停放提交保留现场），未重做未回退。重跑验证：npm run lint 0 错 0 警；本单关联用例 SC-01～SC-13 共 13 例全部通过（0 失败），受接线影响护栏 config.test.mjs 55 例、config-typescript-tests.mjs 28 例、config/package.test.mjs 10 例全部通过。补齐上轮遗漏：README_en.md 规则表英文行按根文档通道提交（仓库使用方文档双语成对惯例），认领时无未终结合并、无未提交根文档遗留。本单未新增用例。引入来源：无（新规则需求，非 Bug）。

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-21T01:11:10.134Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261217-003 · 871277209fdad7a1d8d1cc3ccc6b28d158c55bb4 · `npm run lint` · 通过（退出码 0）
- 2026-12-21T01:11:15.683Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261217-003 · 871277209fdad7a1d8d1cc3ccc6b28d158c55bb4 · `node --test --test-name-pattern ^(?:页面句柄的点击属于检查范围|八种点击类操作逐个受检|范围外点击操作不检查|报错定位在点击处且消息含元素描述|断言全部在点击之前时点击报错|前置性点击被覆盖只报最后一次点击|点击后有结果断言的用例放行|多次点击由其后一次断言一并覆盖|helper 内点击按调用点归属用例|未被调用的 helper 内点击不报|断言质量与点击真假不属本规则|插件注册面与配置工厂接线|README 收录规则说明)$ scripts/tests/export/no-unasserted-page-click-in-test.test.mjs` · 通过（退出码 0）

````text
ok 1 - 页面句柄的点击属于检查范围
ok 2 - 范围外点击操作不检查
ok 3 - 八种点击类操作逐个受检
ok 4 - 报错定位在点击处且消息含元素描述
ok 5 - 断言全部在点击之前时点击报错
ok 6 - 点击后有结果断言的用例放行
ok 7 - 前置性点击被覆盖只报最后一次点击
ok 8 - 多次点击由其后一次断言一并覆盖
ok 9 - helper 内点击按调用点归属用例
ok 10 - 未被调用的 helper 内点击不报
ok 11 - 断言质量与点击真假不属本规则
ok 12 - 插件注册面与配置工厂接线
ok 13 - README 收录规则说明
````


## 合回后复验

依赖清单和锁文件无变更，无需安装。

- 2026-12-21T01:11:16.526Z · /Users/adichou/Documents/src/atb-eslint-plugin · e6e0e02ae23b248e19d9f4988df0f163b7e83a94 · `node --test --test-name-pattern ^(?:页面句柄的点击属于检查范围|八种点击类操作逐个受检|范围外点击操作不检查|报错定位在点击处且消息含元素描述|断言全部在点击之前时点击报错|前置性点击被覆盖只报最后一次点击|点击后有结果断言的用例放行|多次点击由其后一次断言一并覆盖|helper 内点击按调用点归属用例|未被调用的 helper 内点击不报|断言质量与点击真假不属本规则|插件注册面与配置工厂接线|README 收录规则说明)$ scripts/tests/export/no-unasserted-page-click-in-test.test.mjs` · 通过（退出码 0）

````text
ok 1 - 页面句柄的点击属于检查范围
ok 2 - 范围外点击操作不检查
ok 3 - 八种点击类操作逐个受检
ok 4 - 报错定位在点击处且消息含元素描述
ok 5 - 断言全部在点击之前时点击报错
ok 6 - 点击后有结果断言的用例放行
ok 7 - 前置性点击被覆盖只报最后一次点击
ok 8 - 多次点击由其后一次断言一并覆盖
ok 9 - helper 内点击按调用点归属用例
ok 10 - 未被调用的 helper 内点击不报
ok 11 - 断言质量与点击真假不属本规则
ok 12 - 插件注册面与配置工厂接线
ok 13 - README 收录规则说明
````


完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/REQ-20261217-003/1797815470014-e8589cb2`。
