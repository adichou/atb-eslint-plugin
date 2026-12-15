# REQ-20261215-004 仓库扫描规则与测试命名约定支持 TypeScript

- 状态：submitted（待人工接受）
- 创建：2026-12-15T02:04:41.298Z

## 描述

背景：工厂接入 TS 解析器后，仍有一批规则看不到 TS 文件：exports-test-analysis、test-entry-analysis、config-test-analysis 三个分析库绕过 ESLint 解析器、直接用 Espree 读源码，遇到 .ts 会解析失败或被跳过；-tests.mjs、.test.mjs、eslint.config.mjs 这些文件名尾巴在多处写死。结果是 bin 覆盖、导出覆盖、配置守护、死导出、未声明依赖等规则对 TS 项目形同虚设。

目标（分两步中的第二步，依赖「工厂接入 TypeScript」那一条）：让扫描仓库的规则和命名约定同样识别 TS 文件。

验收标准
1. 三个分析库能解析 .ts / .tsx / .mts / .cts（扩展名集合在 design.md 定），解析器与工厂给文件用的保持一致。
2. 测试文件命名约定扩展出 TS 变体（如 -tests.ts、.test.ts），ESLint 配置入口支持 eslint.config.ts；各约定只在一处定义，不在多个文件里重复写尾巴。
3. no-missing-bin-tests、no-missing-exports-tests、no-missing-config-tests、no-unused-exports、no-unused-runtime-dependencies-in-package、no-undeclared-dependencies-imports、no-import-cycles 逐条补 TS 项目夹具用例，确认能找出 TS 文件里的违规。
4. 与 REQ-20261214-003（统一 bin、config、export 分区的测试命名与递归校验）的最终命名口径保持一致，两条需求谁先做由后做的对齐。
5. README 的仓库布局契约同步更新。

待分析阶段决定：TS 特有的导入与导出形态（import type、export =、命名空间、重导出）在死导出与覆盖判定里怎么算。

## 验收标准

- [ ] （待补充）
