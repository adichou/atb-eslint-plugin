# REQ-20261216-002 默认模块黑名单加入 playwright，并移除 no-unmanaged-js 规则 zcode-new-req

- 状态：submitted（待人工接受）
- 创建：2026-12-16T10:03:52.550Z

## 描述

把 `playwright` 加进 `atb/no-blacklist-module-imports` 规则内部的固定环境组，和 `node:fs`、`node:child_process` 等原生模块同级：任何项目、任何配置下直接加载该包或其子路径都报错，调用方传 `deniedModules`（包括空数组）都关不掉。唯一例外是 litenvi 内置的浏览器门面 `scripts/lite-browser.mjs`，随 litenvi 模块例外登记，不向消费项目开放配置入口。

配置工厂 `createConfig()` 的默认 `deniedModules` 不再追加 `playwright`，保持原有五个原生模块的缺省值不变。

同时移除 `atb/no-unmanaged-js` 规则及其具名导出 `unmanagedJs`：该规则在当前工厂模型下恒真（管辖面即项目全域），工厂早已不再接线，保留只会误导手动启用。曾手动启用该规则的项目须删除对应规则配置。

## 验收标准

- [ ] 仅调用 `createConfig()` 时，`atb/no-blacklist-module-imports` 的默认 `deniedModules` 仍为 `['node:fs', 'node:http', 'node:https', 'node:child_process', 'node:process']`，不含 `playwright`。
- [ ] 普通项目的 JS/MJS/CJS 文件直接加载 `playwright` 或其子路径时，真实 ESLint 报出 `atb/no-blacklist-module-imports`（规则 ID 为 `deniedModule`，严重级别 `error`）。
- [ ] 调用方传入 `deniedModules: []` 或自定义列表时，`playwright` 仍然被拦，和 `node:fs` 表现一致。
- [ ] litenvi 内置门面 `scripts/lite-browser.mjs` 可以加载 `playwright`，不报错；litenvi 的其他内置文件（如 `scripts/lite-fs.mjs`）和普通项目中的同名 `scripts/lite-browser.mjs` 仍报错。
- [ ] 原生环境模块的既有检查结果不变；「不能用空黑名单关闭环境约束」的用例对 `playwright` 同样成立。
- [ ] 插件不再导出 `atb/no-unmanaged-js` 规则，具名导出 `unmanagedJs` 与规则文件一并移除；配置工厂的注释和接线不再提及该规则。
- [ ] README、API-export、FEATURES、CHANGELOG 的中英文版本同步更新：`deniedModules` 与黑名单规则的说明写明 `playwright` 属于不可关闭的固定组，规则清单与导出表删除 `no-unmanaged-js`，CHANGELOG「未发布」记入新增与移除。
- [ ] `npm test`（lint 与全部测试）通过。
