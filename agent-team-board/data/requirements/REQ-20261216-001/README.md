# REQ-20261216-001 在 createConfig 中统一启用 bin 与 exports 测试覆盖检查

- 状态：submitted（待人工接受）
- 创建：2026-12-16T01:34:14.026Z

## 描述

在公开配置工厂 `createConfig()` 中统一将 `atb/no-missing-bin-tests` 和 `atb/no-missing-exports-tests` 接到根 ESLint 配置文件，两条规则均为 `error`。沿用已有 bin 接线，补齐 exports 接线，并从工厂透传相关目录和清单选项。

按 REQ-20261214-003 落地后的规范迁移本仓关联测试、补足实际调用证据并维护测试发现和路径引用。本仓也直接使用工厂配置。验收用真实 ESLint 验证仅调用 `createConfig()` 即能触发两条规则，并确认本仓 lint 与关联测试通过。

## 验收标准

- [ ] （待补充）
