# 测试报告 — REQ-20261218-002 1.3.0 发布检查第 1 次

- 时间：2026-12-18T08:48:42.004Z
- 执行者：REQ-20261218-002
- 测试框架：node:test

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261218-002
- 上报时工作区 HEAD：0c2f4c6868fc6398b4556664a09221922a3fb586

BLD-20261218-001 第 1 次 1.3.0 发布检查；依据 REQ-20261211-001、REQ-20261215-003、REQ-20261215-004、REQ-20261217-001。包清单及锁文件统一为 1.3.0。README 中英文补浏览器入口示例；GUIDE、CHANGELOG、FEATURES 中英文已按版本核对；AGENTS 中英文沿用现有约定；DESIGN 中英文已补建；LICENSE 中英文核对 MIT 文本。逐份结论见 design.md「发布核对记录」。lint 与关联测试 7/7 通过；文档与翻译流程待审核。

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-18T09:04:51.667Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261218-002 · 65617f87a3d7d96179eb3b866c54b11f161b28e5 · `npm run lint` · 通过（退出码 0）
- 2026-12-18T09:04:57.089Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261218-002 · 65617f87a3d7d96179eb3b866c54b11f161b28e5 · `node --test --test-name-pattern ^(?:发行版本在包清单和锁文件中统一为 1\.3\.0|中英文 1\.3\.0 日志覆盖四个条目|发布核对记录包含计划、条目和文档结论|补齐的双语设计文档和许可证含发布关键字)$ scripts/tests/config/package.test.mjs` · 通过（退出码 0）

````text
ok 1 - 发行版本在包清单和锁文件中统一为 1.3.0
ok 2 - 中英文 1.3.0 日志覆盖四个条目
ok 3 - 发布核对记录包含计划、条目和文档结论
ok 4 - 补齐的双语设计文档和许可证含发布关键字
````


## 合回后复验

- 2026-12-18T09:04:57.475Z · /Users/adichou/Documents/src/atb-eslint-plugin · 87f09a7c56ff174cf5d6d62597a875328ab3b252 · `npm install` · 通过（退出码 0）

- 2026-12-18T09:04:58.256Z · /Users/adichou/Documents/src/atb-eslint-plugin · 87f09a7c56ff174cf5d6d62597a875328ab3b252 · `node --test --test-name-pattern ^(?:发行版本在包清单和锁文件中统一为 1\.3\.0|中英文 1\.3\.0 日志覆盖四个条目|发布核对记录包含计划、条目和文档结论|补齐的双语设计文档和许可证含发布关键字)$ scripts/tests/config/package.test.mjs` · 通过（退出码 0）

````text
ok 1 - 发行版本在包清单和锁文件中统一为 1.3.0
ok 2 - 中英文 1.3.0 日志覆盖四个条目
ok 3 - 发布核对记录包含计划、条目和文档结论
ok 4 - 补齐的双语设计文档和许可证含发布关键字
````


完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/REQ-20261218-002/1797584691596-1198bc40`。
