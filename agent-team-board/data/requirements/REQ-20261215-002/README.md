# REQ-20261215-002 集中管理 ESLint 行内禁用指令

- 状态：submitted（待人工接受）
- 创建：2026-12-15T01:01:19.697Z

## 描述

参考 atb-swift-lint 的 no_unregistered_swiftlint_disable，在 atb-eslint-plugin 新增 atb/no-unregistered-eslint-disable，由配置工厂默认启用，统一审查受检 JS/TS 源码中的 ESLint 禁用注释。必要豁免必须在该规则的项目级配置中逐条登记。

验收标准

1. 未登记的 eslint-disable-line、eslint-disable-next-line 报错。整文件或范围禁用、未指定规则 ID 的禁用以及试图禁用本规则的指令一律报错。只分析真实注释，字符串中的示例不触发。
2. 白名单按项目相对路径、单个规则 ID 和去除缩进及指令注释后的完整目标源码行精确匹配。一个登记只允许匹配一次。多规则指令中的每个 ID 必须单独登记。源码或规则 ID 变动后须更新登记。
3. 通过真实 ESLint 验证未登记的指令不能隐藏违规，精确登记的单行豁免仍能生效，并覆盖指令试图屏蔽本规则、范围禁用、重复和过期登记。诊断标明位置与规则 ID。
4. 文档给出集中配置示例及手动接入方式。来源为 idiom-defense 预览页曾在 setPointerCapture 的 catch 上使用 eslint-disable-next-line 豁免 atb/no-silent-catch。

## 验收标准

- [ ] （待补充）
