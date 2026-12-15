# 测试报告 — REQ-20261215-003 配置工厂接入 TypeScript，让 atb 规则检查 .ts 与 .tsx 文件

- 时间：2026-12-15T14:42:25.583Z
- 执行者：zcode-dev-req003r2
- 测试框架：node

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261215-003
- 上报时工作区 HEAD：fd55c39b00c2eabfd1e9248940271b08869443e4

复工合并收口：停放期间 REQ-004/005 合入 dev，复工同步 6 文件冲突已逐文件解决（取 REQ-004 naming-conventions 单一来源，本单 TS 受管面、伴生认定、JSON 叶子能力全保留）并完成同步合并（8b5af3b）；npm run lint 0 错 0 警；本单关联用例全绿——config-typescript-tests 28 例（SC-01～09、MX-01～20）、package.test 3 例（SC-08）、清单面两文件 16 例（MX-21～24）、护栏 config.test 51 例与 config-environments 7 例；REQ-004 ts-scan-tests 13 例及重叠规则自有用例 105 例全绿，两单兼容无回退。归到下一步事项中两项已由 REQ-004 覆盖（免扩展名 TS 循环图、守护/覆盖测试命名 TS 变体），module-access testTarget 正则事项保留。

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-15T15:07:09.288Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261215-003 · 630259c756888bb490dd968dad2b78ae247b9ade · `npm run lint` · 通过（退出码 0）
- 2026-12-15T15:07:13.137Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261215-003 · 630259c756888bb490dd968dad2b78ae247b9ade · `node --test --test-name-pattern ^(?:invalid：真实 ESLint \.ts 受管并命中通配符导入禁令|valid：真实 ESLint \.tsx 受管且无致命解析错误|valid：真实 ESLint \.ts 特有语法全样本可解析|invalid：真实 ESLint \.ts 空 catch 命中吞错检查|valid：真实 ESLint \.ts 类型化代码零误报|invalid：真实 ESLint testDir 下 \.ts 测试缺断言命中|valid：真实 ESLint browserDir 的 \.ts 声明浏览器全局|invalid：README 说明 TS 项目接入方式|invalid：真实 ESLint ts_finally 内 return 命中|invalid：真实 ESLint ts_消费图放行被导 Interface 与枚举|invalid：真实 ESLint ts_装饰器引用的私有函数不误报|invalid：真实 ESLint ts_import_type_引用计数|invalid：真实 ESLint ts_依赖三级链同口径|invalid：真实 ESLint ts_黑名单模块命中|invalid：真实 ESLint ts_模块图循环与 JSON 叶子|invalid：真实 ESLint ts_访问级别类与枚举形态|invalid：真实 ESLint ts_越级访问同口径|invalid：真实 ESLint ts_测试分区入口纪律|invalid：真实 ESLint ts_测试缺紧邻注释命中|invalid：真实 ESLint ts_skip_缩减命中|invalid：真实 ESLint ts_空标题用例命中|invalid：真实 ESLint ts_未消费异步操作命中|invalid：真实 ESLint ts_定时器纪律命中|invalid：真实 ESLint ts_页面时钟与强制点击命中|invalid：真实 ESLint ts_page_evaluate_外部引用与观察数据|invalid：真实 ESLint ts_litenvi_装配与进程恢复命中|invalid：真实 ESLint ts_注入清理与命令钩子命中|invalid：真实 ESLint ts_测试互导与业务替换命中)$ scripts/tests/export/config-typescript-tests.mjs` · 通过（退出码 0）

````text
ok 1 - invalid：真实 ESLint .ts 受管并命中通配符导入禁令
ok 2 - valid：真实 ESLint .tsx 受管且无致命解析错误
ok 3 - valid：真实 ESLint .ts 特有语法全样本可解析
ok 4 - invalid：真实 ESLint .ts 空 catch 命中吞错检查
ok 5 - valid：真实 ESLint .ts 类型化代码零误报
ok 6 - invalid：真实 ESLint testDir 下 .ts 测试缺断言命中
ok 7 - valid：真实 ESLint browserDir 的 .ts 声明浏览器全局
ok 8 - invalid：README 说明 TS 项目接入方式
ok 9 - invalid：真实 ESLint ts_finally 内 return 命中
ok 10 - invalid：真实 ESLint ts_消费图放行被导 Interface 与枚举
ok 11 - invalid：真实 ESLint ts_装饰器引用的私有函数不误报
ok 12 - invalid：真实 ESLint ts_import_type_引用计数
ok 13 - invalid：真实 ESLint ts_依赖三级链同口径
ok 14 - invalid：真实 ESLint ts_黑名单模块命中
ok 15 - invalid：真实 ESLint ts_模块图循环与 JSON 叶子
ok 16 - invalid：真实 ESLint ts_访问级别类与枚举形态
ok 17 - invalid：真实 ESLint ts_越级访问同口径
ok 18 - invalid：真实 ESLint ts_测试分区入口纪律
ok 19 - invalid：真实 ESLint ts_测试缺紧邻注释命中
ok 20 - invalid：真实 ESLint ts_skip_缩减命中
ok 21 - invalid：真实 ESLint ts_空标题用例命中
ok 22 - invalid：真实 ESLint ts_未消费异步操作命中
ok 23 - invalid：真实 ESLint ts_定时器纪律命中
ok 24 - invalid：真实 ESLint ts_页面时钟与强制点击命中
ok 25 - invalid：真实 ESLint ts_page_evaluate_外部引用与观察数据
ok 26 - invalid：真实 ESLint ts_litenvi_装配与进程恢复命中
ok 27 - invalid：真实 ESLint ts_注入清理与命令钩子命中
ok 28 - invalid：真实 ESLint ts_测试互导与业务替换命中
````

- 2026-12-15T15:07:13.673Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261215-003 · 630259c756888bb490dd968dad2b78ae247b9ade · `node --test --test-name-pattern ^(?:valid：TS 支持依赖以运行时依赖声明)$ scripts/tests/config/package.test.mjs` · 通过（退出码 0）

````text
ok 1 - valid：TS 支持依赖以运行时依赖声明
````

- 2026-12-15T15:07:13.784Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261215-003 · 630259c756888bb490dd968dad2b78ae247b9ade · `node --test --test-name-pattern ^(?:invalid：TS 源码导入计入使用且死依赖照报|valid：解析器伴生 peer 依赖放行|invalid：伴生清单缺失时 peer 死依赖照报)$ scripts/tests/export/no-unused-runtime-dependencies-in-package.test.mjs` · 通过（退出码 0）

````text
ok 1 - invalid：TS 源码导入计入使用且死依赖照报
ok 2 - valid：解析器伴生 peer 依赖放行
ok 3 - invalid：伴生清单缺失时 peer 死依赖照报
````

- 2026-12-15T15:07:13.971Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261215-003 · 630259c756888bb490dd968dad2b78ae247b9ade · `node --test --test-name-pattern ^(?:invalid：入口面指向 ts_测试文件报告)$ scripts/tests/export/no-wrong-exports-in-package.test.mjs` · 通过（退出码 0）

````text
ok 1 - invalid：入口面指向 ts_测试文件报告
````


## 合回后复验

- 2026-12-15T15:07:14.515Z · /Users/adichou/Documents/src/atb-eslint-plugin · 69e5988b27f38413fe694d540ce110016b54e199 · `npm install` · 通过（退出码 0）

- 2026-12-15T15:16:43.034Z · /Users/adichou/Documents/src/atb-eslint-plugin · 3bdc024cfbac35334ceedda7a9256e3a5625bf99 · `npm run lint` · 通过（退出码 0）
- 2026-12-15T15:16:47.061Z · /Users/adichou/Documents/src/atb-eslint-plugin · 3bdc024cfbac35334ceedda7a9256e3a5625bf99 · `node --test --test-name-pattern ^(?:invalid：真实 ESLint \.ts 受管并命中通配符导入禁令|valid：真实 ESLint \.tsx 受管且无致命解析错误|valid：真实 ESLint \.ts 特有语法全样本可解析|invalid：真实 ESLint \.ts 空 catch 命中吞错检查|valid：真实 ESLint \.ts 类型化代码零误报|invalid：真实 ESLint testDir 下 \.ts 测试缺断言命中|valid：真实 ESLint browserDir 的 \.ts 声明浏览器全局|invalid：README 说明 TS 项目接入方式|invalid：真实 ESLint ts_finally 内 return 命中|invalid：真实 ESLint ts_消费图放行被导 Interface 与枚举|invalid：真实 ESLint ts_装饰器引用的私有函数不误报|invalid：真实 ESLint ts_import_type_引用计数|invalid：真实 ESLint ts_依赖三级链同口径|invalid：真实 ESLint ts_黑名单模块命中|invalid：真实 ESLint ts_模块图循环与 JSON 叶子|invalid：真实 ESLint ts_访问级别类与枚举形态|invalid：真实 ESLint ts_越级访问同口径|invalid：真实 ESLint ts_测试分区入口纪律|invalid：真实 ESLint ts_测试缺紧邻注释命中|invalid：真实 ESLint ts_skip_缩减命中|invalid：真实 ESLint ts_空标题用例命中|invalid：真实 ESLint ts_未消费异步操作命中|invalid：真实 ESLint ts_定时器纪律命中|invalid：真实 ESLint ts_页面时钟与强制点击命中|invalid：真实 ESLint ts_page_evaluate_外部引用与观察数据|invalid：真实 ESLint ts_litenvi_装配与进程恢复命中|invalid：真实 ESLint ts_注入清理与命令钩子命中|invalid：真实 ESLint ts_测试互导与业务替换命中)$ scripts/tests/export/config-typescript-tests.mjs` · 通过（退出码 0）

````text
ok 1 - invalid：真实 ESLint .ts 受管并命中通配符导入禁令
ok 2 - valid：真实 ESLint .tsx 受管且无致命解析错误
ok 3 - valid：真实 ESLint .ts 特有语法全样本可解析
ok 4 - invalid：真实 ESLint .ts 空 catch 命中吞错检查
ok 5 - valid：真实 ESLint .ts 类型化代码零误报
ok 6 - invalid：真实 ESLint testDir 下 .ts 测试缺断言命中
ok 7 - valid：真实 ESLint browserDir 的 .ts 声明浏览器全局
ok 8 - invalid：README 说明 TS 项目接入方式
ok 9 - invalid：真实 ESLint ts_finally 内 return 命中
ok 10 - invalid：真实 ESLint ts_消费图放行被导 Interface 与枚举
ok 11 - invalid：真实 ESLint ts_装饰器引用的私有函数不误报
ok 12 - invalid：真实 ESLint ts_import_type_引用计数
ok 13 - invalid：真实 ESLint ts_依赖三级链同口径
ok 14 - invalid：真实 ESLint ts_黑名单模块命中
ok 15 - invalid：真实 ESLint ts_模块图循环与 JSON 叶子
ok 16 - invalid：真实 ESLint ts_访问级别类与枚举形态
ok 17 - invalid：真实 ESLint ts_越级访问同口径
ok 18 - invalid：真实 ESLint ts_测试分区入口纪律
ok 19 - invalid：真实 ESLint ts_测试缺紧邻注释命中
ok 20 - invalid：真实 ESLint ts_skip_缩减命中
ok 21 - invalid：真实 ESLint ts_空标题用例命中
ok 22 - invalid：真实 ESLint ts_未消费异步操作命中
ok 23 - invalid：真实 ESLint ts_定时器纪律命中
ok 24 - invalid：真实 ESLint ts_页面时钟与强制点击命中
ok 25 - invalid：真实 ESLint ts_page_evaluate_外部引用与观察数据
ok 26 - invalid：真实 ESLint ts_litenvi_装配与进程恢复命中
ok 27 - invalid：真实 ESLint ts_注入清理与命令钩子命中
ok 28 - invalid：真实 ESLint ts_测试互导与业务替换命中
````

- 2026-12-15T15:16:47.663Z · /Users/adichou/Documents/src/atb-eslint-plugin · 3bdc024cfbac35334ceedda7a9256e3a5625bf99 · `node --test --test-name-pattern ^(?:valid：TS 支持依赖以运行时依赖声明)$ scripts/tests/config/package.test.mjs` · 通过（退出码 0）

````text
ok 1 - valid：TS 支持依赖以运行时依赖声明
````

- 2026-12-15T15:16:47.793Z · /Users/adichou/Documents/src/atb-eslint-plugin · 3bdc024cfbac35334ceedda7a9256e3a5625bf99 · `node --test --test-name-pattern ^(?:invalid：TS 源码导入计入使用且死依赖照报|valid：解析器伴生 peer 依赖放行|invalid：伴生清单缺失时 peer 死依赖照报)$ scripts/tests/export/no-unused-runtime-dependencies-in-package.test.mjs` · 通过（退出码 0）

````text
ok 1 - invalid：TS 源码导入计入使用且死依赖照报
ok 2 - valid：解析器伴生 peer 依赖放行
ok 3 - invalid：伴生清单缺失时 peer 死依赖照报
````

- 2026-12-15T15:16:48.122Z · /Users/adichou/Documents/src/atb-eslint-plugin · 3bdc024cfbac35334ceedda7a9256e3a5625bf99 · `node --test --test-name-pattern ^(?:invalid：入口面指向 ts_测试文件报告)$ scripts/tests/export/no-wrong-exports-in-package.test.mjs` · 通过（退出码 0）

````text
ok 1 - invalid：入口面指向 ts_测试文件报告
````


完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/REQ-20261215-003/1797347229189-38ad5ee1`。
