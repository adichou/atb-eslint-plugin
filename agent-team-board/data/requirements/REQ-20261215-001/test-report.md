# 测试报告 — REQ-20261215-001 默认配置拦截宽松依赖版本范围并补齐回归测试

- 时间：2026-12-21T00:33:03.473Z
- 执行者：atb-eslint-plugin-worker-2
- 测试框架：node:test

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261215-001
- 上报时工作区 HEAD：6ade6336192b13e9a245117e34424dc840dcaf80

复用上一轮完整实现（未重做未回退），本轮解决认领同步 dev 的根文档冲突并终结合并：README/FEATURES 双语保留双方改动（dev 新增 no-undeclared-env-vars 行 + 本单范围政策改写），CHANGELOG 两单条目俱在；npm run lint 0错0警，config.test.mjs 55 例全绿（既有51例零改动，SC-01 caret/SC-02 tilde/SC-03 接线形态绿 + 1 护栏）；清单块以 ['error', { rangeType: 'pin' }] 接线 package-json/restrict-dependency-ranges，插件注册局限清单块

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-21T00:42:41.376Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261215-001 · a2547e64a0909801754c7a11db0b25a8576ed8e7 · `npm run lint` · 通过（退出码 0）
- 2026-12-21T00:42:46.428Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261215-001 · a2547e64a0909801754c7a11db0b25a8576ed8e7 · `node --test --test-name-pattern ^(?:invalid：清单 caret 范围命中范围政策|invalid：清单 tilde 范围命中范围政策|invalid：清单范围政策接线形态)$ scripts/tests/export/config.test.mjs` · 通过（退出码 0）

````text
ok 1 - invalid：清单 caret 范围命中范围政策
ok 2 - invalid：清单 tilde 范围命中范围政策
ok 3 - invalid：清单范围政策接线形态
````


## 合回后复验

依赖清单和锁文件无变更，无需安装。

- 2026-12-21T00:42:47.176Z · /Users/adichou/Documents/src/atb-eslint-plugin · 15ded1c94c1ff642c52e340b9d6bda0ba51a8cae · `node --test --test-name-pattern ^(?:invalid：清单 caret 范围命中范围政策|invalid：清单 tilde 范围命中范围政策|invalid：清单范围政策接线形态)$ scripts/tests/export/config.test.mjs` · 通过（退出码 0）

````text
ok 1 - invalid：清单 caret 范围命中范围政策
ok 2 - invalid：清单 tilde 范围命中范围政策
ok 3 - invalid：清单范围政策接线形态
````


完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/REQ-20261215-001/1797813761267-4767c3e3`。
