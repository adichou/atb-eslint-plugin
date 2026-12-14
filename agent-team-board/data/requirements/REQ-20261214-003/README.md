# REQ-20261214-003 no-missing-bin-tests 接受按命令名启动、<前缀>-<单号>.test.mjs 命名的 bin 用例

- 状态：submitted（待人工接受）
- 创建：2026-12-14T13:17:13.187Z

## 描述

1.2.0 新增的 atb/no-missing-bin-tests 要求 bin 入口的用例命名为 <入口名>-<后缀>-tests.mjs（如 atb-help-tests.mjs），并经静态调用图确认用例直接或经 helper 调用入口文件。agent-team-board（ATB）源仓库按它自己的既有约定写 bin 用例，升级到 1.2.0 后 npm run lint 恒报错，npm test 也被 pretest 挡住，目前只能在 eslint.config.mjs 里把该规则关掉。

对不上的两点：
1. 命名：ATB 的 bin 用例在 scripts/tests/bin 下递归分目录，命名为 <前缀>-<单号小写>.test.mjs（如 cli-bin-req-20261116-001.test.mjs），共 98 个；npm test 与 test:coverage 只发现 *.test.mjs，-tests.mjs 后缀的文件不会被跑到。-tests.mjs 命名在 ATB 里与测试发现范围冲突。
2. 启动方式：ATB 的 bin 用例经安装后的命令名启动（spawn('atb', argv)），不直接引用入口文件 bin/atb；规则把无法归因到入口的宿主工具调用判为不算覆盖，而这正是通过 npm 安装交付的命令最真实的调用方式。

期望：
- 规则能经配置接受另一种命名口径：<testDir>/bin 下、文件名以 .test.mjs 结尾即算候选，或让命名模板可配置。
- 规则能经配置接受「按 package.json bin 里声明的命令名启动」算作对该入口的覆盖（例如 hooksDir / uiTest 之外增加 binCommand 之类的接线，或从 package.json 的 bin 键名认定命令名）。
- 两种口径都不满足时仍按现状报错，不降低默认严格度。

不在范围：
- 不改 ATB 仓库的测试命名与 npm test 通配。
- ATB 恢复启用该规则由 ATB 侧在本单发布并升级依赖后另行处理。

验收标准：
- 配置为接受 <前缀>-<单号>.test.mjs 命名与按命令名启动后，对 ATB 源仓库的目录结构，bin 命令 atb 不再报 no-missing-bin-tests。
- 默认配置行为不变：仍只认 <入口名>-<后缀>-tests.mjs，未配置时不把命令名启动算作覆盖。
- 新增口径有红灯用例覆盖，npm run lint 与 npm test 通过。

## 验收标准

- [ ] （待补充）
