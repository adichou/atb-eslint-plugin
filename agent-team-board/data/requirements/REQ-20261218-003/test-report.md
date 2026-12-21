# 测试报告 — REQ-20261218-003 在 package.json 显式声明 ATB 项目语言为 JS

- 时间：2026-12-21T01:57:01.409Z
- 执行者：atb-eslint-plugin-worker-1
- 测试框架：node:test

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261218-003
- 上报时工作区 HEAD：851729e61b9808801772c46f825daae6c943c081

dev 基线已满足全部规格，本单无源码改动（不为产出而改码），完成逐项复核：SPEC-01 根 package.json atb.language=js 在位；SPEC-02 开发提示侧经 atb loop prompt 复核按 JS/Node.js 路由（v2 模式；技术栈：Node.js；JS 项目规范节），npm test 仍按 .mjs 通配收集；SPEC-03 typescript 5.9.3 与 typescript-eslint 8.55.0 保留、测试入口未变。验证：工作区 npm ci 后 npm run lint → 0 错 0 警；scripts/tests/config/package.test.mjs 10 通过 0 失败；本单无关联红灯用例（0 条）。分析轮记录的 no-unused-runtime-dependencies lint 错误经复核 dev 基线无此错误，属工作区环境差异，已在 test-cases.md 更正。复核结果已写入 design.md 开发轮实施记录与 test-cases.md。

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

本单为「dev 已满足规格、无源码改动」的复核单（v2 模式），验证范围 = lint 静态扫描 + 本单关联用例（0 条红灯用例，无关联用例可跑）；以下是开发轮 run-20261221-040 实际执行的验证记录（均在条目工作区 /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261218-003，依赖先经 `npm ci` 重装）：

| 验证项 | 命令 | 结果 | 对应规格 |
| --- | --- | --- | --- |
| 声明在位 | 读工作区 package.json（`git diff dev -- package.json` 为空） | `"atb": {"language": "js", "envVars": ["ATB_DEBUG_CLEANUP"]}`，与规格一致 | SPEC-01 |
| 开发提示 JS 路由 | 项目根执行 `atb loop prompt` | 输出含「litenvi 引入判定：v2 模式；技术栈：Node.js」与「JS 项目规范」节，无 TypeScript 文件约定 | SPEC-02 |
| 测试收集面 | 读 package.json test 脚本 | `node --test "scripts/tests/**/*.test.mjs" "scripts/tests/**/*-tests.mjs"`，仍按 .mjs 通配收集 | SPEC-02 |
| 依赖保留 | 读 package.json dependencies 并与 dev 对比 | typescript 5.9.3、typescript-eslint 8.55.0 在 dependencies，与 dev 一致 | SPEC-03 |
| lint 静态扫描 | `npm run lint` | 0 错误 0 警告（退出码 0） | 验证合同 |
| 守护用例 | `node --test scripts/tests/config/package.test.mjs` | 10 通过 0 失败 | SPEC-03 佐证 |

已验证：以上 6 项全部通过。未验证：无。阻塞项：无。

补充说明（与 test-cases.md 更正一致）：分析轮曾在本工作区 lint 看到 `atb/no-unused-runtime-dependencies-in-package` 报 typescript 无导入；开发轮重装依赖后复核为 0 错，调度员在主仓 dev（240f3dc）复核同为 0 错——经复核 dev 基线无此错误，此前为工作区环境差异。

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-21T02:01:05.130Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261218-003 · 21fd078305f6fe16a83ca019dee416a16b966649 · `npm run lint` · 通过（退出码 0）

## 合回后复验

依赖清单和锁文件无变更，无需安装。

关联用例尚未运行。

完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/REQ-20261218-003/1797818465015-a3112725`。
