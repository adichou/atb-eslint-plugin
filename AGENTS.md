# atb-eslint-plugin 开发指南

本仓库维护 ESLint 规则和供其他项目使用的 flat config 配置工厂。规则决定代码何时违规，配置工厂决定在哪些文件上启用规则。两者都属于调用方依赖的行为。接入方式、规则清单和配置选项见 [README.md](./README.md)。

## 开发入口

- 使用 Node.js 22.12 或更高版本，在仓库根目录执行 `npm ci` 安装依赖。
- 在 `scripts/rules/` 维护规则，在 `scripts/lib/` 复用已有的模块归因、访问级别和测试分析逻辑。优先修正现有分析逻辑。静态检查只分析源码与配置，避免执行受检代码。
- 新增规则时更新 `scripts/plugin.mjs` 的注册。需要默认启用时，在 `scripts/config.mjs` 为对应文件角色接入规则，并使用 `error`。该约定也适用于可选配置块和接入的 ESLint 内置规则。
- 保持现有规则 ID、选项和公开导出兼容。行为或配置有变化时，同步 README 的对应说明。新增或修改代码注释默认使用中文。

## 编写和运行测试

- 先为要改变的行为补用例并确认能检出问题，再调整实现。规则测试放在 `scripts/tests/export/`，配置文件守护测试放在 `scripts/tests/config/`。
- 通过公开入口使用真实 ESLint 或 Linter，验证违规时的规则 ID、诊断及必要的位置或严重级别，并覆盖应该放行的相邻场景。涉及项目文件时优先复用 `scripts/tests/lint-fixture.mjs` 的内存夹具，并在用例生命周期内复位。
- 修改配置工厂时，在 `scripts/tests/export/config.test.mjs` 验证规则启用范围、选项和严重级别。仅供手动注册的规则也应有行为测试。
- 用 `node --test scripts/tests/export/<文件名>.test.mjs` 跑目标文件。交付前执行 `npm test`，它会先跑 lint，再执行全部测试。修复发现的问题，保留原有断言和 lint 检查范围。
