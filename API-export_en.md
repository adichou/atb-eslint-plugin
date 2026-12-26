# API Reference — JS Interface

[中文](./API-export.md) | [English](./API-export_en.md)

This page lists the JS interface of atb-eslint-plugin 1.4.0: everything exported by the entry file `./scripts/plugin.mjs` (the `main` of package.json, and also the file that `"."` and `"./plugin.mjs"` point to). Only public exports are included; this project has no test-only exports with a `t_` prefix.

The package also exposes two other entry points that are outside the scope of this page: the config factory `./config.mjs` (`createConfig`) is documented in [README](./README_en.md#configuration-keys-shared-across-rules), and the wildcard entry for individual rule files, `./rules/*.mjs`, holds the same batch of rule objects as the named exports below.

## Entry file ./scripts/plugin.mjs

There are 39 exports in total: 1 default export (the plugin object) and 38 named exports (individual rule objects). The source code contains no JSDoc and no `@throws`; the parameters and returns below are derived from the export shapes and verified against the source code.

### Public (38)

#### default (plugin object)

- Parameters: Not applicable (an object, not a function).
- Returns: An ESLint plugin object with a single key, `rules`. `rules` is a mapping of rule short name → rule object, 38 entries in total; the short names match the "Rule ID" column of the table below with the `atb/` prefix removed. The object has no `meta` key.
- Usage: `import atbRules from 'atb-eslint-plugin'`, then write `plugins: { atb: atbRules }` in a flat config; rules are enabled as `atb/<rule short name>`.
- Errors: The source code contains no `@throws`.
- Location: Line 87　Level: Public

#### Named exports (38 rule objects)

Each named export is an ESLint rule object shaped like `{ meta, create }`: `meta` carries the description, the options schema, and the diagnostic messages, and `create(context)` is called by ESLint. They are the same batch of objects as those in `default.rules`, intended for when you only want to register a single rule:

```js
import { outOfLevelAccess } from 'atb-eslint-plugin';

// plugins: { atb: { rules: { 'no-out-of-level-access': outOfLevelAccess } } }
```

- Parameters: None (rule objects are invoked by ESLint). What can be configured is listed in the "Options" column of the table below, passed as the second item of the rule configuration array, e.g. `['error', { testDir: 'scripts/tests' }]`.
- Returns: Rule objects. Rule IDs are listed in the table below.
- Errors: For rules marked "Yes" in the "Rejects absolute paths" column of the table below, passing an absolute path for a path option makes ESLint throw directly when the rule is created, without being silently ignored; rules marked "—" do not throw at creation time.

Location: Lines 88–127 (the `export { … }` block)　Level: Public

| Named export | Rule ID | Options | Rejects absolute paths |
| --- | --- | --- | --- |
| `blacklistModuleImports` | `atb/no-blacklist-module-imports` | `deniedModules` (array of strings, additional list only; `playwright` is one of the rule's internal fixed bans and is not governed by this option), `browserDir` (string; browser code directory whose files are exempt from the global timer call check) | — |
| `businessImportsInLib` | `atb/no-business-imports-in-lib` | `libDir` (string) | Yes |
| `businessReplacementInTest` | `atb/no-business-replacement-in-test` | `testDir` | — |
| `customTimersInTest` | `atb/no-custom-timers-in-test` | `testDir` | — |
| `directPageClockInTest` | `atb/no-direct-page-clock-in-test` | None | — |
| `externalReferenceInPageEvaluate` | `atb/no-external-reference-in-page-evaluate` | None | — |
| `fakePageInteractionsInTest` | `atb/no-fake-page-interactions-in-test` | `routeStub`, `fetchWriteInEvaluate`, `banDirectHttp`, `syntheticClick` (all booleans) | — |
| `fixedSleepInTest` | `atb/no-fixed-sleep-in-test` | `fixedSleepAllowedFiles` (array of strings, default `[]`), `referencesDir` (string, default `agent-team-board/runtime/skills/references`) | — |
| `importCycles` | `atb/no-import-cycles` | None | — |
| `invalidTestAssertions` | `atb/no-invalid-test-assertions` | `referencesDir` (string, default `agent-team-board/runtime/skills/references`) | — |
| `invalidTestDefinition` | `atb/no-invalid-test-definition` | `allowedTestOptions` (array of strings) | — |
| `looseDependencySpecs` | `atb/no-loose-dependency-specs` | None | — |
| `missingBinTests` | `atb/no-missing-bin-tests` | `testDir` (default `scripts/tests`), `referencesDir` (string, default `agent-team-board/runtime/skills/references`) | Yes |
| `missingConfigTests` | `atb/no-missing-config-tests` | `testDir`, `packageJsonPath`, `hooksDir` | Yes (`testDir`, `packageJsonPath`) |
| `missingExportsTests` | `atb/no-missing-exports-tests` | `testDir` (default `scripts/tests`), `packageJsonPath` (default `package.json`) | Yes (both) |
| `missingTestComment` | `atb/no-missing-test-comment` | `requireItemNumber` (boolean), `referencesDir` (string, default `agent-team-board/runtime/skills/references`) | — |
| `observationDataWriteInTest` | `atb/no-observation-data-write-in-test` | `testDir` | — |
| `outOfLevelAccess` | `atb/no-out-of-level-access` | `testDir`, `referencesDir` (string, default `agent-team-board/runtime/skills/references`) | Yes |
| `silentCatch` | `atb/no-silent-catch` | None | — |
| `skipTestExectution` | `atb/no-skip-test-exectution` | None | — |
| `testCaseImportsInTest` | `atb/no-test-case-imports-in-test` | `testDir` | — |
| `unassertedPageClickInTest` | `atb/no-unasserted-page-click-in-test` | None | — |
| `unawaitedTestOperations` | `atb/no-unawaited-test-operations` | None | — |
| `uncleanupInjectionInTest` | `atb/no-uncleanup-injection-in-test` | None | — |
| `undeclaredDependenciesImports` | `atb/no-undeclared-dependencies-imports` | `testDir`, `buildToolDir` | — |
| `undeclaredEntryInTest` | `atb/no-undeclared-entry-in-test` | `testDir`, `hooksDir`, `skillsDir`, `packageJsonPath`, `uiTest` (object or `null`), `referencesDir` (string, default `agent-team-board/runtime/skills/references`) | Yes (`testDir`) |
| `unmockedLitenviInTest` | `atb/no-unmocked-litenvi-in-test` | `testRunnerSource` (string), `switches` (object), `helperDepth` (integer not less than 1) | — |
| `unregisteredEnvValues` | `atb/no-unregistered-env-values` | `entries` (array of objects, each `{ name, description }`: variable name and purpose note, both required non-empty strings; duplicate registration of the same variable name throws at wiring time) | — |
| `unregisteredEslintDisable` | `atb/no-unregistered-eslint-disable` | `entries` (array of objects, each `{ file, ruleId, line, description }`: the project-relative posix path, the single disabled rule ID, the complete target source line with surrounding whitespace removed, and the purpose note — all four required non-empty strings; `file` rejects absolute paths and `ruleId` must not be the review rule itself, both throwing at wiring time) | Yes (`entries[].file`) |
| `unresetOnRunHooksInTest` | `atb/no-unreset-onRun-hooks-in-test` | `testDir` | — |
| `unrestoredProcessStateInTest` | `atb/no-unrestored-process-state-in-test` | `testDir` | — |
| `unusedExports` | `atb/no-unused-exports` | `testDir` | Yes |
| `unusedFilePrivateCodes` | `atb/no-unused-file-private-codes` | None | — |
| `unusedImports` | `atb/no-unused-imports` | None | — |
| `unusedRuntimeDependenciesInPackage` | `atb/no-unused-runtime-dependencies-in-package` | None | — |
| `wrongAccessLevel` | `atb/no-wrong-access-level` | `testDir`, `referencesDir` (string, default `agent-team-board/runtime/skills/references`) | Yes |
| `wrongExportsInPackage` | `atb/no-wrong-exports-in-package` | `testDir`, `buildToolDir` | Yes (`testDir`) |

Notes:

- **"None" means the rule accepts no options**; the options object is empty, and passing any property to it fails schema validation.
- **The meaning and default values of the options** are documented in [README](./README_en.md#configuration-keys-shared-across-rules). `testDir` means the same thing in every rule: the test directory, a path relative to the repository root, default `scripts/tests`.
- **Two additional cases that throw during analysis**: `businessImportsInLib` throws when its `libDir` is not inside the project root; `importCycles` throws when it encounters a dependency chain deeper than 80 levels, with a message suggesting to split the module.
- **The spelling of `skipTestExectution` is an existing rule ID**: `exectution` is not a typo; it has been kept as is for compatibility.
- **The two named exports added in 1.2.0** are `missingBinTests` and `missingExportsTests`; the remaining 33 already existed in 1.1.0.
