# 设计 — REQ-20261217-003 界面按钮点击后必须有结果断言的测试规则

> 由 Agent 在 /dev 开发前补充，人可随时批注。

## 背景

## 实施记录（2026-12-21 复验轮）

实现与用例均来自上一开发轮（worker-3）的工作区现场，本轮不重做、不回退：

- 规则实现 `scripts/rules/no-unasserted-page-click-in-test.mjs`、测试 `scripts/tests/export/no-unasserted-page-click-in-test.test.mjs`（SC-01～SC-13）与 `scripts/plugin.mjs`、`scripts/config.mjs` 接线，均在系统停放提交（56bf2aa / beedbb6 / 6120001）里随工作分支保留。
- 中文 README 规则行已随工作分支提交（beedbb6）；本轮发现英文 README_en.md 规则表漏配英文行，按仓库「使用方文档每种语言各一份、成对同步」惯例补齐，并持本单认领锁按根文档通道提交（47217ae，pathspec 仅 README_en.md）。
- 认领时工作区无未终结合并（MERGE_HEAD 为空）、无合并冲突，dev（e4f42fe）已完整同步进工作分支。
- 重跑验证：`npm run lint` 与本单关联用例（本规则测试文件 SC-01～SC-13，另覆盖受接线影响的护栏 config.test.mjs、config-typescript-tests.mjs、config/package.test.mjs），结果见 test-report.md。

## 方案

（技术选型、接口设计、影响面）

**开源选型（REQ-20260909-015）**：动手自研前先评估是否有成熟、维护中的开源库，优先复用——以依赖方式引入
（Node/Web 项目走 npm，Apple 平台走 SPM / CocoaPods），禁止复制开源库源码进项目仓库；仅当库无包分发渠道
且确需使用时才允许 vendor（内嵌源码），须在 licenses.md 标注复制范围与原因。License 只用开源友好白名单：
MIT / Apache-2.0 / BSD-2-Clause / BSD-3-Clause / ISC / 0BSD / Unlicense；GPL / LGPL / AGPL / SSPL 等
强传染许可及 License 不明的库禁止引入。自研须写明理由（三选一）：引用了哪些库 / 无合适库的原因 /
引入成本高于自研的原因。引入开源库须在条目目录维护 licenses.md（库名 / 版本 / 引入方式 / License / 仓库地址），
未使用开源库的条目不创建该文件。

## 风险与边界
