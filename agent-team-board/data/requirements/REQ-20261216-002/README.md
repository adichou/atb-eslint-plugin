# REQ-20261216-002 默认模块黑名单加入 playwright，并移除 no-unmanaged-js 规则 zcode-new-req

- 状态：submitted（待人工接受）
- 创建：2026-12-16T10:03:52.550Z

## 描述

配置工厂的默认 deniedModules 追加 playwright，直接加载该包或其子路径时由 atb/no-blacklist-module-imports 报错；仅 litenvi 内置的 scripts/lite-browser.mjs 浏览器门面可加载 playwright（随 litenvi 模块例外登记，不向消费项目开放配置入口）。同时移除 atb/no-unmanaged-js 规则及其具名导出 unmanagedJs：该规则在当前工厂模型下恒真（管辖面即项目全域），工厂早已不再接线，保留只会误导手动启用。曾手动启用该规则的项目须删除对应规则配置。

## 验收标准

- [ ] （待补充）
