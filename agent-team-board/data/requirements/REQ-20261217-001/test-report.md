# 测试报告 — REQ-20261217-001 检测浏览器源码向页面全局暴露未登记接口（atb/no-unregistered-browser-global-export）

- 时间：2026-12-18T02:33:49.425Z
- 执行者：worker-plug-1
- 测试框架：node

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261217-001
- 上报时工作区 HEAD：8c02b4261adbabea287e54850861d88b323c081e

新增规则 atb/no-unregistered-browser-global-export（scripts/rules/）：浏览器源码（browserDir 限定）向 window/globalThis/self/globalThis.window 及静态别名写入未登记自定义接口逐处报错；entries 按「文件+精确属性名+用途说明」登记放行，f_ 界线/双下划线形态/句柄成员相干/生产消费 t_ 入口分别报 filePrivateGlobalExport、unnamedLevelGlobalExport、globalHandleLevelExceed、testOnlyGlobalConsumed，动态键报 unstaticGlobalWrite；级别前缀判定提为 scripts/lib/naming-conventions.mjs 的 i_accessLevelOf 共享；plugin.mjs 注册，config.mjs 新增 browserGlobalEntries 并在 JS/TS 家族浏览器目录专属块以 error 接线；README/FEATURES/CHANGELOG 双语同步。已登记 15 例（SC-01～SC-15）全绿：npm run lint 0 错 0 警，npm test 1365 pass 0 fail。

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-18T02:43:51.078Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261217-001 · a03bd083af152912e3c746853d36e4f1890c843a · `npm run lint` · 通过（退出码 0）
- 2026-12-18T02:43:56.109Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261217-001 · a03bd083af152912e3c746853d36e4f1890c843a · `node --test --test-name-pattern ^(?:未登记的页面全局写入按根对象逐处报错|静态别名与覆写同样报错|TypeScript 断言包裹的写入照报|复合赋值与自增按覆写报错|无法静态确定的写入给出可操作诊断|登记入口仅在登记文件放行|登记项缺用途说明被拒绝|文件私有接口不能挂上页面全局|登记句柄的成员按级别相干核验|已登记入口未声明级别被拒绝|生产代码消费测试专用入口报错|遮蔽内置与只读访问等相邻场景放行|开发构建条件分支内的写入照报|工厂把登记清单透传给浏览器目录专属块|README 说明登记方式与迁移示例)$ scripts/tests/export/no-unregistered-browser-global-export.test.mjs` · 通过（退出码 0）

````text
ok 1 - 未登记的页面全局写入按根对象逐处报错
ok 2 - 静态别名与覆写同样报错
ok 3 - TypeScript 断言包裹的写入照报
ok 4 - 复合赋值与自增按覆写报错
ok 5 - 无法静态确定的写入给出可操作诊断
ok 6 - 登记入口仅在登记文件放行
ok 7 - 登记项缺用途说明被拒绝
ok 8 - 生产代码消费测试专用入口报错
ok 9 - 已登记入口未声明级别被拒绝
ok 10 - 文件私有接口不能挂上页面全局
ok 11 - 登记句柄的成员按级别相干核验
ok 12 - 遮蔽内置与只读访问等相邻场景放行
ok 13 - 开发构建条件分支内的写入照报
ok 14 - 工厂把登记清单透传给浏览器目录专属块
ok 15 - README 说明登记方式与迁移示例
````


## 合回后复验

依赖清单和锁文件无变更，无需安装。

- 2026-12-18T02:43:57.013Z · /Users/adichou/Documents/src/atb-eslint-plugin · eec1b752af994935a6b8d4dbcde1ad41f812672f · `node --test --test-name-pattern ^(?:未登记的页面全局写入按根对象逐处报错|静态别名与覆写同样报错|TypeScript 断言包裹的写入照报|复合赋值与自增按覆写报错|无法静态确定的写入给出可操作诊断|登记入口仅在登记文件放行|登记项缺用途说明被拒绝|文件私有接口不能挂上页面全局|登记句柄的成员按级别相干核验|已登记入口未声明级别被拒绝|生产代码消费测试专用入口报错|遮蔽内置与只读访问等相邻场景放行|开发构建条件分支内的写入照报|工厂把登记清单透传给浏览器目录专属块|README 说明登记方式与迁移示例)$ scripts/tests/export/no-unregistered-browser-global-export.test.mjs` · 失败（退出码 1）

````text
ok 1 - 未登记的页面全局写入按根对象逐处报错
ok 2 - 静态别名与覆写同样报错
ok 3 - TypeScript 断言包裹的写入照报
ok 4 - 复合赋值与自增按覆写报错
ok 5 - 无法静态确定的写入给出可操作诊断
ok 6 - 登记入口仅在登记文件放行
ok 7 - 登记项缺用途说明被拒绝
ok 8 - 生产代码消费测试专用入口报错
ok 9 - 已登记入口未声明级别被拒绝
ok 10 - 文件私有接口不能挂上页面全局
ok 11 - 登记句柄的成员按级别相干核验
ok 12 - 遮蔽内置与只读访问等相邻场景放行
ok 13 - 开发构建条件分支内的写入照报
ok 14 - 工厂把登记清单透传给浏览器目录专属块
not ok 15 - README 说明登记方式与迁移示例
````


已合回，复验失败：关联用例未通过（1 条）：README 说明登记方式与迁移示例；'README 应收录本规则说明'

完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/REQ-20261217-001/1797561830984-462b067c`。
