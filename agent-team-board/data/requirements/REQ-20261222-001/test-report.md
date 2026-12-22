# 测试报告 — REQ-20261222-001 原生模块豁免表去硬编码，exports 守护按访问级别区分 i_/t_/只读成员

- 时间：2026-12-22T02:10:05.947Z
- 执行者：zcode-exception-by-prefix
- 测试框架：node:test（Node 内置测试运行器，经真实 ESLint Linter 验证规则行为）

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261222-001
- 上报时工作区 HEAD：4abc84f1afe9deae5899ebade6e141687fc85b0f

两处 litenvi-node 例外对齐下游：no-blacklist-module-imports 的测试文件豁免表去硬编码，改为「文件角色 + 命名约定」识别——export 分区统一命名覆盖测试按前缀授权（lite-os→node:os，旧点分形态 lite-os.test.mjs 按规格不再豁免；native-reference→既有五模块集合，旧守护名 native-reference.test.mjs 在下游改名前并行保留），生产文件精确路径与包身份校验不变；no-missing-exports-tests 识别入口成员时按 i_accessLevelOf 前缀分类，i_ 包内成员不再要求证据也不报错，f_ 越级导出归访问级别规则，无前缀与 t_ 成员仍要求实际调用证据。SPEC-03（get 访问器只读取即计证据）经核实移除：下游停放工作区 1c7ddab 报出的 t_ 缺证据成员全部为可调用形态，全树无任何 t_/i_ 成员是 get 访问器（仅 lite-process 六个无前缀公开成员为访问器，按现行口径处理）。新增 15 例（8 红 7 护栏，先红后绿）登记 test-cases.md，既有 core-test 3 行夹具随规格改统一命名（断言不变）；npm run lint 0 错误 0 警告，npm test 全量 1520 通过 0 失败（基线 1505 + 新增 15）；README/FEATURES/CHANGELOG 中英文与条目 README/design/test-cases 同步。AC-05 未执行：下游改名归 litenvi-node REQ-20261216-002 收口时验证。

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-22T03:04:50.042Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261222-001 · 4abc84f1afe9deae5899ebade6e141687fc85b0f · `npm run lint` · 通过（退出码 0）
- 2026-12-22T03:04:59.663Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261222-001 · 4abc84f1afe9deae5899ebade6e141687fc85b0f · `node --test --test-name-pattern ^(?:新命名 lite-os 覆盖测试可加载 node:os|lite-os 前缀改后缀仍豁免|非 lite-os 前缀的 export 测试照报|lite-os 覆盖测试不获得 os 之外的模块|原生对照前缀覆盖测试获得既有模块集合|原生对照旧守护名保持授权|旧点分命名的 lite-os 文件不再豁免|空后缀段的 lite-os 文件不豁免|普通项目同名 lite-os 覆盖测试不放行|生产文件精确路径豁免保持不变)$ scripts/tests/export/no-blacklist-module-imports-exception-test.mjs` · 通过（退出码 0）

````text
ok 1 - 新命名 lite-os 覆盖测试可加载 node:os
ok 2 - lite-os 前缀改后缀仍豁免
ok 3 - 非 lite-os 前缀的 export 测试照报
ok 4 - lite-os 覆盖测试不获得 os 之外的模块
ok 5 - 原生对照前缀覆盖测试获得既有模块集合
ok 6 - 原生对照旧守护名保持授权
ok 7 - 旧点分命名的 lite-os 文件不再豁免
ok 8 - 空后缀段的 lite-os 文件不豁免
ok 9 - 普通项目同名 lite-os 覆盖测试不放行
ok 10 - 生产文件精确路径豁免保持不变
````

- 2026-12-22T03:04:59.897Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261222-001 · 4abc84f1afe9deae5899ebade6e141687fc85b0f · `node --test --test-name-pattern ^(?:混合级别只报无前缀真实缺口|i_ 成员无覆盖不报|t_ 成员缺证据照报|f_ 导出成员不在本规则范围|默认导出对象成员同口径)$ scripts/tests/export/no-missing-exports-tests-members-test.mjs` · 通过（退出码 0）

````text
ok 1 - 混合级别只报无前缀真实缺口
ok 2 - i_ 成员无覆盖不报
ok 3 - t_ 成员缺证据照报
ok 4 - f_ 导出成员不在本规则范围
ok 5 - 默认导出对象成员同口径
````


## 合回后复验

依赖清单和锁文件无变更，无需安装。

- 2026-12-22T03:05:00.542Z · /Users/adichou/Documents/src/atb-eslint-plugin · 7a3a3223633f788f5d9b854af228ae7ca2392039 · `node --test --test-name-pattern ^(?:新命名 lite-os 覆盖测试可加载 node:os|lite-os 前缀改后缀仍豁免|非 lite-os 前缀的 export 测试照报|lite-os 覆盖测试不获得 os 之外的模块|原生对照前缀覆盖测试获得既有模块集合|原生对照旧守护名保持授权|旧点分命名的 lite-os 文件不再豁免|空后缀段的 lite-os 文件不豁免|普通项目同名 lite-os 覆盖测试不放行|生产文件精确路径豁免保持不变)$ scripts/tests/export/no-blacklist-module-imports-exception-test.mjs` · 通过（退出码 0）

````text
ok 1 - 新命名 lite-os 覆盖测试可加载 node:os
ok 2 - lite-os 前缀改后缀仍豁免
ok 3 - 非 lite-os 前缀的 export 测试照报
ok 4 - lite-os 覆盖测试不获得 os 之外的模块
ok 5 - 原生对照前缀覆盖测试获得既有模块集合
ok 6 - 原生对照旧守护名保持授权
ok 7 - 旧点分命名的 lite-os 文件不再豁免
ok 8 - 空后缀段的 lite-os 文件不豁免
ok 9 - 普通项目同名 lite-os 覆盖测试不放行
ok 10 - 生产文件精确路径豁免保持不变
````

- 2026-12-22T03:05:00.939Z · /Users/adichou/Documents/src/atb-eslint-plugin · 7a3a3223633f788f5d9b854af228ae7ca2392039 · `node --test --test-name-pattern ^(?:混合级别只报无前缀真实缺口|i_ 成员无覆盖不报|t_ 成员缺证据照报|f_ 导出成员不在本规则范围|默认导出对象成员同口径)$ scripts/tests/export/no-missing-exports-tests-members-test.mjs` · 通过（退出码 0）

````text
ok 1 - 混合级别只报无前缀真实缺口
ok 2 - i_ 成员无覆盖不报
ok 3 - t_ 成员缺证据照报
ok 4 - f_ 导出成员不在本规则范围
ok 5 - 默认导出对象成员同口径
````


完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/REQ-20261222-001/1797908689895-18b3752c`。
