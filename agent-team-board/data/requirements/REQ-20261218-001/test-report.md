# 测试报告 — REQ-20261218-001 no-business-imports-in-lib：动态加载目标落在 lib 目录内时不报 unresolvedTarget

- 时间：2026-12-20T18:33:46.747Z
- 执行者：atb-eslint-plugin-REQ-20261218-001
- 测试框架：node

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261218-001
- 上报时工作区 HEAD：7256544787daeb284e65c5d51bed5125650a0123

实现库内动态加载放行判定（SPEC-01）：新增静态拼接前缀提取与基准锚点归一，解析基准可确定在 libDir 内且目标静态前缀为相对形态、解析后仍在库内时不报 unresolvedTarget（模板前缀 require、createRequire 别名拼接前缀、动态 import 模板前缀、库内静态前缀拼接基准四类）；SPEC-02～05 维持现状。关联用例 65 例全绿（SC-01～04 红灯转绿，护栏与既有 61 例零破坏），npm run lint 通过。

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-20T18:56:05.707Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261218-001 · 4da49b1c669abc7ac14eb262a3455bbb08f58261 · `npm run lint` · 通过（退出码 0）
- 2026-12-20T18:56:15.755Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261218-001 · 4da49b1c669abc7ac14eb262a3455bbb08f58261 · `node --test --test-name-pattern ^(?:SC-01 库内基准模板前缀的动态 require 放行|SC-02 库内基准拼接前缀的别名加载器放行|SC-03 库内基准模板前缀的动态 import 放行|SC-04 库内静态前缀拼接基准的加载器放行)$ scripts/tests/export/no-business-imports-in-lib.test.mjs` · 通过（退出码 0）

````text
ok 1 - SC-01 库内基准模板前缀的动态 require 放行
ok 2 - SC-02 库内基准拼接前缀的别名加载器放行
ok 3 - SC-03 库内基准模板前缀的动态 import 放行
ok 4 - SC-04 库内静态前缀拼接基准的加载器放行
````


## 合回后复验

依赖清单和锁文件无变更，无需安装。

- 2026-12-20T18:56:16.768Z · /Users/adichou/Documents/src/atb-eslint-plugin · 0a6d2f17b9185afff9ce17e52d64bff769ffa9d6 · `node --test --test-name-pattern ^(?:SC-01 库内基准模板前缀的动态 require 放行|SC-02 库内基准拼接前缀的别名加载器放行|SC-03 库内基准模板前缀的动态 import 放行|SC-04 库内静态前缀拼接基准的加载器放行)$ scripts/tests/export/no-business-imports-in-lib.test.mjs` · 通过（退出码 0）

````text
ok 1 - SC-01 库内基准模板前缀的动态 require 放行
ok 2 - SC-02 库内基准拼接前缀的别名加载器放行
ok 3 - SC-03 库内基准模板前缀的动态 import 放行
ok 4 - SC-04 库内静态前缀拼接基准的加载器放行
````


完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/REQ-20261218-001/1797792965595-8c2eb3e5`。
