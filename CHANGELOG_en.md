# Changelog

[中文](./CHANGELOG.md) | [English](./CHANGELOG_en.md)

This file records the consumer-visible changes in each version of atb-eslint-plugin. For full documentation of the rules, see [README](./README_en.md); for a categorized overview of the features, see [FEATURES](./FEATURES_en.md); for first-time integration, see the [getting-started guide](./GUIDE_en.md).

## Unreleased

### Added

- **`atb/no-undeclared-env-vars` (REQ-20261213-001)**: declare-before-use for environment variables — reading or writing an undeclared `process.env` variable name (dot-access reads and writes including `=`/`+=`/`??=` assignments, bracket string-literal reads and writes, resolvable constant keys, destructuring, and `delete`) is reported as one error per site, with the variable name in the message. The declaration list lives in the owning package's package.json custom field `atb.envVars` (a string array with exact name matching); the rule self-anchors at the owning package root so each package in a monorepo audits itself against its own manifest; a missing list or a missing `atb` field counts as an empty list, while an invalid shape (not an array, or containing non-string items) fails loudly at setup. The rule is registered in the plugin and enabled by default through the config factory, wired as `error` in both the JS and TS families; unresolvable dynamic keys, whole-object operations, alias chains, and shadow objects of `process` are not reported (honestly declared boundary). Upgrade migration for consumers (one-time): search the whole repo for `process.env`, register every in-use variable name into the `atb.envVars` field of each package's package.json, then upgrade the plugin. This package itself now registers `ATB_DEBUG_CLEANUP` in its own package.json.

## 1.3.0

- The default module blacklist now reports direct loads of `playwright` and its subpaths.

### Removed

- Removed `atb/no-unmanaged-js` and its named export `unmanagedJs`. Projects that enabled the rule manually must remove it from their ESLint config.

### Added

- **The default config now reports loose dependency version ranges (REQ-20261215-001)**: `createConfig` wires the third-party rule `package-json/restrict-dependency-ranges` with `['error', { rangeType: 'pin' }]` into the package.json manifest block — registry dependencies written as `^1.1.0` or `~1.1.0` are reported (the diagnostic states only exact versions are accepted), covering both dependencies and devDependencies; exact versions (including the `v` prefix, prerelease and build metadata) and local `file:`/`link:` origins stay allowed, and dist-tags like `latest` keep being reported by `atb/no-loose-dependency-specs` without duplication. The third-party plugin previously only provided the JSON parser; from now on this one extra rule is registered in the manifest block (without inheriting the rest of its recommended config). After upgrading, loose ranges in consumer manifests will produce new errors — switch them to exact versions before upgrading.
- **`atb/no-blacklist-module-imports` detects direct calls to global timers (REQ-20261211-001)**: in managed code, bare calls to `setTimeout` / `setInterval` / `setImmediate` / `clearTimeout` / `clearInterval` / `clearImmediate` (where the name is not shadowed by a local variable, parameter, or import in the same file), or calls through `globalThis` / `global` members (including bracket property access), are reported with a hint to import the same-named function from `litenvi-node/lite-timer.mjs` — that is how tests can freeze the clock and control timers. Same-named functions imported from that facade (including local aliases) and same-named local declarations in the file are allowed as usual. When the factory receives `browserDir`, files under that directory skip the timer-call check (page timers are controlled by page.clock); when unset, no directory is exempt. The module-loading checks keep their scope. After upgrading, unmigrated bare calls on the Node side of consumer projects will produce new errors — finish the migration before upgrading the plugin.
- **New rule `atb/no-unregistered-browser-global-export` (REQ-20261217-001)**: browser source code (the factory's `browserDir` directory) writing an unregistered custom interface to the page global (`window`, `globalThis`, `self`, `globalThis.window`, and static aliases) is now reported — dot access, static bracket keys, compound assignments, `++/--`, `Object.assign` literals, and `Object.defineProperty` literal keys are checked one by one, and writes whose property name cannot be determined statically get an actionable diagnostic. Legitimate entries are registered via the new factory option `browserGlobalEntries` by "file + exact property name + purpose" (not wired without `browserDir`), and a registered entry is allowed only in its registered file; levels share the same f_/i_/t_/unprefixed-public prefix criteria: `f_` and double-underscore shapes must not enter the page-global export surface, while out-of-level i_/t_ members of handle object literals and production consumption of `t_` entries name no-wrong-access-level / no-out-of-level-access respectively. See [The Page-Global Export Surface](./README_en.md#the-page-global-export-surface-no-unregistered-browser-global-export) for criteria and registration examples.

- **TypeScript support in the config factory (REQ-20261215-003)**: `createConfig` now manages `**/*.ts` and `**/*.tsx` — every atb rule block and the built-in baselines (`no-undef`, the wildcard-import ban, etc.) apply to TS files with the same criteria as for JS. The TS family covers the same set of rules through independent parsing-surface blocks (isolated at the block-level `languageOptions`); js/mjs/cjs keep the existing Espree parsing surface and their three extensions unchanged. `.ts`/`.tsx` are wired to the parser through the runtime dependency `typescript-eslint`; type annotations, `import type`, enums, non-null assertions, class field access modifiers, legacy decorators (the `@ccclass`/`@property` shape) and `resolveJsonModule`-style JSON imports all parse; JSX in `.tsx` is enabled automatically by file name. For integration steps and boundary notes, see [TypeScript Project Integration](./README_en.md#typescript-project-integration).
- **Layout conventions now apply to TS files (REQ-20261215-004)**: `.ts`/`.tsx` test files under `testDir` are governed by the test-discipline rules (`.test.ts` follows the same partitions and entry discipline as `.test.js`); TS files under `browserDir` declare browser built-in globals while other TS files keep the Node globals; `depsDir` and the eight built-in ignore tiers exempt TS files the same way.
- **New runtime dependencies `typescript-eslint` (MIT) and `typescript` (Apache-2.0)**: the factory's TS parsing surface takes the parser through the unified `typescript-eslint` entry; `typescript` is its peer companion dependency (never imported directly). Consumer projects should list both among their own dependencies; see README for integration.

### Fixed

- **`atb/no-unused-runtime-dependencies-in-package`**: the dependency scan now counts `.ts`/`.tsx` sources when collecting bare imports (previously a TS project's dependency imported only from TS files was falsely reported as dead); a runtime dependency listed in the installed `peerDependencies` of another used dependency is accepted via companion recognition (the parser-companion shape, such as `typescript` consumed at runtime by `typescript-eslint`); when the companion manifest is missing the rule does not guess and still reports.
- **`atb/no-unused-exports`**: the consumption graph now scans and resolves `.ts`/`.tsx` (previously cross-file TS consumption was invisible and produced false dead-export reports).
- **`atb/no-import-cycles`**: the module graph treats non-JS/TS targets (such as `resolveJsonModule`-style JSON imports) as data leaves instead of reporting "unable to analyze"; `.tsx` files enable JSX parsing by extension when participating in the graph. Extension-less TS relative imports do not build edges yet (the explicitly extended `./x.ts` form participates fully); a follow-up requirement will close the gap.
- **`atb/no-undeclared-entry-in-test` / `atb/no-test-case-imports-in-test` / `atb/no-wrong-exports-in-package`**: test-file recognition now covers `.test.ts`/`.test.tsx` — TS test files get the same partitions, entry discipline and bans as JS (the `-tests.mjs` fixed naming convention of the bin coverage guard is unchanged).

## 1.2.0

### Added

- **`atb/no-missing-bin-tests`**: every command declared in the package.json `bin` field must have test cases that actually call its entry file. Candidate test cases go in `<testDir>/bin/`, named `<entry file name without extension>-<suffix>-tests.mjs` (for example, the entry `scripts/cli.mjs` corresponds to `cli-help-tests.mjs`). When cases are missing, the rule reports the command name and the entry file; merely reading the manifest, mentioning the command name in comments or strings, or calling a different command does not count as coverage; when multiple commands share one entry file, the same set of test cases covers all of them at once. When using the config factory, it is enabled as `error` by default.
- **`atb/no-missing-exports-tests`**: for every public entry declared in `exports`, its externally exposed methods must each have test cases that actually call them. Candidate test cases go in `<testDir>/export/`, following the same naming rule (for example, the entry `./config.mjs` corresponds to `config-factory-tests.mjs`). Having test cases for one method does not stand in for the other methods of the same entry; for members that cannot be identified statically, such as `export *` re-exports, object spread, and computed keys, the rule reports a message that pinpoints them instead of silently letting them pass. The rule is registered in the plugin but is **not enabled by default via the factory**; it must be registered manually — see the [getting-started guide](./GUIDE_en.md#first-use) for how.
- Unified entry-test naming `<entry name>-<suffix>-tests.mjs`: files with this name in the bin, export, and config partitions are subject to the same per-case entry check as the existing `<name>.test.mjs` files; tests must not import `-tests.mjs` files inside the test directory from one another. If you adopt this naming, add `*-tests.mjs` to the matching scope of your own npm `test` script.

The two rules above perform static analysis only; they do not execute the commands, tests, or modules being checked.

### Changed

- **Removed the config factory parameter `browserGlobalsInTest`**. Previously, it could be used to layer browser globals onto the test directory; the factory no longer accepts this parameter, and passing it throws `createConfig 不支持配置参数：browserGlobalsInTest` (createConfig does not support the configuration option: browserGlobalsInTest). What to do instead: for files that need browser globals, add global declarations per file in your own `eslint.config.mjs`; see [README](./README_en.md#undefined-name-check-no-undef) for an example. The `browserDir` parameter is unaffected; it still declares browser globals for the entire browser directory.
- `no-undeclared-entry-in-test` and `no-test-case-imports-in-test` recognize the new `-tests.mjs` naming: test cases in these files must likewise call the declared entry, and test files likewise must not import one another.

### Dependencies and internals

- The runtime dependency `litenvi-node` was upgraded from 1.1.0 to 1.2.0.
- This package's own `npm test` matches both `scripts/tests/**/*.test.mjs` and `scripts/tests/**/*-tests.mjs`.

## 1.1.0 and earlier

The changes in these two versions have not been recorded item by item in this file.
