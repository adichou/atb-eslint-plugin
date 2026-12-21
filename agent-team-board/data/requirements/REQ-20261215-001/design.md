# 设计 — REQ-20261215-001 默认配置拦截宽松依赖版本范围并补齐回归测试

> 由 Agent 在 /dev 开发前补充，人可随时批注。

## 背景

规则与工厂的分工现状（`scripts/rules/no-loose-dependency-specs.mjs:7`）：atb 规则只拦 dist-tag，`^`/`~` 等范围「由 package-json/restrict-dependency-ranges 承接」；但 `scripts/config.mjs` 的清单块只取了第三方插件的 JSON parser（`packageJsonPlugin.configs.recommended.languageOptions.parser`），没有启用任何第三方规则，指名承接的规则从未接线。FEATURES.md 规则表已宣称「不能用 `^`、`latest` 这类浮动写法」，宣称与实现不一致。既有测试（`scripts/tests/export/config.test.mjs`）只断言 `latest` 报错，范围写法无断言。

## 方案

（技术选型、接口设计、影响面）

**开源选型（REQ-20260909-015）**：本单不引入新依赖。复用已在 dependencies 声明的 `eslint-plugin-package-json@0.91.2`（MIT）的既有规则 `restrict-dependency-ranges`，不复制库源码；版本随现有锁文件固定，不新建 licenses.md（无新引入，仅使用既有声明依赖）。

**选型理由（自研对比）**：规则头注释已把范围检查指名给该第三方规则，自研改为扩展 `no-loose-dependency-specs` 会推翻既有分工注释、双份维护同一政策，且第三方规则已覆盖范围语义（实测记录见下），引入成本高于复用。

**接线设计**（改动点仅在 `scripts/config.mjs` 清单块）：

- 清单块（`files: [packageJsonPath]` 的规则块）rules 追加：`'package-json/restrict-dependency-ranges': ['error', { rangeType: 'pin' }]`。
- 插件注册局限在清单块内，不进全局插件注册块（`config[1].plugins` 的 `{ atb: atbRules }` 形态被既有用例精确锁定，不得改动）。注册形态二选一（行为等价，开发择一）：
  1. 最小注册：`plugins: { 'package-json': { rules: { 'restrict-dependency-ranges': packageJsonPlugin.rules['restrict-dependency-ranges'] } } }`——最贴合「只取 parser 与这一条规则，不继承其余」的既有注释口径；
  2. 整插件注册：`plugins: { 'package-json': packageJsonPlugin }`——后续若需更多清单规则免改注册面。
- 清单块既有三条 atb 规则与 parser 接线不动；模块头注释同步改写「只取 parser，不继承其规则」为实际接线口径；README 工厂段落（「默认启用三条清单规则」「不继承第三方 recommended 规则」）与 CHANGELOG、FEATURES 双语同步。

**选项语义实测记录**（eslint-plugin-package-json@0.91.2，`rangeType: 'pin'`，Linter.verify 真实执行）：

- 报错：`^1.1.0`、`~1.1.0`、`*`、`>=1.1.0`、空字符串、`workspace:^1.1.0`——消息为英文文案「This dependency is using the wrong range type. Acceptable range type(s): pin」；
- 放行：`1.1.0`、`v1.1.0`、`1.1.0-beta.1`、`1.1.0+build.1`、`latest`（dist-tag 归 atb 规则）、`file:`、`link:`、git/URL 来源、`workspace:*`；
- 诊断条数：每个违规依赖各报一条（dependencies 与 devDependencies 同时违规时各报各的）；
- 默认空选项（不带 `{ rangeType: 'pin' }`）不报任何诊断——必须显式传选项，这是本次漏检的直接机理。

**影响面**：

- 经工厂接线的项目清单面新增范围诊断；不经工厂、手动注册 atb 插件的项目行为不变（atb 规则实现不动）。
- TS 家族块不受影响（清单块独立于 js/ts 文件家族块）；`packageJsonPath` 自定义路径的清单文件同受检查（规则随块接线，目标随 files 走）。
- 诊断文案为第三方规则的英文消息，与 atb 中文文案并存——使用方可见，随 README/CHANGELOG 同步说明。
- 插件仓库自检：本仓真实清单全部精确版本（0.91.2、9.39.4 等写法），接线后 `npm run lint` 预期零新诊断。

## 风险与边界

- 第三方规则默认空选项静默不报——接线必须显式传 `{ rangeType: 'pin' }`，回归用例以「恰好一条该 ruleId 诊断」断言锁定，防止退化为空选项静默形态。
- 不把范围政策改挂到 atb 规则名下：规则头注释与 FEATURES 表述以分工原样保留，`no-loose-dependency-specs` 的职责仍是 dist-tag 禁令，避免使用方按规则名误解诊断来源（诊断 ruleId 将是 `package-json/restrict-dependency-ranges`）。
- `workspace:*` 在 pin 语义下放行属第三方规则实现细节，本仓非 monorepo 场景，不为此扩测；若未来接线 monorepo 形态再单独评估。
- 锁定 0.91.2 实测行为；升级该依赖时须重跑本单回归用例（行为面断言会真实检出语义变化）。
