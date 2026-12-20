# 测试报告 — REQ-20261213-001 新增规则：检测代码读写的未声明环境变量

- 时间：2026-12-20T18:03:38.544Z
- 执行者：atb-eslint-plugin-REQ-20261213-001
- 测试框架：node

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261213-001
- 上报时工作区 HEAD：d454005a1c4a8f69e3dbefb6b526dbdebb412a4f

新增规则 atb/no-undeclared-env-vars：未声明环境变量读写检查（「先声明再使用」第三条）。清单在所属包 package.json 的 atb.envVars（字符串数组精确匹配），自锚定包根，缺失视为空清单、形态非法装配时抛 TypeError 点名 atb.envVars；覆盖点访问读写（=、+=、??=）、方括号字面量、可解析常量键（复用 attributions 静态求值）、解构读取与 delete，消息含变量名（undeclaredEnvVar）；遮蔽 process 跳过，动态键/整对象/别名链按静态边界不报。plugin.mjs 登记并具名导出，config.mjs 工厂 JS/TS 家族各接线 error（方案 A），本仓 package.json 登记 ATB_DEBUG_CLEANUP 自接入。验证：npm run lint 全仓 0 诊断；本单用例 15/15 通过（含 SC-12 工厂接线），工厂相关既有用例 91/91 通过零破坏；未删改任何已确认用例。README/CHANGELOG/FEATURES 中英已按 SPEC-04 同步（含升级迁移步骤），API-export 留给发布文档流程。

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-20T18:55:17.419Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261213-001 · 53b19ea3c0f9cb9bc8f55113c7af0bd59bdce917 · `npm run lint` · 通过（退出码 0）
- 2026-12-20T18:55:24.841Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261213-001 · 53b19ea3c0f9cb9bc8f55113c7af0bd59bdce917 · `node --test --test-name-pattern ^(?:未声明点访问读取报告且消息含变量名|方括号字面量读写同口径报告|写入与复合逻辑赋值报告|可解析常量键按解析结果报告|解构读取按属性名报告|delete 删除具名变量报告|遮蔽 process 的影子对象不报告|清单内变量的各形态使用放行|加入清单后同一处代码不再报告|清单缺失视为空清单照常判定|清单形态非法明确报错|工厂对 JS 与 TS 家族默认接线 error|不可解析动态键不报告|整对象操作不报告|别名链访问不报告)$ scripts/tests/export/no-undeclared-env-vars.test.mjs` · 通过（退出码 0）

````text
ok 1 - 未声明点访问读取报告且消息含变量名
ok 2 - 方括号字面量读写同口径报告
ok 3 - 写入与复合逻辑赋值报告
ok 4 - 可解析常量键按解析结果报告
ok 5 - 解构读取按属性名报告
ok 6 - delete 删除具名变量报告
ok 7 - 遮蔽 process 的影子对象不报告
ok 8 - 清单内变量的各形态使用放行
ok 9 - 加入清单后同一处代码不再报告
ok 10 - 清单缺失视为空清单照常判定
ok 11 - 清单形态非法明确报错
ok 12 - 工厂对 JS 与 TS 家族默认接线 error
ok 13 - 不可解析动态键不报告
ok 14 - 整对象操作不报告
ok 15 - 别名链访问不报告
````


## 合回后复验

- 2026-12-20T18:55:25.911Z · /Users/adichou/Documents/src/atb-eslint-plugin · feb2dba321a1e993716ce2de86557c706fd1053b · `npm install` · 通过（退出码 0）

- 2026-12-20T18:55:26.730Z · /Users/adichou/Documents/src/atb-eslint-plugin · feb2dba321a1e993716ce2de86557c706fd1053b · `node --test --test-name-pattern ^(?:未声明点访问读取报告且消息含变量名|方括号字面量读写同口径报告|写入与复合逻辑赋值报告|可解析常量键按解析结果报告|解构读取按属性名报告|delete 删除具名变量报告|遮蔽 process 的影子对象不报告|清单内变量的各形态使用放行|加入清单后同一处代码不再报告|清单缺失视为空清单照常判定|清单形态非法明确报错|工厂对 JS 与 TS 家族默认接线 error|不可解析动态键不报告|整对象操作不报告|别名链访问不报告)$ scripts/tests/export/no-undeclared-env-vars.test.mjs` · 通过（退出码 0）

````text
ok 1 - 未声明点访问读取报告且消息含变量名
ok 2 - 方括号字面量读写同口径报告
ok 3 - 写入与复合逻辑赋值报告
ok 4 - 可解析常量键按解析结果报告
ok 5 - 解构读取按属性名报告
ok 6 - delete 删除具名变量报告
ok 7 - 遮蔽 process 的影子对象不报告
ok 8 - 清单内变量的各形态使用放行
ok 9 - 加入清单后同一处代码不再报告
ok 10 - 清单缺失视为空清单照常判定
ok 11 - 清单形态非法明确报错
ok 12 - 工厂对 JS 与 TS 家族默认接线 error
ok 13 - 不可解析动态键不报告
ok 14 - 整对象操作不报告
ok 15 - 别名链访问不报告
````


完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/REQ-20261213-001/1797792917291-3603b76b`。
