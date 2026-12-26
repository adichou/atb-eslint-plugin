# API 参考 — JS 接口

[中文](./API-export.md) | [English](./API-export_en.md)

本页列出 atb-eslint-plugin 1.4.0 的 JS 接口：入口文件 `./scripts/plugin.mjs`（package.json 的 `main`，也是 `"."` 与 `"./plugin.mjs"` 指向的文件）导出的全部内容。只收录公开可用的导出；本项目没有 `t_` 前缀的测试专用导出。

包还公开了另外两个入口，不在本页范围：配置工厂 `./config.mjs`（`createConfig`）见 [README](./README.md#配置键贯穿各规则)，单条规则文件通配入口 `./rules/*.mjs` 与下面的具名导出是同一批规则对象。

## 入口文件 ./scripts/plugin.mjs

共 39 个导出：1 个默认导出（插件对象）和 38 个具名导出（单条规则对象）。源码没有写 JSDoc 和 `@throws`，下面的入参、出参由导出形态和源码核实得出。

### 公开可用（38）

#### default（插件对象）

- 入参：不适用（对象，不是函数）。
- 出参：ESLint 插件对象，只有一个键 `rules`。`rules` 是「规则短名 → 规则对象」的映射，共 38 条，短名与下表「规则 ID」去掉 `atb/` 前缀后相同。对象没有 `meta` 键。
- 用法：`import atbRules from 'atb-eslint-plugin'`，再在 flat config 里写 `plugins: { atb: atbRules }`，规则经 `atb/<规则短名>` 启用。
- 报错说明：源码未写 `@throws`。
- 位置：行 87　级别：公开可用

#### 具名导出（38 个规则对象）

每个具名导出都是一个 ESLint 规则对象，形如 `{ meta, create }`：`meta` 带有描述、选项 schema 和诊断消息，`create(context)` 由 ESLint 调用。它们与 `default.rules` 里的是同一批对象，适合只想注册其中一条规则时使用：

```js
import { outOfLevelAccess } from 'atb-eslint-plugin';

// plugins: { atb: { rules: { 'no-out-of-level-access': outOfLevelAccess } } }
```

- 入参：无（规则对象由 ESLint 调用）。可配置的内容是下表「选项」一列，放在规则配置的数组第二项，如 `['error', { testDir: 'scripts/tests' }]`。
- 出参：规则对象。规则 ID 见下表。
- 报错说明：下表「拒绝绝对路径」一列标「是」的规则，选项里的路径传绝对路径时，ESLint 在创建规则时直接抛错，不会静默忽略；标「—」的规则创建时不抛错。

位置：行 88–127（`export { … }` 块）　级别：公开可用

| 具名导出 | 规则 ID | 选项 | 拒绝绝对路径 |
| --- | --- | --- | --- |
| `blacklistModuleImports` | `atb/no-blacklist-module-imports` | `deniedModules`（字符串数组，仅追加清单；`playwright` 属规则内部固定禁令，不随本选项）、`browserDir`（字符串，浏览器代码目录，目录内豁免全局定时器调用检查） | — |
| `businessImportsInLib` | `atb/no-business-imports-in-lib` | `libDir`（字符串） | 是 |
| `businessReplacementInTest` | `atb/no-business-replacement-in-test` | `testDir` | — |
| `customTimersInTest` | `atb/no-custom-timers-in-test` | `testDir` | — |
| `directPageClockInTest` | `atb/no-direct-page-clock-in-test` | 无 | — |
| `externalReferenceInPageEvaluate` | `atb/no-external-reference-in-page-evaluate` | 无 | — |
| `fakePageInteractionsInTest` | `atb/no-fake-page-interactions-in-test` | `routeStub`、`fetchWriteInEvaluate`、`banDirectHttp`、`syntheticClick`（均为布尔值） | — |
| `fixedSleepInTest` | `atb/no-fixed-sleep-in-test` | `fixedSleepAllowedFiles`（字符串数组，缺省 `[]`）、`referencesDir`（字符串，缺省 `agent-team-board/runtime/skills/references`） | — |
| `importCycles` | `atb/no-import-cycles` | 无 | — |
| `invalidTestAssertions` | `atb/no-invalid-test-assertions` | `referencesDir`（字符串，缺省 `agent-team-board/runtime/skills/references`） | — |
| `invalidTestDefinition` | `atb/no-invalid-test-definition` | `allowedTestOptions`（字符串数组） | — |
| `looseDependencySpecs` | `atb/no-loose-dependency-specs` | 无 | — |
| `missingBinTests` | `atb/no-missing-bin-tests` | `testDir`（缺省 `scripts/tests`）、`referencesDir`（字符串，缺省 `agent-team-board/runtime/skills/references`） | 是 |
| `missingConfigTests` | `atb/no-missing-config-tests` | `testDir`、`packageJsonPath`、`hooksDir` | 是（`testDir`、`packageJsonPath`） |
| `missingExportsTests` | `atb/no-missing-exports-tests` | `testDir`（缺省 `scripts/tests`）、`packageJsonPath`（缺省 `package.json`） | 是（两项都是） |
| `missingTestComment` | `atb/no-missing-test-comment` | `requireItemNumber`（布尔值）、`referencesDir`（字符串，缺省 `agent-team-board/runtime/skills/references`） | — |
| `observationDataWriteInTest` | `atb/no-observation-data-write-in-test` | `testDir` | — |
| `outOfLevelAccess` | `atb/no-out-of-level-access` | `testDir`、`referencesDir`（字符串，缺省 `agent-team-board/runtime/skills/references`） | 是 |
| `silentCatch` | `atb/no-silent-catch` | 无 | — |
| `skipTestExectution` | `atb/no-skip-test-exectution` | 无 | — |
| `testCaseImportsInTest` | `atb/no-test-case-imports-in-test` | `testDir` | — |
| `unassertedPageClickInTest` | `atb/no-unasserted-page-click-in-test` | 无 | — |
| `unawaitedTestOperations` | `atb/no-unawaited-test-operations` | 无 | — |
| `uncleanupInjectionInTest` | `atb/no-uncleanup-injection-in-test` | 无 | — |
| `undeclaredDependenciesImports` | `atb/no-undeclared-dependencies-imports` | `testDir`、`buildToolDir` | — |
| `undeclaredEntryInTest` | `atb/no-undeclared-entry-in-test` | `testDir`、`hooksDir`、`skillsDir`、`packageJsonPath`、`uiTest`（对象或 `null`）、`referencesDir`（字符串，缺省 `agent-team-board/runtime/skills/references`） | 是（`testDir`） |
| `unmockedLitenviInTest` | `atb/no-unmocked-litenvi-in-test` | `testRunnerSource`（字符串）、`switches`（对象）、`helperDepth`（不小于 1 的整数） | — |
| `unregisteredEnvValues` | `atb/no-unregistered-env-values` | `entries`（对象数组，每项 `{ name, description }`：变量名与用途说明，均必填非空字符串；重复登记同一变量名在装配时抛错） | — |
| `unregisteredEslintDisable` | `atb/no-unregistered-eslint-disable` | `entries`（对象数组，每项 `{ file, ruleId, line, description }`：项目相对 posix 路径、被禁用的单个规则 ID、去除首尾空白后的完整目标源码行与用途说明，四个字段均必填非空字符串；`file` 拒绝绝对路径、`ruleId` 不能是本规则自身，均在装配时抛错） | 是（`entries[].file`） |
| `unresetOnRunHooksInTest` | `atb/no-unreset-onRun-hooks-in-test` | `testDir` | — |
| `unrestoredProcessStateInTest` | `atb/no-unrestored-process-state-in-test` | `testDir` | — |
| `unusedExports` | `atb/no-unused-exports` | `testDir` | 是 |
| `unusedFilePrivateCodes` | `atb/no-unused-file-private-codes` | 无 | — |
| `unusedImports` | `atb/no-unused-imports` | 无 | — |
| `unusedRuntimeDependenciesInPackage` | `atb/no-unused-runtime-dependencies-in-package` | 无 | — |
| `wrongAccessLevel` | `atb/no-wrong-access-level` | `testDir`、`referencesDir`（字符串，缺省 `agent-team-board/runtime/skills/references`） | 是 |
| `wrongExportsInPackage` | `atb/no-wrong-exports-in-package` | `testDir`、`buildToolDir` | 是（`testDir`） |

几点说明：

- **「无」表示规则不接受选项**，选项对象是空的，传了任何属性都通不过 schema 校验。
- **选项的含义与缺省值**见 [README](./README.md#配置键贯穿各规则)。`testDir` 在各规则里含义相同：测试目录，相对仓库根的路径，缺省 `scripts/tests`。
- **分析过程中还会抛错的两种情况**：`businessImportsInLib` 的 `libDir` 不在项目根内时抛错；`importCycles` 遇到超过 80 层的依赖链时抛错，提示拆分模块。
- **`skipTestExectution` 的拼写是既有规则 ID**，`exectution` 不是笔误，为了保持兼容一直沿用。
- **1.2.0 新增的两个具名导出**是 `missingBinTests` 和 `missingExportsTests`，其余 33 个在 1.1.0 中已经存在。
