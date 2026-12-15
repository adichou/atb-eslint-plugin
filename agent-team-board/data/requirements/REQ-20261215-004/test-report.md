# 测试报告 — REQ-20261215-004 仓库扫描规则与测试命名约定支持 TypeScript

- 时间：2026-12-15T14:14:05.481Z
- 执行者：zcode-dev-req004r2
- 测试框架：node

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261215-004
- 上报时工作区 HEAD：ea95be191cbc94c1dbc9ea198a0abec6d135b332

复开发复核收口：4 处修订用例与工作区实现逐点核对一致（SC-03/04 夹具补 -tests 尾、SC-07 预期改 undeclaredEntry、config.test.mjs:134 按SPEC-04改双形态断言）；lint 0错0警，ts-scan-tests 13/13、config.test 51/51、全量 npm test 1305/1305 全绿。实现：新建 scripts/lib/naming-conventions.mjs 命名约定单一来源，三分析库 TS 解析路由与模块候选，七条规则 TS 夹具可检出，根配置锚双形态，README 布局契约同步。

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-15T14:28:27.788Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261215-004 · ea95be191cbc94c1dbc9ea198a0abec6d135b332 · `npm run lint` · 通过（退出码 0）
- 2026-12-15T14:28:31.110Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261215-004 · ea95be191cbc94c1dbc9ea198a0abec6d135b332 · `node --test --test-name-pattern ^(?:invalid：无扩展名说明符解析到_ts_目标后依赖环被检出|valid：js_说明符按_NodeNext_口径补齐_ts_消费|valid：TS 入口的覆盖锚去掉扩展名后命中约定命名|valid：export 覆盖文件接受 TS 变体命名|valid：bin 分区用例接受 TS 变体命名|valid：配置守护测试接受 TS 变体命名|invalid：TS_变体命名测试文件被入口纪律识别|invalid：eslint\.config_ts_锚点激活并报告缺失守护|invalid：eslint_config_ts_锚点激活_bin_守护|valid：eslint_config_ts_识别为开发代码放行_dev_依赖|invalid：工厂根配置规则块接线_eslint_config_ts|valid：死导出消费方为_ts_文件时计入消费图|valid：运行时依赖被_ts_文件使用时不报未使用)$ scripts/tests/export/ts-scan-tests.mjs` · 通过（退出码 0）

````text
ok 1 - valid：TS 入口的覆盖锚去掉扩展名后命中约定命名
ok 2 - valid：export 覆盖文件接受 TS 变体命名
ok 3 - valid：bin 分区用例接受 TS 变体命名
ok 4 - invalid：eslint.config_ts_锚点激活并报告缺失守护
ok 5 - valid：配置守护测试接受 TS 变体命名
ok 6 - valid：死导出消费方为_ts_文件时计入消费图
ok 7 - valid：js_说明符按_NodeNext_口径补齐_ts_消费
ok 8 - valid：运行时依赖被_ts_文件使用时不报未使用
ok 9 - valid：eslint_config_ts_识别为开发代码放行_dev_依赖
ok 10 - invalid：无扩展名说明符解析到_ts_目标后依赖环被检出
ok 11 - invalid：TS_变体命名测试文件被入口纪律识别
ok 12 - invalid：eslint_config_ts_锚点激活_bin_守护
ok 13 - invalid：工厂根配置规则块接线_eslint_config_ts
````


## 合回后复验

依赖清单和锁文件无变更，无需安装。

- 2026-12-15T14:28:31.597Z · /Users/adichou/Documents/src/atb-eslint-plugin · b40e51484c85ffd220ab462e6654d39e0afe65ff · `node --test --test-name-pattern ^(?:invalid：无扩展名说明符解析到_ts_目标后依赖环被检出|valid：js_说明符按_NodeNext_口径补齐_ts_消费|valid：TS 入口的覆盖锚去掉扩展名后命中约定命名|valid：export 覆盖文件接受 TS 变体命名|valid：bin 分区用例接受 TS 变体命名|valid：配置守护测试接受 TS 变体命名|invalid：TS_变体命名测试文件被入口纪律识别|invalid：eslint\.config_ts_锚点激活并报告缺失守护|invalid：eslint_config_ts_锚点激活_bin_守护|valid：eslint_config_ts_识别为开发代码放行_dev_依赖|invalid：工厂根配置规则块接线_eslint_config_ts|valid：死导出消费方为_ts_文件时计入消费图|valid：运行时依赖被_ts_文件使用时不报未使用)$ scripts/tests/export/ts-scan-tests.mjs` · 通过（退出码 0）

````text
ok 1 - valid：TS 入口的覆盖锚去掉扩展名后命中约定命名
ok 2 - valid：export 覆盖文件接受 TS 变体命名
ok 3 - valid：bin 分区用例接受 TS 变体命名
ok 4 - invalid：eslint.config_ts_锚点激活并报告缺失守护
ok 5 - valid：配置守护测试接受 TS 变体命名
ok 6 - valid：死导出消费方为_ts_文件时计入消费图
ok 7 - valid：js_说明符按_NodeNext_口径补齐_ts_消费
ok 8 - valid：运行时依赖被_ts_文件使用时不报未使用
ok 9 - valid：eslint_config_ts_识别为开发代码放行_dev_依赖
ok 10 - invalid：无扩展名说明符解析到_ts_目标后依赖环被检出
ok 11 - invalid：TS_变体命名测试文件被入口纪律识别
ok 12 - invalid：eslint_config_ts_锚点激活_bin_守护
ok 13 - invalid：工厂根配置规则块接线_eslint_config_ts
````


完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/REQ-20261215-004/1797344907702-fc5d8b9a`。
