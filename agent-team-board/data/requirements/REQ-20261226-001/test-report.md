# 测试报告 — REQ-20261226-001 1.4.0 发布检查第 1 次

- 时间：2026-12-26T01:54:47.806Z
- 执行者：dev-1
- 测试框架：node:test + ESLint 9 flat config

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261226-001
- 上报时工作区 HEAD：969129d10f33a9afe0629a25f7b6cf204c1c6781

1.4.0 第 1 次发布检查：package.json 与 package-lock.json 三处版本写回 1.4.0；双语 CHANGELOG 未发布段落为 1.4.0 段并覆盖 17 个可见变化条目，1.3.0 段与 v1.3.0 标签逐字一致；README/GUIDE/FEATURES/API-export 双语同步到 1.4.0（本轮补改 README 开篇未发布标题）；LICENSE 保持单一；三个版本耦合守护用例修订到 1.4.0 并补录登记。lint 0 错误 0 警告，package-fields 守护 12 项全过；未跑全量测试，翻译人工复核与 npm 发布未执行。

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

### 本次检查明细（开发补充）

本次是 1.4.0 的第 1 次发布检查（版本计划 BLD-20261226-001），在条目工作区内执行。

实际命令（工作区根目录）：`npm run lint`（`eslint . --max-warnings 0`，项目真实 eslint.config.mjs）退出码 0，0 错误 0 警告；`node --test scripts/tests/config/package-fields.test.mjs` 退出码 0，12 项全部通过。上一轮因限流中断，工作区停放的版本写回、文档修正与守护用例修订经核对后全部复用；本轮新增改动为 README 双语开篇标题「未发布」改为 1.4.0、design.md 核对记录同步、test-cases.md 补录三个用例的引用块。

变更清单逐项结论（SPEC-02）：

- 配置文件 2 项：`eslint.config.mjs`、`package.json` 均真实存在。
- 对外接口文件 17 项：`scripts/config.mjs`、`scripts/plugin.mjs` 与 README 附录列出的 15 个规则文件全部真实存在；`package.json` 的 `exports` 四条声明可达，实际加载插件入口与工厂入口成功，注册面 38 条规则与 API-export 计数一致；本包无 bin 声明。
- 产品使用文档 14 项：12 份修改的双语文档都在，`LICENSE.md` 与 `LICENSE_en.md` 已删除。

版本写回（SPEC-01）：`package.json` 顶层 version、`package-lock.json` 顶层 version 与 `packages[""].version` 三处为 1.4.0，锁文件依赖版本字段无变化。

发布文档结论（SPEC-03）：README、GUIDE、FEATURES 双语的「工厂默认启用（1.3.0 起）」改为 1.4.0 起；CHANGELOG 双语「未发布」段落为 1.4.0 段，17 个可见变化条目编号在两种语言中都出现（逐个检索无缺漏），误记进 1.3.0 段的 REQ-20261216-001、REQ-20261215-001 移回 1.4.0 段，1.3.0 段与 `v1.3.0` 标签文本逐字一致；API-export 双语补入两条具名导出（36 → 38）；AGENTS、DESIGN 双语无需再改。其余 4 个条目本版无新增可见变化，理由见 design.md「发布核对记录」。

许可证（SPEC-04）：根目录只有无扩展名 `LICENSE` 且正文未改动，files 含 `LICENSE` 且可达，相关守护用例通过。结论留痕（SPEC-05）：design.md「发布核对记录」含第 1 次检查、版本计划、17 个条目与各文档结论，守护用例通过。SPEC-06、SPEC-07 本次未触发。

未验证：全量测试未运行（只跑 lint 与本单关联用例）；翻译质量与「文档与翻译」人工复核未执行；`npm publish` 与发布包内容未实际验证；规则文件的描述准确性只核对了路径可达与入口可加载，规则级比对沿用各条目自身的检查结论。阻塞项：无。

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-26T05:09:16.656Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261226-001 · 969129d10f33a9afe0629a25f7b6cf204c1c6781 · `npm run lint` · 通过（退出码 0）

## 合回后复验

- 2026-12-26T05:09:25.001Z · /Users/adichou/Documents/src/atb-eslint-plugin · 23607f8fa71faf9df4c0bd0b9cc1ab4a1965727e · `npm install` · 通过（退出码 0）

关联用例尚未运行。

完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/REQ-20261226-001/1798261756593-4d6a9750`。
