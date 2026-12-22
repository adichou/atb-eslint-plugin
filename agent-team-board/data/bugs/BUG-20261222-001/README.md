# BUG-20261222-001 no-missing-exports-tests 在入口无合规覆盖文件时崩溃：covered.readNames 为 undefined

- 状态：submitted（待人工接受）
- 归属：独立 Bug（引入来源见 design.md）
- 创建：2026-12-22T10:14:49.879Z

## 现象

REQ-20261222-002 合入（1a3a3ba）后，scripts/rules/no-missing-exports-tests.mjs 在 covering.length === 0 分支构造的 covered 只有 nodes、names 两个集合，没有 readNames；遍历 requirements 时对只读成员执行 covered.readNames.has(requirement.name) 即抛 TypeError: Cannot read properties of undefined (reading 'has')。触发条件：某 exports 入口在 export 分区没有任何统一命名的覆盖文件（例如使用方尚未迁移旧命名、全部判错名）。下游 litenvi-node dev 实测：eslint . 退出码 2，整仓 lint 无法运行。本仓自身已全部迁移新命名，既有 1539 例未覆盖该路径。

## 复现步骤

1.

## 期望行为
