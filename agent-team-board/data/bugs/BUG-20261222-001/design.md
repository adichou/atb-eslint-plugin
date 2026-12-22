# 设计 — BUG-20261222-001 no-missing-exports-tests 在入口无合规覆盖文件时崩溃：covered.readNames 为 undefined

> 由 Agent 在 /dev 开发前补充，人可随时批注。

## 引入来源（源单）

- 引入来源：REQ-20261222-002（exports 守护遗留三缺口；合入提交 `1a3a3ba`，状态 merged）

该单的 SPEC-02「访问器与只读属性的读取计入证据」在 `i_invocationEvidence` 的返回值上新增了 `readNames` 集合，并在规则里新增一行判定 `requirement.readable && covered.readNames.has(requirement.name)`。规则里「入口没有合规覆盖文件」的分支（`covering.length === 0`）是就地手写的 `{ nodes: new Set(), names: new Set(), exhausted: false }`，没有随 `i_invocationEvidence` 的返回形状同步补 `readNames`。

该单的全量测试 1539 例没有覆盖到这条分支：本仓自身的覆盖测试已全部迁移到统一命名，不存在「入口零合规覆盖」的入口。

## 根因分析

`scripts/rules/no-missing-exports-tests.mjs`：`covering.length === 0` 时 `covered` 为手写对象，缺 `readNames`；遍历 `requirements` 时对 `requirement.readable` 为真的成员读 `covered.readNames.has`，`readNames` 为 `undefined`，抛 TypeError。

同一调用链的其他使用点：`i_invocationEvidence` 的正常返回路径包含 `readNames`，只有这一处手写对象遗漏；本仓内没有第二处手写该形状。

## 方案

**开源选型（REQ-20260909-015）**：动手自研前先评估是否有成熟、维护中的开源库，优先复用——以依赖方式引入
（Node/Web 项目走 npm，Apple 平台走 SPM / CocoaPods），禁止复制开源库源码进项目仓库；仅当库无包分发渠道
且确需使用时才允许 vendor（内嵌源码），须在 licenses.md 标注复制范围与原因。License 只用开源友好白名单：
MIT / Apache-2.0 / BSD-2-Clause / BSD-3-Clause / ISC / 0BSD / Unlicense；GPL / LGPL / AGPL / SSPL 等
强传染许可及 License 不明的库禁止引入。自研须写明理由（三选一）：引用了哪些库 / 无合适库的原因 /
引入成本高于自研的原因。引入开源库须在条目目录维护 licenses.md（库名 / 版本 / 引入方式 / License / 仓库地址），
未使用开源库的条目不创建该文件。

## 风险与边界
