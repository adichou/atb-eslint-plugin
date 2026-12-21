# 设计 — REQ-20261216-002 默认模块黑名单加入 playwright，并移除 no-unmanaged-js 规则 zcode-new-req

> 由 Agent 在 /dev 开发前补充，人可随时批注。分析阶段（refine-A7，2026-12-21）核实并补全。

## 背景

- 现状（dev @ 4853adf）：`playwright` 在 `scripts/config.mjs` 第 75 行进入工厂 `createConfig()` 的默认 `deniedModules` 末尾；规则 `scripts/rules/no-blacklist-module-imports.mjs` 的固定禁令集合 `f_ENVIRONMENT` 只有原生模块名（构造 denied 列表时统一加 `node:` 前缀），不含 `playwright`。
- litenvi 例外已就位：`scripts/lib/test-module-exceptions.mjs` 的 `f_LITENVI` 已有 `['scripts/lite-browser.mjs', ['playwright']]` 登记；规则命中黑名单后经 `i_builtinModuleAllows` 按真实包身份（包名 `litenvi-node`、`type: module`、`exports` 含 `./lite-*.mjs`）放行。
- 本单第一版实现（提交 d334e6b，2026-12-16，已合入 dev）完成了 `no-unmanaged-js` 的移除（规则文件、`plugin.mjs` 具名导出、文档条目），并把 `playwright` 放进了工厂默认清单——位置不对，见 README「痛点」。

## 方案

（技术选型、接口设计、影响面）

**改动点只有两处，无新增依赖、无开源库引入（开源选型 REQ-20260909-015：不适用，未引入任何库）：**

1. **规则侧（`scripts/rules/no-blacklist-module-imports.mjs`）**：把 `playwright` 并入固定禁令集合，与原生环境组同级参与 `denied` 列表构造。注意 `playwright` 不是 Node 内置模块：`f_ENVIRONMENT` 的成员在构造时统一加 `node:` 前缀，`playwright` 必须以裸包名参与（命中判断走 `i_normalizeTestModule` 归一 + `item/` 子路径前缀匹配，实现时保持这两条口径，不得把 `playwright` 错写成 `node:playwright`）。schema（仅 `deniedModules`、`browserDir`）与 messages 均不变。
2. **工厂侧（`scripts/config.mjs`）**：默认 `deniedModules` 回归 `['node:fs', 'node:http', 'node:https', 'node:child_process', 'node:process']`。

**例外与边界（无代码改动的确认项）：**

- `f_LITENVI` 已登记的 `scripts/lite-browser.mjs → playwright` 例外在固定组命中后照常生效（命中 → `i_builtinModuleAllows` → 放行），litenvi-node 仓库无需任何改动。
- TS 文件家族：配置工厂对 JS 与 TS 两个家族产出同名同参的规则块，固定组在规则内部生效，TS 家族自动获得同一行为，无需独立接线。
- `browserDir` 只豁免全局定时器检查（`timerExempt`），模块加载检查不受它影响——固定组加入后同样如此。
- 加载通道：静态 import、再导出、动态 import、require/createRequire、`getBuiltinModule` 共用 `check()` 同一入口，固定组一旦生效对所有通道同时生效；分析用例对静态导入、`require`、`getBuiltinModule` 三类通道做专项断言，其余通道由同一实现路径保证（既有原生模块表驱动用例继续护栏）。

## 风险与边界

- **接入方升级兼容**：传了自定义 `deniedModules`（不含 `playwright`）的接入项目，升级后开始报 `playwright` 违规——属预期行为收紧，CHANGELOG 与 README 必须写明迁移指引（浏览器驱动改走 `litenvi-node/lite-browser.mjs`；确需自管的项目无配置豁免口）。
- **测试回归面**：工厂缺省值变化影响两个既有断言（`no-blacklist-module-imports.test.mjs` 的工厂接线与 browserDir 透传用例、`config.test.mjs` 的最佳模板用例），已在条目 test-cases.md 的用例影响清单逐条登记修订。
- **环境注意**：条目工作区依赖经 `node_modules` 符号链接到主仓解决（与既有工作区做法一致）；`no-unused-runtime-dependencies-in-package` 的伴生认定要读 `<项目根>/node_modules/typescript-eslint/package.json`，工作区无内层 node_modules 时会误报 `typescript` 未使用——跑 lint 前先保证链接存在，不要为此改规则或清单。
- **不做的事**：不新增规则选项、不开放例外配置入口、不改 `f_LITENVI` 登记、不实现本单以外的规则行为。
