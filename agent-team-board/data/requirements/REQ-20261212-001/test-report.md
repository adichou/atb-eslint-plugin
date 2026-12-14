# 测试报告 — REQ-20261212-001 检查 npm 包的每个公开方法是否有测试用例

- 时间：2026-12-12T16:12:29.339Z
- 执行者：batch-worker
- 测试框架：Node.js (node:test + ESLint Linter/RuleTester)

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261212-001
- 上报时工作区 HEAD：3e541301b1ab162c46b1b2e177557ffd45d5748d

新增 atb/no-missing-exports-tests 规则与 exports-test-analysis 共享库：从 exports 枚举公开入口（显式/通配/条件/重导出/CJS），识别命名函数、默认导出函数、默认导出对象与公开类的静态方法，只采纳 export 分区 <入口名>-<后缀>-tests.mjs 文件内的实际调用证据（直接或经实际调用的辅助函数），缺失按子路径+方法名报告，无法静态解析给出可定位提示；注册进插件、不随工厂默认启用（接线决策见 design.md）；npm test glob 扩展 *-tests.mjs 并新增 config-factory-tests.mjs 样板，ESLint 与 npm 测试发现均已实测识别；lint 0 诊断，新规则用例 20/20 绿、全量 1277/1277 绿

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-14T08:39:40.802Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261212-001 · 266a63c1a82ff4366ef7c219235e91f81ded3a6b · `npm run lint` · 通过（退出码 0）
- 2026-12-14T08:39:44.037Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261212-001 · 266a63c1a82ff4366ef7c219235e91f81ded3a6b · `node --test --test-name-pattern ^(?:valid：显式入口全部公开方法有用例放行|valid：通配入口逐文件覆盖放行|valid：重导出与条件导出与 CJS 入口放行|invalid：公开类方法部分覆盖报告|invalid：仅导入未调用报告|invalid：读成员与提及与清单断言不算|valid：经实际调用的辅助函数间接调用放行|invalid：部分方法有用例报告其余方法|invalid：入口目标缺失提示|invalid：未知展开成员提示|invalid：export 星号再导出提示|invalid：通配入口新增方法缺用例报告|invalid：用例放错分区不算|invalid：文件名未按入口命名不算|invalid：缺后缀命名不算|valid：同一入口按后缀拆分联合覆盖放行|valid：export 分区内深层定位放行|invalid：绝对路径 testDir 抛错|invalid：绝对路径 packageJsonPath 抛错|valid：锚点外文件不受检)$ scripts/tests/export/no-missing-exports-tests.test.mjs` · 通过（退出码 0）

````text
ok 1 - valid：显式入口全部公开方法有用例放行
ok 2 - valid：通配入口逐文件覆盖放行
ok 3 - invalid：部分方法有用例报告其余方法
ok 4 - invalid：通配入口新增方法缺用例报告
ok 5 - invalid：仅导入未调用报告
ok 6 - invalid：读成员与提及与清单断言不算
ok 7 - valid：经实际调用的辅助函数间接调用放行
ok 8 - valid：重导出与条件导出与 CJS 入口放行
ok 9 - invalid：公开类方法部分覆盖报告
ok 10 - invalid：用例放错分区不算
ok 11 - valid：同一入口按后缀拆分联合覆盖放行
ok 12 - invalid：文件名未按入口命名不算
ok 13 - invalid：缺后缀命名不算
ok 14 - valid：export 分区内深层定位放行
ok 15 - invalid：入口目标缺失提示
ok 16 - invalid：未知展开成员提示
ok 17 - invalid：export 星号再导出提示
ok 18 - invalid：绝对路径 testDir 抛错
ok 19 - invalid：绝对路径 packageJsonPath 抛错
ok 20 - valid：锚点外文件不受检
````

- 2026-12-14T08:39:44.579Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261212-001 · 266a63c1a82ff4366ef7c219235e91f81ded3a6b · `node --test --test-name-pattern ^(?:createConfig 缺省调用返回含插件注册的配置数组)$ scripts/tests/export/config-factory-tests.mjs` · 通过（退出码 0）

````text
ok 1 - createConfig 缺省调用返回含插件注册的配置数组
````


## 合回后复验

- 2026-12-14T10:29:44.846Z · /Users/adichou/Documents/src/atb-eslint-plugin · 5b4e32437c88e2a0670c7902f4565fa9dec62913 · `npm install` · 通过（退出码 0）

- 2026-12-14T10:29:45.920Z · /Users/adichou/Documents/src/atb-eslint-plugin · 5b4e32437c88e2a0670c7902f4565fa9dec62913 · `node --test --test-name-pattern ^(?:valid：显式入口全部公开方法有用例放行|valid：通配入口逐文件覆盖放行|valid：重导出与条件导出与 CJS 入口放行|invalid：公开类方法部分覆盖报告|invalid：仅导入未调用报告|invalid：读成员与提及与清单断言不算|valid：经实际调用的辅助函数间接调用放行|invalid：部分方法有用例报告其余方法|invalid：入口目标缺失提示|invalid：未知展开成员提示|invalid：export 星号再导出提示|invalid：通配入口新增方法缺用例报告|invalid：用例放错分区不算|invalid：文件名未按入口命名不算|invalid：缺后缀命名不算|valid：同一入口按后缀拆分联合覆盖放行|valid：export 分区内深层定位放行|invalid：绝对路径 testDir 抛错|invalid：绝对路径 packageJsonPath 抛错|valid：锚点外文件不受检)$ scripts/tests/export/no-missing-exports-tests.test.mjs` · 通过（退出码 0）

````text
ok 1 - valid：显式入口全部公开方法有用例放行
ok 2 - valid：通配入口逐文件覆盖放行
ok 3 - invalid：部分方法有用例报告其余方法
ok 4 - invalid：通配入口新增方法缺用例报告
ok 5 - invalid：仅导入未调用报告
ok 6 - invalid：读成员与提及与清单断言不算
ok 7 - valid：经实际调用的辅助函数间接调用放行
ok 8 - valid：重导出与条件导出与 CJS 入口放行
ok 9 - invalid：公开类方法部分覆盖报告
ok 10 - invalid：用例放错分区不算
ok 11 - valid：同一入口按后缀拆分联合覆盖放行
ok 12 - invalid：文件名未按入口命名不算
ok 13 - invalid：缺后缀命名不算
ok 14 - valid：export 分区内深层定位放行
ok 15 - invalid：入口目标缺失提示
ok 16 - invalid：未知展开成员提示
ok 17 - invalid：export 星号再导出提示
ok 18 - invalid：绝对路径 testDir 抛错
ok 19 - invalid：绝对路径 packageJsonPath 抛错
ok 20 - valid：锚点外文件不受检
````

- 2026-12-14T10:29:46.157Z · /Users/adichou/Documents/src/atb-eslint-plugin · 5b4e32437c88e2a0670c7902f4565fa9dec62913 · `node --test --test-name-pattern ^(?:createConfig 缺省调用返回含插件注册的配置数组)$ scripts/tests/export/config-factory-tests.mjs` · 通过（退出码 0）

````text
ok 1 - createConfig 缺省调用返回含插件注册的配置数组
````


完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/REQ-20261212-001/1797237580674-88cefaab`。
