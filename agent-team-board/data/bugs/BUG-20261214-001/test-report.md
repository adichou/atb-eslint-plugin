# 测试报告 — BUG-20261214-001 npm 打包清单只含 README：GUIDE、FEATURES、CHANGELOG、API-export 及英文版不会进包，README 互链发布后失效

- 时间：2026-12-22T01:44:31.658Z
- 执行者：zcode-bug-pack-manifest
- 测试框架：node:test + eslint（npm run lint + npm test 全量）

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261214-001
- 上报时工作区 HEAD：0d1aeca02f66c3bdd893394e15a23302d39a07e1

引入来源：未定位（files 白名单初始提交即未含后续新增文档，排查与归因见 design.md）。EXPECT-01 已由 REQ-20261218-002（bbd13df）与 BUG-20261220-001（ebe8df8）落账，本轮核验：npm pack --dry-run 70 个文件，含 API-export/CHANGELOG/DESIGN/FEATURES/GUIDE/README 双语共 12 份文档与 LICENSE，包内互链逐个可达。EXPECT-02 按逐项列举方案补两道守护用例（test_release_doc_links_resolve_in_package、test_release_root_docs_all_listed），变异验证证明能检出漏列与断链（验证后已还原）。验证：lint 0 错误 0 警告，npm test 全量 1507/1507 通过。AGENTS 双语是否随包发布仍待人工确认，守护用例显式豁免。

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-22T02:49:23.223Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261214-001 · 0d1aeca02f66c3bdd893394e15a23302d39a07e1 · `npm run lint` · 通过（退出码 0）

## 合回后复验

依赖清单和锁文件无变更，无需安装。

关联用例尚未运行。

完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/BUG-20261214-001/1797907763163-40f7c5a4`。
