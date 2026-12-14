# Changelog

[中文](./CHANGELOG.md) | [English](./CHANGELOG_en.md)

This file records the consumer-visible changes in each version of atb-eslint-plugin. For full documentation of the rules, see [README](./README_en.md); for a categorized overview of the features, see [FEATURES](./FEATURES_en.md); for first-time integration, see the [getting-started guide](./GUIDE_en.md).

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
