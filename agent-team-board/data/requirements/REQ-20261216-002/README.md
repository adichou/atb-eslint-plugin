# REQ-20261216-002 默认模块黑名单加入 playwright，并移除 no-unmanaged-js 规则 zcode-new-req

- 状态：submitted（待人工接受）
- 创建：2026-12-16T10:03:52.550Z

## 描述

把 `playwright` 加进 `atb/no-blacklist-module-imports` 规则内部的固定环境组，和 `node:fs`、`node:child_process` 等原生模块同级：任何项目、任何配置下直接加载该包或其子路径都报错，调用方传 `deniedModules`（包括空数组）都关不掉。唯一例外是 litenvi 内置的浏览器门面 `scripts/lite-browser.mjs`，随 litenvi 模块例外登记，不向消费项目开放配置入口。

配置工厂 `createConfig()` 的默认 `deniedModules` 不再追加 `playwright`，保持原有五个原生模块的缺省值不变。

同时移除 `atb/no-unmanaged-js` 规则及其具名导出 `unmanagedJs`。这一半已经完成：随提交 d334e6b（2026-12-16）合入 dev，规则文件、具名导出、工厂接线与文档清单均已移除，CHANGELOG 1.3.0「移除」已记录。本轮剩余工作只有 playwright 的归属位置迁移（见「痛点」）。

## 背景

- `atb/no-blacklist-module-imports` 是本插件的统一模块黑名单规则：规则内部固定一组原生环境模块（`node:fs`、`node:http`、`node:https`、`node:child_process`、`node:process` 等，经 `f_ENVIRONMENT` 构造），再拼上调用方经 `deniedModules` 传入的追加清单。设计意图是让接入项目统一走 `litenvi-node` 的门面，测试才能替换文件、网络、进程这些环境能力。
- litenvi-node 内置的浏览器门面 `scripts/lite-browser.mjs` 要真实加载 `playwright` 驱动页面，规则经内置模块例外登记（`scripts/lib/test-module-exceptions.mjs` 的 `f_LITENVI`）对它放行；例外按真实包身份认定（包名、exports 形态都要对上），同名文件借用无效。
- 本单的第一版实现（提交 d334e6b）把 `playwright` 放进了工厂 `createConfig()` 的默认 `deniedModules` 末尾——拦截效果有了，但归属位置不对：它仍是一份「调用方清单」，不是规则内部的固定约束。

## 痛点

`playwright` 挂在工厂默认 `deniedModules` 里，调用方一旦显式传了 `deniedModules` 参数，工厂默认值整体被覆盖——哪怕调用方只想追加一个自己的包名、或者传空数组表示「只留原生组」，`playwright` 的拦截都随之静默消失。「不能用空黑名单关闭环境约束」对原生模块早已成立（既有用例专门守护），对 `playwright` 却不成立：环境约束被一个配置参数关掉，正是黑名单规则要堵的口子。浏览器直接驱动能力（页面加载、真实点击）没有 lite 门面可绕，各项目的禁用口径应当与原生模块一致、不可协商。

## 规格

1. **固定环境组加入 playwright**：`atb/no-blacklist-module-imports` 把 `playwright` 列入规则内部固定禁令集合，与原生环境模块同级构造。任何项目、任何规则选项下，受管代码直接加载 `playwright` 都报错：规则 ID `atb/no-blacklist-module-imports`，严重级别 `error`，messageId `deniedModule`。调用方传 `deniedModules: []` 或传不含 `playwright` 的自定义清单都关不掉。
2. **子路径连带**：`playwright/chromium` 等子路径按 `playwright` 前缀连带拦截（口径与既有黑名单条目的子路径规则一致）。
3. **加载通道覆盖**：规则的既有识别形态全部适用——静态 `import`、再导出（`export ... from`）、动态 `import()`、`require`（含别名、`module.require`、`createRequire` 产物）、`process.getBuiltinModule`。目标静态解析为 `playwright` 时按固定组拦（不降级为 `unknownBuiltin`）。用例专项覆盖静态导入、`require`、`getBuiltinModule` 三类通道；其余通道由固定组在规则内部生效的同一条路径保证（见设计）。
4. **唯一例外**：litenvi-node 内置浏览器门面 `scripts/lite-browser.mjs` 可以加载 `playwright`，不报错（随 `f_LITENVI` 既有登记，无代码改动）。litenvi 的其他内置文件（如 `scripts/lite-fs.mjs`）与普通项目中的同名 `scripts/lite-browser.mjs` 仍报错。
5. **工厂缺省值回归**：`createConfig()` 缺省 `deniedModules` 恢复为五个原生模块 `['node:fs', 'node:http', 'node:https', 'node:child_process', 'node:process']`，不再追加 `playwright`；调用方传值只影响追加清单，固定组不受影响。
6. **既有行为不变**：原生环境模块的检查结果、规则选项 schema（仅 `deniedModules` 与 `browserDir`）、报错文案、`browserDir` 只豁免全局定时器检查不影响模块加载、「不能用空黑名单关闭环境约束」对原生模块的既有守护——全部保持。
7. **no-unmanaged-js 移除（已完成）**：规则文件、plugin 具名导出 `unmanagedJs`、工厂接线与文档提及已随 d334e6b 移除，本轮仅核对现状，无新改动。
8. **文档同步**：README（中英文）`deniedModules` 说明写明 `playwright` 属于固定环境组、不可经配置关闭；API-export、FEATURES（中英文）规则说明同步；CHANGELOG「未发布」记入本次行为变化（playwright 移入固定组、工厂缺省值回归、升级后自定义清单项目的迁移指引）。

## 界面展示

本单不涉及界面改动：变更对象是 lint 规则的模块禁令集合与配置工厂缺省值，没有界面布局、控件交互或状态反馈的任何调整，不需要 ui-demo.html 演示。README 与用例文本中的「页面」字样指 playwright 的浏览器页面驱动能力（本单把它列为被禁的加载目标），不是本单要改动的界面。

## 范围外

- litenvi-node 仓库自身不用改：例外登记已存在，固定组改动只在本插件。
- 接入项目的存量迁移不在本仓库做：升级插件后，传了自定义 `deniedModules` 的项目会开始报 `playwright` 违规，需在各自项目把浏览器驱动改走 `litenvi-node/lite-browser.mjs` 或调整清单（文档写明指引即可）。

## 验收标准

- [ ] 规则不传任何选项时，普通项目受管代码 `import 'playwright'` 报 `deniedModule`（规则 ID `atb/no-blacklist-module-imports`，严重级别 `error`）。
- [ ] 调用方传 `deniedModules: []` 时 `playwright` 与 `playwright/chromium` 仍被拦；传不含 `playwright` 的自定义清单（如 `['blocked']`）同样仍被拦。
- [ ] `require('playwright')` 与 `process.getBuiltinModule('playwright')` 在空黑名单下各报一条 `deniedModule`，不降级为 `unknownBuiltin`。
- [ ] litenvi 身份的 `scripts/lite-browser.mjs` 导入 `playwright` 不报错；litenvi 身份的 `scripts/lite-fs.mjs` 与普通项目的同名浏览器文件都报错。
- [ ] 仅调用 `createConfig()` 时，`atb/no-blacklist-module-imports` 选项的 `deniedModules` 恰为 `['node:fs', 'node:http', 'node:https', 'node:child_process', 'node:process']`，不含 `playwright`；配置 `browserDir` 透传时缺省值同样回归五模块。
- [ ] 原生环境模块既有检查结果不变：黑名单规则既有表驱动用例（模块加载、加载器通道、litenvi 例外边界）与定时器用例全部保持通过。
- [ ] 插件不再导出 `atb/no-unmanaged-js` 规则与具名导出 `unmanagedJs`（已随 d334e6b 合入，核对现状即可）。
- [ ] README、API-export、FEATURES、CHANGELOG 的中英文版本按规格第 8 条同步更新。
- [ ] `npm test`（lint 与全部测试）通过。
