# 测试报告 — REQ-20261217-002 新增 lint 规则：禁止使用未登记的环境变量

- 时间：2026-12-21T01:59:28.650Z
- 执行者：atb-eslint-plugin-worker-2
- 测试框架：node:test

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261217-002
- 上报时工作区 HEAD：7dafd32e8e26000887c5db59e2faf04c99a524e9

重新认领同步 dev（合并 ee82b75，本单 envEntries 与 dev 侧 eslintDisableEntries 接线双方保留）；按 dev 上 REQ-20261216-001 统一出口覆盖口径补 SC-15 create 证据用例（scripts/tests/export/no-unregistered-env-values-create-tests.mjs），未删改任何已确认用例。验证：npm run lint 0 错 0 警；本单关联用例 15/15 绿（SC-01～SC-14 红灯登记用例 + SC-15 出口覆盖证据）；邻近用例 config.test.mjs、config-typescript-tests、no-unregistered-eslint-disable（含 create 证据）、config-environments、package.test、eslint.config.test 共 127 例全绿。引入来源：新规则，无既有引入单。

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-21T02:00:55.779Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261217-002 · 7dafd32e8e26000887c5db59e2faf04c99a524e9 · `npm run lint` · 通过（退出码 0）
- 2026-12-21T02:01:01.774Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261217-002 · 7dafd32e8e26000887c5db59e2faf04c99a524e9 · `node --test --test-name-pattern ^(?:生产与测试代码统一受检且根配置不检|TypeScript 源码同口径受检|按名读取形态逐处报错|解构取值按变量名逐个核对|整体读取与展开按整体读取报错|动态键读取给出可操作诊断|未登记诊断点出变量名与读取位置|登记变量项目级放行且精确匹配|登记项校验缺一不可且拒绝重复|行内豁免按位置放行整体读取|遮蔽与普通对象成员访问放行|severity 可配置且不提供自动修复|工厂把登记清单透传给两个受管家族块|README 与 API 文档中英文同步)$ scripts/tests/export/no-unregistered-env-values.test.mjs` · 通过（退出码 0）

````text
ok 1 - 生产与测试代码统一受检且根配置不检
ok 2 - TypeScript 源码同口径受检
ok 3 - 按名读取形态逐处报错
ok 4 - 解构取值按变量名逐个核对
ok 5 - 整体读取与展开按整体读取报错
ok 6 - 动态键读取给出可操作诊断
ok 7 - 未登记诊断点出变量名与读取位置
ok 8 - 登记变量项目级放行且精确匹配
ok 9 - 登记项校验缺一不可且拒绝重复
ok 10 - 行内豁免按位置放行整体读取
ok 11 - 遮蔽与普通对象成员访问放行
ok 12 - severity 可配置且不提供自动修复
ok 13 - 工厂把登记清单透传给两个受管家族块
ok 14 - README 与 API 文档中英文同步
````

- 2026-12-21T02:01:02.222Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261217-002 · 7dafd32e8e26000887c5db59e2faf04c99a524e9 · `node --test --test-name-pattern ^(?:no-unregistered-env-values 的 create 装配返回访客对象)$ scripts/tests/export/no-unregistered-env-values-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unregistered-env-values 的 create 装配返回访客对象
````


## 合回后复验

依赖清单和锁文件无变更，无需安装。

- 2026-12-21T02:01:02.668Z · /Users/adichou/Documents/src/atb-eslint-plugin · fadf775f2d55fbace3edc89b14efe94481120d84 · `node --test --test-name-pattern ^(?:生产与测试代码统一受检且根配置不检|TypeScript 源码同口径受检|按名读取形态逐处报错|解构取值按变量名逐个核对|整体读取与展开按整体读取报错|动态键读取给出可操作诊断|未登记诊断点出变量名与读取位置|登记变量项目级放行且精确匹配|登记项校验缺一不可且拒绝重复|行内豁免按位置放行整体读取|遮蔽与普通对象成员访问放行|severity 可配置且不提供自动修复|工厂把登记清单透传给两个受管家族块|README 与 API 文档中英文同步)$ scripts/tests/export/no-unregistered-env-values.test.mjs` · 通过（退出码 0）

````text
ok 1 - 生产与测试代码统一受检且根配置不检
ok 2 - TypeScript 源码同口径受检
ok 3 - 按名读取形态逐处报错
ok 4 - 解构取值按变量名逐个核对
ok 5 - 整体读取与展开按整体读取报错
ok 6 - 动态键读取给出可操作诊断
ok 7 - 未登记诊断点出变量名与读取位置
ok 8 - 登记变量项目级放行且精确匹配
ok 9 - 登记项校验缺一不可且拒绝重复
ok 10 - 行内豁免按位置放行整体读取
ok 11 - 遮蔽与普通对象成员访问放行
ok 12 - severity 可配置且不提供自动修复
ok 13 - 工厂把登记清单透传给两个受管家族块
ok 14 - README 与 API 文档中英文同步
````

- 2026-12-21T02:01:03.469Z · /Users/adichou/Documents/src/atb-eslint-plugin · fadf775f2d55fbace3edc89b14efe94481120d84 · `node --test --test-name-pattern ^(?:no-unregistered-env-values 的 create 装配返回访客对象)$ scripts/tests/export/no-unregistered-env-values-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unregistered-env-values 的 create 装配返回访客对象
````


完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/REQ-20261217-002/1797818455674-6e8e193a`。
