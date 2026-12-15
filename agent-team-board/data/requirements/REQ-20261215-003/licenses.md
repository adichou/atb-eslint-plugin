# 开源许可登记 — REQ-20261215-003

本单按开源选型规则（REQ-20260909-015）以依赖方式引入的开源库清单，供人工核对。
License 均在白名单内（MIT / Apache-2.0），未 vendor 任何库源码。

| 库名 | 版本 | 引入方式 | License | 仓库地址 | 用途 |
| --- | --- | --- | --- | --- | --- |
| typescript-eslint | 8.55.0 | npm dependencies（运行时依赖，精确版本） | MIT | https://github.com/typescript-eslint/typescript-eslint | 配置工厂 TS 解析面的统一入口：取 `typescript-eslint` 默认导出的 parser 供 ts/tsx 规则块使用 |
| typescript | 5.9.3 | npm dependencies（运行时依赖，精确版本） | Apache-2.0 | https://github.com/Microsoft/TypeScript | typescript-eslint 的 peer 伴生依赖：解析器运行时经其内部导入消费 TS 编译器，本包代码无直接导入，清单自检按伴生认定放行 |

## 版本说明

- 选 8.55.0 而非更高版本的原因：自 visitor-keys 8.56.0 起，typescript-eslint 的依赖树引入
  `eslint-visitor-keys@5`（engines 要求 node ^20.19.0 || ^22.13.0 || >=24），与本包声明的
  Node ≥ 22.12 下限冲突；8.55.0 的依赖树（`eslint-visitor-keys@^4.2.1`，engines
  ^18.18.0 || ^20.9.0 || >=21.1.0）与现有下限兼容，实机 22.12.0 安装无 EBADENGINE 警告。
- 选 typescript 5.9.3 的原因：typescript-eslint 8.55.0 的 peer 范围为 `>=4.8.4 <6.0.0`，
  5.9.3 是该范围内的最新 5.x 稳定版；消费方（Cocos Creator 3.8）亦处于 TS 5.x 时代。
- 未启用类型感知解析（projectService/tsconfig）的结论与耗时对比见条目 design.md。
