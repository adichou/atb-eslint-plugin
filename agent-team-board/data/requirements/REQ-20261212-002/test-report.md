# 测试报告 — REQ-20261212-002 检查 npm 包的每个 bin 命令是否有测试用例

- 时间：2026-12-12T16:33:03.488Z
- 执行者：batch-worker-REQ-20261213
- 测试框架：node:test + ESLint Linter.verify

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261212-002
- 上报时工作区 HEAD：cd812689dd45f32f7c9564c5e06fbe157ccbf359

新增 atb/no-missing-bin-tests：从真实清单 bin 逐命令核对 testDir/bin 分区内命名匹配（<入口名>-<后缀>-tests.mjs）且实际驱动入口的用例，锚定根配置接线工厂；入口规则与互导规则识别 -tests.mjs 新命名（互导禁令限 testDir 内目标）。覆盖按入口文件认定，共用入口由同一批用例覆盖。本单 18 例全绿，回归 314 例全绿，eslint --max-warnings 0 通过

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-14T11:13:38.380Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261212-002 · 245caccca116d72c2e65eb01e626f682f2ff63a5 · `npm run lint` · 通过（退出码 0）
- 2026-12-14T11:13:41.201Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261212-002 · 245caccca116d72c2e65eb01e626f682f2ff63a5 · `node --test --test-name-pattern ^(?:valid：未声明_bin_的清单不报|valid：入口文件缺失的命令不设要求|valid：每个 bin 命令都有实际调用用例放行|valid：经实际调用的_helper_驱动入口放行|valid：多个命令共用同一入口由同一批用例覆盖|valid：string_bin_形态按包名认定命令|valid：testDir_定制候选目录|invalid：只读清单或提到命令名不算覆盖|invalid：调用其他命令不算覆盖|invalid：文件名不匹配入口不计入覆盖|invalid：命名缺后缀段不计入覆盖|invalid：缺少用例的命令被点名|invalid：候选静态分析失败明确报错|invalid：绝对路径_testDir_抛错|valid：锚点外文件不受检|invalid：新命名_bin_测试无入口被逐例检出|valid：非约定命名文件不受逐例检查|invalid：测试互导新命名测试文件被禁)$ scripts/tests/export/no-missing-bin-tests.test.mjs` · 通过（退出码 0）

````text
ok 1 - valid：每个 bin 命令都有实际调用用例放行
ok 2 - valid：经实际调用的_helper_驱动入口放行
ok 3 - valid：多个命令共用同一入口由同一批用例覆盖
ok 4 - valid：string_bin_形态按包名认定命令
ok 5 - valid：未声明_bin_的清单不报
ok 6 - valid：入口文件缺失的命令不设要求
ok 7 - valid：锚点外文件不受检
ok 8 - valid：testDir_定制候选目录
ok 9 - invalid：缺少用例的命令被点名
ok 10 - invalid：只读清单或提到命令名不算覆盖
ok 11 - invalid：调用其他命令不算覆盖
ok 12 - invalid：文件名不匹配入口不计入覆盖
ok 13 - invalid：命名缺后缀段不计入覆盖
ok 14 - invalid：候选静态分析失败明确报错
ok 15 - invalid：绝对路径_testDir_抛错
ok 16 - invalid：新命名_bin_测试无入口被逐例检出
ok 17 - valid：非约定命名文件不受逐例检查
ok 18 - invalid：测试互导新命名测试文件被禁
````


## 合回后复验

依赖清单和锁文件无变更，无需安装。

- 2026-12-14T11:13:41.580Z · /Users/adichou/Documents/src/atb-eslint-plugin · 520da52fb8d6c90fbafad3347296e2a57fac17bf · `node --test --test-name-pattern ^(?:valid：未声明_bin_的清单不报|valid：入口文件缺失的命令不设要求|valid：每个 bin 命令都有实际调用用例放行|valid：经实际调用的_helper_驱动入口放行|valid：多个命令共用同一入口由同一批用例覆盖|valid：string_bin_形态按包名认定命令|valid：testDir_定制候选目录|invalid：只读清单或提到命令名不算覆盖|invalid：调用其他命令不算覆盖|invalid：文件名不匹配入口不计入覆盖|invalid：命名缺后缀段不计入覆盖|invalid：缺少用例的命令被点名|invalid：候选静态分析失败明确报错|invalid：绝对路径_testDir_抛错|valid：锚点外文件不受检|invalid：新命名_bin_测试无入口被逐例检出|valid：非约定命名文件不受逐例检查|invalid：测试互导新命名测试文件被禁)$ scripts/tests/export/no-missing-bin-tests.test.mjs` · 通过（退出码 0）

````text
ok 1 - valid：每个 bin 命令都有实际调用用例放行
ok 2 - valid：经实际调用的_helper_驱动入口放行
ok 3 - valid：多个命令共用同一入口由同一批用例覆盖
ok 4 - valid：string_bin_形态按包名认定命令
ok 5 - valid：未声明_bin_的清单不报
ok 6 - valid：入口文件缺失的命令不设要求
ok 7 - valid：锚点外文件不受检
ok 8 - valid：testDir_定制候选目录
ok 9 - invalid：缺少用例的命令被点名
ok 10 - invalid：只读清单或提到命令名不算覆盖
ok 11 - invalid：调用其他命令不算覆盖
ok 12 - invalid：文件名不匹配入口不计入覆盖
ok 13 - invalid：命名缺后缀段不计入覆盖
ok 14 - invalid：候选静态分析失败明确报错
ok 15 - invalid：绝对路径_testDir_抛错
ok 16 - invalid：新命名_bin_测试无入口被逐例检出
ok 17 - valid：非约定命名文件不受逐例检查
ok 18 - invalid：测试互导新命名测试文件被禁
````


完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/REQ-20261212-002/1797246818318-9527907c`。
