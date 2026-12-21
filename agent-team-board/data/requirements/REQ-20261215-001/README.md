# REQ-20261215-001 默认配置拦截宽松依赖版本范围并补齐回归测试

- 状态：submitted（待人工接受）
- 创建：2026-12-14T16:20:07.973Z

## 背景

atb-eslint-plugin 是发布给其他项目使用的 ESLint 规则集与配置工厂：使用方在 `eslint.config.mjs` 里一行调用 `createConfig()` 即获得默认规则组合，其中清单面（package.json）默认启用三条 atb 规则，依赖版本政策由 `atb/no-loose-dependency-specs` 承担。

版本政策的分工在规则实现里已有约定：`atb/no-loose-dependency-specs` 只拦全部 dist-tag 浮动标签（`latest`、`next` 等裸词），「精确版本范围（^/~）由 package-json/restrict-dependency-ranges 承接，此处不重复报」（`scripts/rules/no-loose-dependency-specs.mjs` 头注释）。但配置工厂的清单块至今只接入了第三方插件 `eslint-plugin-package-json` 的 JSON parser，没有启用它任何一条规则——被指名承接范围检查的 `package-json/restrict-dependency-ranges` 从未生效。

文档已经先行承诺了目标行为：FEATURES.md 规则表写的是「`atb/no-loose-dependency-specs`：依赖版本必须写精确版本，不能用 `^`、`latest` 这类浮动写法」。宣称面大于实现面。

## 痛点

- 使用方按文档预期以为 `^1.1.0`、`~1.1.0` 这类浮动版本会被默认配置拦住，实际上它们经 `createConfig()` 检查静默通过：上游补丁发布后依赖树悄悄漂移，同一清单在不同时间装出不同依赖，不可复现问题在接入项目中无人收到任何诊断提示。
- 现有测试只断言了 `latest` 会报错，没有对任何版本范围写法的断言。这条缺口叠加 FEATURES.md 的超前宣称，导致「文档说拦、实现没拦」长期无人察觉，回归保护缺位。

## 规格

正常流程在前（放行面），异常流程随后（拦截面），接线与回归测试收尾。

- SPEC-01 精确版本与既有政策维持（正常流程放行面）：用默认的 `createConfig()` 产出、经真实 ESLint 检查 package.json 时，精确版本 `1.1.0`（含 `v` 前缀、预发布与构建元数据变体）不产生任何清单诊断；dist-tag 浮动标签（`latest` 等）继续由 `atb/no-loose-dependency-specs` 报错，既有断言原样保留；本地来源 `file:` / `link:` 继续不检（开发分支联调形态），git/URL 来源维持现状不表态。
- SPEC-02 宽松版本范围必须报错（异常流程拦截面）：用默认的 `createConfig()` 产出、经真实 ESLint 检查 package.json 时，registry 依赖写 `^1.1.0` 或 `~1.1.0` 必须各产生恰好一条由 `package-json/restrict-dependency-ranges` 报出的 error 诊断（文案指明只接受 pin），`atb/no-loose-dependency-specs` 不重复报告。dependencies 与 devDependencies 两组同受管辖；接线不带依赖组过滤，optional/peer 随规则默认覆盖，不逐组登记用例。
- SPEC-03 接线形态与回归测试：工厂在清单块（`files: [packageJsonPath]` 的规则块）以 `['error', { rangeType: 'pin' }]` 启用第三方规则 `package-json/restrict-dependency-ranges`，插件注册局限于清单块——不注册进全局插件注册块，不继承第三方 recommended 的其余规则，清单块既有三条 atb 规则与 parser 接线不变；按仓库约定在 `scripts/tests/export/config.test.mjs` 补真实 ESLint 回归用例，新增 caret/tilde 报错断言、范围政策接线形态断言与本地来源放行护栏，保留 `latest` 的现有断言，既有用例全部保持原样。

### 验收条件

- [ ] SC-01、SC-02、SC-03 登记用例在接线前红（当前范围政策未接线），接线后转绿。
- [ ] `scripts/tests/export/config.test.mjs` 既有 51 条用例全部保持绿，清单面既有断言未被削弱或删改。
- [ ] 仓库自检：仓库根 `npm run lint` 通过（本仓真实清单全部精确版本，接线后不得产生新诊断），`npm test` 通过。
- [ ] 使用方可见的行为变化同步 README 工厂说明与 CHANGELOG；FEATURES.md 对 `^` 的宣称与实现一致（双语）。
