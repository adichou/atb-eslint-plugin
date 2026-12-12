# REQ-20261212-003 统一配置测试文件的命名规范

- 状态：submitted（待人工接受）
- 创建：2026-12-12T11:55:53.077Z

## 描述

## 背景与痛点

atb/no-missing-config-tests 目前按 package.test.mjs 和 eslint.config.test.mjs 等固定名称寻找测试。需要与公开导出和 bin 命令的测试采用同一格式。

## 规格

1. atb/no-missing-config-tests 在 <testDir>/config/ 内按 `<入口文件名去掉扩展名>-<后缀>-tests.mjs` 寻找对应配置的测试。例如 package.json 对应 package-manifest-tests.mjs，eslint.config.mjs 对应 eslint.config-rules-tests.mjs。同一入口可按后缀拆分测试文件。
2. 保留真实读取配置和断言字段的要求。同步调整 no-undeclared-entry-in-test 的 config 分区匹配、测试相关 ESLint 规则及 npm 测试发现，并迁移受影响的配置测试。
3. 与 REQ-20261212-001 的 atb/no-missing-exports-tests 和 REQ-20261212-002 的 atb/no-missing-bin-tests 使用相同命名格式。

## 验收标准

- 命名正确且读取与断言符合要求时通过。入口名或文件后缀不符合约定时，不能充当配置守护测试。
- 新命名的测试能被静态检查识别，也实际由 npm test 执行。

## 验收标准

- [ ] （待补充）
