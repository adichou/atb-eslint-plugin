# 测试报告 — REQ-20261214-003 统一 bin、config 和 export 分区的测试文件命名与递归校验

- 时间：2026-12-21T18:59:51.044Z
- 执行者：dev-2
- 测试框架：未填写

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261214-003
- 上报时工作区 HEAD：ad823f31616ce9e8e99d8d540e6511c69f0c443f

统一三分区测试文件命名与递归校验：6 文件 58/58 绿、lint 0/0、94 份改名文件 1505 例复跑 0 失败

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-21T19:02:05.219Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261214-003 · 2378057199830c8595035e0e13dbbfd58dcba440 · `npm run lint` · 通过（退出码 0）
- 2026-12-21T19:02:09.176Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261214-003 · 2378057199830c8595035e0e13dbbfd58dcba440 · `node --test --test-name-pattern ^(?:valid：每个 bin 命令都有实际调用用例放行|valid：经实际调用的_helper_驱动入口放行|valid：testDir_定制候选目录|invalid：命名缺后缀段不计入覆盖|valid：string_bin_形态按包名认定命令|valid：多个命令共用同一入口由同一批用例覆盖|invalid：文件名不匹配入口不计入覆盖|invalid：只读清单或提到命令名不算覆盖|invalid：调用其他命令不算覆盖|invalid：缺少用例的命令被点名|invalid：候选静态分析失败明确报错)$ scripts/tests/export/no-missing-bin-tests-core-test.mjs` · 通过（退出码 0）

````text
ok 1 - valid：每个 bin 命令都有实际调用用例放行
ok 2 - valid：经实际调用的_helper_驱动入口放行
ok 3 - valid：多个命令共用同一入口由同一批用例覆盖
ok 4 - valid：string_bin_形态按包名认定命令
ok 5 - valid：testDir_定制候选目录
ok 6 - invalid：缺少用例的命令被点名
ok 7 - invalid：只读清单或提到命令名不算覆盖
ok 8 - invalid：调用其他命令不算覆盖
ok 9 - invalid：文件名不匹配入口不计入覆盖
ok 10 - invalid：命名缺后缀段不计入覆盖
ok 11 - invalid：候选静态分析失败明确报错
````

- 2026-12-21T19:02:09.348Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261214-003 · 2378057199830c8595035e0e13dbbfd58dcba440 · `node --test --test-name-pattern ^(?:valid：双配置守护齐放行|valid：约定名在 config 分区内深层递归定位|valid：packageJsonPath 定制守护名|invalid：config 目录之外的同名守护文件不算|invalid：缺守护测试文件报告|invalid：无真实读取报告|invalid：有读取无断言报告|invalid：断言不含关键字段报告)$ scripts/tests/export/no-missing-config-tests-core-test.mjs` · 通过（退出码 0）

````text
ok 1 - valid：双配置守护齐放行
ok 2 - valid：约定名在 config 分区内深层递归定位
ok 3 - valid：packageJsonPath 定制守护名
ok 4 - invalid：config 目录之外的同名守护文件不算
ok 5 - invalid：缺守护测试文件报告
ok 6 - invalid：无真实读取报告
ok 7 - invalid：有读取无断言报告
ok 8 - invalid：断言不含关键字段报告
````

- 2026-12-21T19:02:09.510Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261214-003 · 2378057199830c8595035e0e13dbbfd58dcba440 · `node --test --test-name-pattern ^(?:valid：显式入口全部公开方法有用例放行|valid：通配入口逐文件覆盖放行|valid：同一入口按后缀拆分联合覆盖放行|valid：经实际调用的辅助函数间接调用放行|valid：重导出与条件导出与 CJS 入口放行|valid：export 分区内深层定位放行|invalid：缺后缀命名不算|invalid：文件名未按入口命名不算|invalid：部分方法有用例报告其余方法|invalid：通配入口新增方法缺用例报告|invalid：公开类方法部分覆盖报告|invalid：未知展开成员提示)$ scripts/tests/export/no-missing-exports-tests-core-test.mjs` · 通过（退出码 0）

````text
ok 1 - valid：显式入口全部公开方法有用例放行
ok 2 - valid：通配入口逐文件覆盖放行
ok 3 - invalid：部分方法有用例报告其余方法
ok 4 - invalid：通配入口新增方法缺用例报告
ok 5 - valid：经实际调用的辅助函数间接调用放行
ok 6 - valid：重导出与条件导出与 CJS 入口放行
ok 7 - invalid：公开类方法部分覆盖报告
ok 8 - valid：同一入口按后缀拆分联合覆盖放行
ok 9 - invalid：文件名未按入口命名不算
ok 10 - invalid：缺后缀命名不算
ok 11 - valid：export 分区内深层定位放行
ok 12 - invalid：未知展开成员提示
````

- 2026-12-21T19:02:09.681Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261214-003 · 2378057199830c8595035e0e13dbbfd58dcba440 · `node --test --test-name-pattern ^(?:invalid：根分区与子目录错名文件逐个报告|invalid：子目录文件改合规名后命名诊断消失|invalid：错误前缀与空后缀与旧命名判错名|invalid：按命令名接受并拒绝入口名前缀|invalid：清单无_bin_时分区内测试文件判错名)$ scripts/tests/export/no-missing-bin-tests-naming-test.mjs` · 通过（退出码 0）

````text
ok 1 - invalid：根分区与子目录错名文件逐个报告
ok 2 - invalid：子目录文件改合规名后命名诊断消失
ok 3 - invalid：错误前缀与空后缀与旧命名判错名
ok 4 - invalid：按命令名接受并拒绝入口名前缀
ok 5 - invalid：清单无_bin_时分区内测试文件判错名
````

- 2026-12-21T19:02:09.840Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261214-003 · 2378057199830c8595035e0e13dbbfd58dcba440 · `node --test --test-name-pattern ^(?:invalid：根分区与子目录错名文件逐个报告|invalid：错误前缀与空后缀判错名)$ scripts/tests/export/no-missing-config-tests-naming-test.mjs` · 通过（退出码 0）

````text
ok 1 - invalid：根分区与子目录错名文件逐个报告
ok 2 - invalid：错误前缀与空后缀判错名
````

- 2026-12-21T19:02:09.994Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261214-003 · 2378057199830c8595035e0e13dbbfd58dcba440 · `node --test --test-name-pattern ^(?:invalid：根分区与子目录错名文件逐个报告|invalid：错误前缀与空后缀与旧命名判错名)$ scripts/tests/export/no-missing-exports-tests-naming-test.mjs` · 通过（退出码 0）

````text
ok 1 - invalid：根分区与子目录错名文件逐个报告
ok 2 - invalid：错误前缀与空后缀与旧命名判错名
````


## 合回后复验

- 2026-12-21T19:02:11.191Z · /Users/adichou/Documents/src/atb-eslint-plugin · 85b2441c0ceec455f0425405656328434ae71b42 · `npm install` · 通过（退出码 0）

- 2026-12-21T19:02:11.679Z · /Users/adichou/Documents/src/atb-eslint-plugin · 85b2441c0ceec455f0425405656328434ae71b42 · `node --test --test-name-pattern ^(?:valid：每个 bin 命令都有实际调用用例放行|valid：经实际调用的_helper_驱动入口放行|valid：testDir_定制候选目录|invalid：命名缺后缀段不计入覆盖|valid：string_bin_形态按包名认定命令|valid：多个命令共用同一入口由同一批用例覆盖|invalid：文件名不匹配入口不计入覆盖|invalid：只读清单或提到命令名不算覆盖|invalid：调用其他命令不算覆盖|invalid：缺少用例的命令被点名|invalid：候选静态分析失败明确报错)$ scripts/tests/export/no-missing-bin-tests-core-test.mjs` · 通过（退出码 0）

````text
ok 1 - valid：每个 bin 命令都有实际调用用例放行
ok 2 - valid：经实际调用的_helper_驱动入口放行
ok 3 - valid：多个命令共用同一入口由同一批用例覆盖
ok 4 - valid：string_bin_形态按包名认定命令
ok 5 - valid：testDir_定制候选目录
ok 6 - invalid：缺少用例的命令被点名
ok 7 - invalid：只读清单或提到命令名不算覆盖
ok 8 - invalid：调用其他命令不算覆盖
ok 9 - invalid：文件名不匹配入口不计入覆盖
ok 10 - invalid：命名缺后缀段不计入覆盖
ok 11 - invalid：候选静态分析失败明确报错
````

- 2026-12-21T19:02:11.888Z · /Users/adichou/Documents/src/atb-eslint-plugin · 85b2441c0ceec455f0425405656328434ae71b42 · `node --test --test-name-pattern ^(?:valid：双配置守护齐放行|valid：约定名在 config 分区内深层递归定位|valid：packageJsonPath 定制守护名|invalid：config 目录之外的同名守护文件不算|invalid：缺守护测试文件报告|invalid：无真实读取报告|invalid：有读取无断言报告|invalid：断言不含关键字段报告)$ scripts/tests/export/no-missing-config-tests-core-test.mjs` · 通过（退出码 0）

````text
ok 1 - valid：双配置守护齐放行
ok 2 - valid：约定名在 config 分区内深层递归定位
ok 3 - valid：packageJsonPath 定制守护名
ok 4 - invalid：config 目录之外的同名守护文件不算
ok 5 - invalid：缺守护测试文件报告
ok 6 - invalid：无真实读取报告
ok 7 - invalid：有读取无断言报告
ok 8 - invalid：断言不含关键字段报告
````

- 2026-12-21T19:02:12.070Z · /Users/adichou/Documents/src/atb-eslint-plugin · 85b2441c0ceec455f0425405656328434ae71b42 · `node --test --test-name-pattern ^(?:valid：显式入口全部公开方法有用例放行|valid：通配入口逐文件覆盖放行|valid：同一入口按后缀拆分联合覆盖放行|valid：经实际调用的辅助函数间接调用放行|valid：重导出与条件导出与 CJS 入口放行|valid：export 分区内深层定位放行|invalid：缺后缀命名不算|invalid：文件名未按入口命名不算|invalid：部分方法有用例报告其余方法|invalid：通配入口新增方法缺用例报告|invalid：公开类方法部分覆盖报告|invalid：未知展开成员提示)$ scripts/tests/export/no-missing-exports-tests-core-test.mjs` · 通过（退出码 0）

````text
ok 1 - valid：显式入口全部公开方法有用例放行
ok 2 - valid：通配入口逐文件覆盖放行
ok 3 - invalid：部分方法有用例报告其余方法
ok 4 - invalid：通配入口新增方法缺用例报告
ok 5 - valid：经实际调用的辅助函数间接调用放行
ok 6 - valid：重导出与条件导出与 CJS 入口放行
ok 7 - invalid：公开类方法部分覆盖报告
ok 8 - valid：同一入口按后缀拆分联合覆盖放行
ok 9 - invalid：文件名未按入口命名不算
ok 10 - invalid：缺后缀命名不算
ok 11 - valid：export 分区内深层定位放行
ok 12 - invalid：未知展开成员提示
````

- 2026-12-21T19:02:12.245Z · /Users/adichou/Documents/src/atb-eslint-plugin · 85b2441c0ceec455f0425405656328434ae71b42 · `node --test --test-name-pattern ^(?:invalid：根分区与子目录错名文件逐个报告|invalid：子目录文件改合规名后命名诊断消失|invalid：错误前缀与空后缀与旧命名判错名|invalid：按命令名接受并拒绝入口名前缀|invalid：清单无_bin_时分区内测试文件判错名)$ scripts/tests/export/no-missing-bin-tests-naming-test.mjs` · 通过（退出码 0）

````text
ok 1 - invalid：根分区与子目录错名文件逐个报告
ok 2 - invalid：子目录文件改合规名后命名诊断消失
ok 3 - invalid：错误前缀与空后缀与旧命名判错名
ok 4 - invalid：按命令名接受并拒绝入口名前缀
ok 5 - invalid：清单无_bin_时分区内测试文件判错名
````

- 2026-12-21T19:02:12.406Z · /Users/adichou/Documents/src/atb-eslint-plugin · 85b2441c0ceec455f0425405656328434ae71b42 · `node --test --test-name-pattern ^(?:invalid：根分区与子目录错名文件逐个报告|invalid：错误前缀与空后缀判错名)$ scripts/tests/export/no-missing-config-tests-naming-test.mjs` · 通过（退出码 0）

````text
ok 1 - invalid：根分区与子目录错名文件逐个报告
ok 2 - invalid：错误前缀与空后缀判错名
````

- 2026-12-21T19:02:12.564Z · /Users/adichou/Documents/src/atb-eslint-plugin · 85b2441c0ceec455f0425405656328434ae71b42 · `node --test --test-name-pattern ^(?:invalid：根分区与子目录错名文件逐个报告|invalid：错误前缀与空后缀与旧命名判错名)$ scripts/tests/export/no-missing-exports-tests-naming-test.mjs` · 通过（退出码 0）

````text
ok 1 - invalid：根分区与子目录错名文件逐个报告
ok 2 - invalid：错误前缀与空后缀与旧命名判错名
````


完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/REQ-20261214-003/1797879725125-e19aeac8`。
