# Feature Overview

[中文](./FEATURES.md) | [English](./FEATURES_en.md)

atb-eslint-plugin is a set of ESLint rules that governs two things: **who may use which interfaces in the code**, and **what a test must do to actually test something real**. This page groups the rules under those two concerns and lists what each rule covers, so you can quickly find the rule you need. For the full enforcement criteria and configuration options of every rule, see the [README](./README_en.md); for what is new in this release, see the [Changelog](./CHANGELOG_en.md); for first-time setup, see the [Getting-started guide](./GUIDE_en.md).

Version 1.4.0 unifies test-file naming across the bin, export, and config partitions and adds the unified environment-variable registry and the inline disable directive registration review. See the [changelog](./CHANGELOG_en.md#140) for the release changes.

## Who may use which interfaces

File name prefixes indicate interface levels: no prefix means a public interface, `i_` means collaboration within a package on the same side, `t_` means test-only, and `f_` means file-private.

| Rule | What it covers |
| --- | --- |
| `atb/no-out-of-level-access` | No out-of-level interface use: `f_` cannot be used across files, `i_` cannot be used across packages nor across the production and test sides, and production code cannot use `t_` |
| `atb/no-wrong-access-level` | Exported names must carry the prefix matching their actual purpose: non-exported methods use `f_`, test-facing interfaces use `t_` and register their entry, and public exports must be located at the entries declared in package.json |
| `atb/no-business-imports-in-lib` | Internal libraries may only depend on modules within the library, Node built-in modules, and declared dependencies (manual enablement required) |
| `atb/no-import-cycles` | Modules within a package must not form cycles |

## Where dependencies come from

| Rule | What it covers |
| --- | --- |
| `atb/no-undeclared-dependencies-imports` | Imported packages must be declared in package.json; development paths (tests, build tools, root config) may use devDependencies |
| `atb/no-loose-dependency-specs` | Dependency versions must not use dist-tag floating tags such as `latest`; floating ranges like `^` or `~` are reported by the factory-wired `package-json/restrict-dependency-ranges` (effective with the default config) |
| `atb/no-blacklist-module-imports` | Modules for native file access, networking, processes, timers, and the like must be loaded through the litenvi-node entries instead of a direct `import 'node:fs'`; the browser-driving package `playwright` is one of the rule's internal fixed bans that no configuration can switch off (the only exception is the built-in litenvi-node browser facade `scripts/lite-browser.mjs`); global timers such as `setTimeout` must not be called directly either — import them from `litenvi-node/lite-timer.mjs` (the `browserDir` browser directory is exempt); module exemptions for litenvi-node test files are recognized by "file role + naming convention" (unified-naming cover tests in the export partition authorized by the lite-os / native-reference prefixes) rather than hard-coded file names |
| `atb/no-unregistered-browser-global-export` | Browser source code attaching custom interfaces to the page global (`window` etc.) must register the entry: unregistered writes, `f_` private implementations hung on the global, double-underscore shapes, out-of-level handle members, and production consumption of `t_` entries are all reported; entries are registered via the factory's `browserGlobalEntries` by "file + property name" (active with `browserDir`) |
| `atb/no-unused-runtime-dependencies-in-package` | Runtime dependencies that are declared but never imported must be removed |

## What makes a test count

### Every test case must be compliant

| Rule | What it covers |
| --- | --- |
| `atb/no-missing-test-comment` | A case's adjacent comment must mark scene, input, and expectation item by item; a REQ-/BUG- ticket number is optional; the message includes the how-to and a doc citation |
| `atb/no-invalid-test-definition` | Test titles must be non-empty, callbacks must be inline named functions, and the completion mechanism must be used correctly |
| `atb/no-skip-test-exectution` | No only, skip, todo, or runtime skipping (the rule ID is spelled exactly like this; the existing ID is kept) |
| `atb/no-invalid-test-assertions` | Tests must actually assert, assertions must carry a description, and always-true conditions are not allowed |
| `atb/no-unawaited-test-operations` | Asynchronous operations must be awaited; do not fire them and leave them unattended |
| `atb/no-fixed-sleep-in-test` | No waiting for results through fixed sleeps (dozing in a `setTimeout`) |
| `atb/no-custom-timers-in-test` | Simulated time in tests must go through `lite-timer`; do not build your own clock |
| `atb/no-direct-page-clock-in-test` | The page clock may only be installed and paused via the unified entry, and must be resumed after pausing |
| `atb/no-unrestored-process-state-in-test` | State such as `process.env` that a case changes must be restored within the case |
| `atb/no-unreset-onRun-hooks-in-test` | Registered `t_onRun` command hooks must be reset within the same case |

### Test cases must reach the declared entry points

| Rule | What it covers |
| --- | --- |
| `atb/no-undeclared-entry-in-test` | bin cases must invoke the declared command, export cases must use the declared export, config cases must actually read the configuration and assert on it, and UI cases must launch and navigate to the home page |
| `atb/no-unregistered-env-values` | Registers environment variable names and purposes in ESLint config and checks named reads, writes, deletions, whole reads, and dynamic keys. |
| `atb/no-test-case-imports-in-test` | Test files must not import one another |

### Tests must mirror real usage

| Rule | What it covers |
| --- | --- |
| `atb/no-fake-page-interactions-in-test` | No faking page interactions: no response stubs, no fetch write requests inside `page.evaluate` callbacks in place of user actions (direct global `fetch`/`XMLHttpRequest` calls are checked only with `banDirectHttp` explicitly enabled, off by default), no forced clicks |
| `atb/no-external-reference-in-page-evaluate` | `page.evaluate` callbacks may only use browser built-ins and their own arguments; page-internal names must not appear |
| `atb/no-observation-data-write-in-test` | Data returned by registered observation interfaces must not be modified |
| `atb/no-uncleanup-injection-in-test` | Persistent injections in a case (listeners, clipboard, and the like) must be cleaned up within that case |
| `atb/no-unmocked-litenvi-in-test` | litenvi facades must be assembled before use and reset afterwards |
| `atb/no-business-replacement-in-test` | This project's business methods must not be replaced; environment fixture data may be changed |

### Everything declared must have tests

This group checks in reverse, starting from the manifest. The previous groups all start from test cases and check whether the cases are written correctly; this one checks whether the things you expose externally actually have a test exercising them.

| Rule | What it covers |
| --- | --- |
| `atb/no-missing-config-tests` | The root ESLint config, package.json, and hook configs must each have guard tests that read and assert on their key fields; guard tests follow the unified naming `<config-name>[-<suffix>].test.mjs` (suffix optional), and legacy hyphen-form test files in the partition are reported one by one with their relative paths |
| `atb/no-missing-bin-tests` (New in 1.2.0) | Every command declared in `bin` must have an entry file that a test case actually invokes; cases follow the unified naming `<command-name>[-<suffix>].test.mjs` (suffix optional; the prefix is the command name), and legacy hyphen-form test files in the partition are reported one by one with their relative paths |
| `atb/no-missing-exports-tests` (New in 1.2.0) | For every public entry declared in `exports`, its externally visible members must have coverage evidence (by access level: unprefixed public members and `t_` test-only members require evidence — callable members by actual invocation, accessors (`get`) and read-only data properties by a read, and member invocations through ESM default imports and dynamic-import namespaces count the same as named imports; `i_` in-package members require none and are not reported, and out-of-level exported `f_` members are left to the access-level rules); cases follow the unified naming `<entry-name>[-<suffix>].test.mjs` (suffix optional), and legacy hyphen-form test files in the partition are reported one by one with their relative paths (the `native-reference` guard name in litenvi-node-identity projects is not judged wrong-named); enabled by default with the config factory (since 1.4.0) |

## Unused code must be removed

| Rule | What it covers |
| --- | --- |
| `atb/no-unused-exports` | Exports nobody uses must be deleted |
| `atb/no-unused-file-private-codes` | File-private `f_` bindings nobody uses must be deleted |
| `atb/no-unused-imports` | Imports nothing uses must be deleted |
| `atb/no-silent-catch` | Empty `catch` blocks are not allowed; exceptions must at least be handled or logged |

## Keep the package's entry surface clean

| Rule | What it covers |
| --- | --- |
| `atb/no-wrong-exports-in-package` | The `main` and `exports` fields of package.json must not expose executable test files or build tools |

## One-time setup: the config factory

`createConfig()` assembles the rules according to the project's directory layout; most projects need only one line:

```js
import { createConfig } from 'atb-eslint-plugin/config.mjs';

export default createConfig();
```

What the factory enables by default:

- Identity by directory: test directories `testDir`, dependency directories `depsDir`, everything else treated as production code.
- Globals by environment: Node globals by default; once `browserDir` is set, that directory uses browser globals. Any undefined name is an error.
- The three package.json-related atb rules and the third-party range policy rule `package-json/restrict-dependency-ranges` (floating ranges like `^`/`~` are reported), plus **`atb/no-missing-bin-tests`, new in 1.2.0**, and **`atb/no-missing-exports-tests`, default-on with the factory since 1.4.0** (the public-method coverage guard, with `testDir` and `packageJsonPath` passed through by default).
- **TS managed surface (since 1.3.0)**: `**/*.ts` and `**/*.tsx` are managed like JS with the same layout conventions, parsed via `typescript-eslint` (including JSX in `.tsx`), with every rule applying to TS files; for integration steps see [TypeScript Project Integration](./README_en.md#typescript-project-integration).

Commonly used options you can pass in when needed (full list in the [README](./README_en.md#configuration-keys-shared-across-rules)):

| Option | What it does |
| --- | --- |
| `testDir`, `depsDir`, `buildToolDir` | Customize the directory layout |
| `browserDir` | Specify the directory holding browser-environment code |
| `hooksDir` | The hook directory of the Agent plugin; hook commands and configs are discovered automatically |
| `uiTest` | The launch command and home page path for page tests |
| `requireItemNumberInTest` | Require test-case comments to carry a REQ-/BUG- ticket number |
| `referencesDir` | Directory cited by the seven derived rules' messages for the reference docs (default `agent-team-board/runtime/skills/references`) |

If you would rather not use the factory, you can also register the plugin manually and enable rules one by one; see the [Getting-started guide](./GUIDE_en.md#first-use) for how.
