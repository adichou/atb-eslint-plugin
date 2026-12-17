# 测试报告 — REQ-20261211-001 atb/no-blacklist-module-imports 检出受管代码里对全局定时器的直接调用

- 时间：2026-12-17T07:32:27.911Z
- 执行者：zcode-lint-global-timers
- 测试框架：node:test（Node 内置测试运行器，经真实 ESLint Linter 验证规则行为）

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261211-001
- 上报时工作区 HEAD：543124ed892f403ab498ee9bfddb6172747e7562

atb/no-blacklist-module-imports 新增全局定时器直接调用检查：裸名与 globalThis/global 成员（含方括号）调用六种定时器报错并提示改从 litenvi-node/lite-timer.mjs 导入，lite-timer 导入与本文件遮蔽放行，工厂配置 browserDir 时透传豁免该目录（缺省不带该键、无目录豁免）；模块加载检查零改动。新增 9 个具名用例（先红后绿），既有护栏恢复原样全部通过；npm run lint 0 错误 0 警告，npm test 1350 通过 0 失败（基线 1341 + 新增 9），README/CHANGELOG/FEATURES/API-export 中英文同步。

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-17T07:32:28.090Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261211-001 · 543124ed892f403ab498ee9bfddb6172747e7562 · `npm run lint` · 通过（退出码 0）
- 2026-12-17T07:32:32.409Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261211-001 · 543124ed892f403ab498ee9bfddb6172747e7562 · `node --test --test-name-pattern ^(?:全局定时器裸名调用全部报错|定时 Promise 夹具报出 setTimeout|全局对象成员调用报错|lite-timer 导入的同名函数与别名放行|本文件局部函数参数与变量遮蔽放行|报错信息说明全局定时器与 lite-timer 指引|browserDir 目录内放行目录外照报|未配置 browserDir 时浏览器目录照报|工厂把 browserDir 配置值透传给统一规则)$ scripts/tests/export/no-blacklist-module-imports.test.mjs` · 通过（退出码 0）

````text
ok 1 - 全局定时器裸名调用全部报错
ok 2 - 定时 Promise 夹具报出 setTimeout
ok 3 - 全局对象成员调用报错
ok 4 - lite-timer 导入的同名函数与别名放行
ok 5 - 本文件局部函数参数与变量遮蔽放行
ok 6 - browserDir 目录内放行目录外照报
ok 7 - 未配置 browserDir 时浏览器目录照报
ok 8 - 报错信息说明全局定时器与 lite-timer 指引
ok 9 - 工厂把 browserDir 配置值透传给统一规则
````


## 合回后复验

依赖清单和锁文件无变更，无需安装。

- 2026-12-17T07:32:33.111Z · /Users/adichou/Documents/src/atb-eslint-plugin · 7332b31d8058200429d4746f7fee0de133f4ca6a · `node --test --test-name-pattern ^(?:全局定时器裸名调用全部报错|定时 Promise 夹具报出 setTimeout|全局对象成员调用报错|lite-timer 导入的同名函数与别名放行|本文件局部函数参数与变量遮蔽放行|报错信息说明全局定时器与 lite-timer 指引|browserDir 目录内放行目录外照报|未配置 browserDir 时浏览器目录照报|工厂把 browserDir 配置值透传给统一规则)$ scripts/tests/export/no-blacklist-module-imports.test.mjs` · 通过（退出码 0）

````text
ok 1 - 全局定时器裸名调用全部报错
ok 2 - 定时 Promise 夹具报出 setTimeout
ok 3 - 全局对象成员调用报错
ok 4 - lite-timer 导入的同名函数与别名放行
ok 5 - 本文件局部函数参数与变量遮蔽放行
ok 6 - browserDir 目录内放行目录外照报
ok 7 - 未配置 browserDir 时浏览器目录照报
ok 8 - 报错信息说明全局定时器与 lite-timer 指引
ok 9 - 工厂把 browserDir 配置值透传给统一规则
````


完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/REQ-20261211-001/1797492748037-f16a0857`。
