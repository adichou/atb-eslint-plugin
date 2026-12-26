# atb-eslint-plugin Getting Started Tutorial

[中文](./GUIDE.md) | [English](./GUIDE_en.md)

This tutorial walks you through using the two rules added in atb-eslint-plugin 1.2.0 in an example project: `atb/no-missing-bin-tests` (every bin command must have a test) and `atb/no-missing-exports-tests` (every exported method must have a test). For full documentation of all rules and configuration options, see the [README](./README_en.md); for what changed in this version, see the [changelog](./CHANGELOG_en.md).

Both rules address the same problem: the previous checks started from the test cases and verified that the cases exercised the declared entries, so after you added a new command or an exported method, the check stayed silent as long as no test case mentioned it. These two rules work the other way around: they start from package.json and check, item by item, whether tests exist.

Version 1.4.0 unifies test-file naming across the bin, export, and config partitions to end in `.test.mjs` (suffix segment optional); the tutorial examples follow the new naming. TypeScript remains supported (since 1.3.0) — see the [README](./README_en.md) for parser dependencies and for configuring browser global entries.

## Prepare the example project

You need an environment with Node.js 22.12 or later. Create a directory `guide-demo` with the following structure and files:

```
guide-demo/
├── package.json
├── scripts/
│   ├── greet.mjs        # public entry, exports greet and shout
│   ├── cli.mjs          # entry of the guide-demo command
│   └── shout.mjs        # entry of the guide-shout command
└── scripts/tests/
    ├── bin/
    └── export/
```

`package.json` declares two commands and one export path:

```json
{
  "name": "guide-demo",
  "version": "1.0.0",
  "type": "module",
  "bin": {
    "guide-demo": "./scripts/cli.mjs",
    "guide-shout": "./scripts/shout.mjs"
  },
  "exports": { "./greet.mjs": "./scripts/greet.mjs" }
}
```

Three source files:

```js
// scripts/greet.mjs
export function greet(name) {
  return 'hello ' + name;
}

export function shout(name) {
  return greet(name).toUpperCase();
}
```

```js
// scripts/cli.mjs
#!/usr/bin/env node
import { greet } from './greet.mjs';

console.log(greet(process.argv[2] ?? 'world'));
```

```js
// scripts/shout.mjs
#!/usr/bin/env node
import { shout } from './greet.mjs';

console.log(shout(process.argv[2] ?? 'world'));
```

## Installation

Run this inside the `guide-demo` directory:

```bash
npm install --save-dev atb-eslint-plugin eslint
```

After installation, `atb-eslint-plugin` and `eslint` appear in the `devDependencies` of `package.json`. All rules and the config factory ship with the atb-eslint-plugin package; nothing else needs to be installed.

## First use

Create `eslint.config.mjs`. To see the errors from the two new rules clearly, this config enables only those two:

```js
import atbRules from 'atb-eslint-plugin';

export default [
  {
    files: ['eslint.config.mjs'],
    plugins: { atb: atbRules },
    rules: {
      'atb/no-missing-bin-tests': ['error', { testDir: 'scripts/tests' }],
      'atb/no-missing-exports-tests': ['error', { testDir: 'scripts/tests', packageJsonPath: 'package.json' }],
    },
  },
];
```

Two things to note:

- Both rules run on the project root's `eslint.config.mjs`, which is what reads package.json.
- `testDir` is the test directory and must be a path relative to the repository root (default `scripts/tests`); passing an absolute path fails immediately. So **run ESLint from the project root** — running it from a subdirectory gives wrong results.

First add tests for what already exists, saved as `scripts/tests/bin/guide-demo-help.test.mjs` and `scripts/tests/export/greet-core.test.mjs`:

```js
// scripts/tests/bin/guide-demo-help.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

/** Scenario: run guide-demo with an argument — expect the greeting on stdout. */
test('guide-demo prints a greeting', function testCliGreets() {
  const { stdout } = spawnSync(process.execPath, ['scripts/cli.mjs', 'world'], { encoding: 'utf8' });
  assert.equal(stdout.trim(), 'hello world', 'should print hello world');
});
```

```js
// scripts/tests/export/greet-core.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { greet } from 'guide-demo/greet.mjs';

/** Scenario: pass in a name — expect hello plus the name back. */
test('greet joins the greeting', function testGreetJoins() {
  assert.equal(greet('world'), 'hello world', 'should return hello world');
});
```

Then run from the project root:

```bash
npx eslint .
```

You will see two errors, with exit code 1:

```
guide-demo/eslint.config.mjs
  1:1  error  bin command 'guide-shout' entry 'scripts/shout.mjs' has no matching test cases: in the bin section of testDir, provide tests named 'guide-shout.test.mjs' that actually invoke this entry (called directly, driven through an actually-invoked helper, or launched by the declared command name)      atb/no-missing-bin-tests
  1:1  error  exported entry './greet.mjs' exported method 'shout' lacks test evidence: actually invoke the method inside a file in the export section of testDir named with the unified form (ending in .test.mjs with an optional suffix segment, prefix being the entry file name minus extension, e.g. <entry>.test.mjs / <entry>-<suffix>.test.mjs), called directly or through an actually-invoked helper; mere imports, read-only member access, comment mentions, or assertion lists do not count  atb/no-missing-exports-tests

✖ 2 problems (2 errors, 0 warnings)
```

Each error points at one thing missing a test: the `guide-shout` command has no test cases, and the exported method `shout` has none. The existing `guide-demo` command and the `greet` method both have tests, so they were not called out.

## Common tasks

### Add tests for a bin command

The error already gives the file name format: `guide-shout.test.mjs`. The naming rule is "manifest command name + `.test.mjs`", optionally with a suffix segment as `guide-shout-<suffix>.test.mjs` (the prefix is the command name, not the entry file name), and the file must live under `scripts/tests/bin/`. Create `scripts/tests/bin/guide-shout-help.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

/** Scenario: run guide-shout with an argument — expect the uppercase greeting on stdout. */
test('guide-shout prints the uppercase greeting', function testShoutGreets() {
  const { stdout } = spawnSync(process.execPath, ['scripts/shout.mjs', 'world'], { encoding: 'utf8' });
  assert.equal(stdout.trim(), 'HELLO WORLD', 'should print HELLO WORLD');
});
```

The suffix segment is optional: `guide-shout.test.mjs` is equally compliant; the legacy hyphen-single `guide-shout-help-test.mjs` and hyphen-plural `guide-shout-help-tests.mjs` are both judged wrong-named and reported with their relative paths. Run `npx eslint .` again — the error about `guide-shout` disappears, leaving only the one about the `shout` method:

```
guide-demo/eslint.config.mjs
  1:1  error  exported entry './greet.mjs' exported method 'shout' lacks test evidence: ……  atb/no-missing-exports-tests

✖ 1 problem (1 error, 0 warnings)
```

The rule only does static analysis; it never actually runs the command. What it looks for is test code that launches the entry file — written directly, or reached through a helper the test actually calls, both count. Merely mentioning the command name in comments or strings, or only reading package.json, does not count.

### Add tests for an exported method

Tests for exported methods go under `scripts/tests/export/`, named after the entry file: the entry is `./greet.mjs`, so the file name is `greet.test.mjs`, or with a suffix segment `greet-<suffix>.test.mjs`. Tests for the same entry can be split into several files by suffix; here we create a separate `scripts/tests/export/greet-shout.test.mjs` for `shout`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shout } from 'guide-demo/greet.mjs';

/** Scenario: pass in a name — expect the uppercase greeting back. */
test('shout produces the uppercase greeting', function testShoutUpper() {
  assert.equal(shout('world'), 'HELLO WORLD', 'should return HELLO WORLD');
});
```

Run `npx eslint .` a third time: no output at all, exit code 0 — every bin command and exported method now has tests.

Note again that only an actual call counts as evidence: a bare import, merely reading the method, or mentioning it in a comment does not count. One method having a test does not cover the other methods of the same entry, so the `greet` test cannot stand in for `shout`.

### Make npm test run the new files too

The built-in Node test runner only matches the globs you give it, so the `test` script must collect the test files under the unified naming:

```json
"test": "node --test \"scripts/tests/**/*.test.mjs\""
```

Verified against the example project: without changing the `test` script, `npm test` reports `tests 0`; with the match above it reports `tests 4` and `pass 4`. Note that the legacy hyphen-single `-test.mjs` and hyphen-plural `-tests.mjs` forms are judged wrong-named by the partition naming validation as of this release — do not place them in the bin/export/config partitions; projects that previously adopted `-test.mjs` should rename their test files and the `test` script glob to `.test.mjs` when upgrading.

### Switch to the full config factory

The configuration above enables only two rules. To use all the rules at once, replace `eslint.config.mjs` with the config factory:

```js
import { createConfig } from 'atb-eslint-plugin/config.mjs';

export default createConfig();
```

The factory enables both `atb/no-missing-bin-tests` and `atb/no-missing-exports-tests` by default (since 1.4.0), so you no longer need to write them by hand; the manual registration shown earlier still applies to projects that do not use the factory, and projects that registered the rule manually see the same rule with the same options after upgrading, so no duplicate diagnostics are produced. For all factory parameters and defaults, see the [README](./README_en.md#configuration-keys-shared-across-rules). The first time you switch to the factory, the example project reports additional problems from other rules (for example, tests that use Node built-in modules directly); those rules are also documented in the README.

## Upgrading from 1.1.0

- **The `browserGlobalsInTest` option has been removed**. The factory no longer accepts it; passing it throws `createConfig does not support the config option: browserGlobalsInTest`. For test files that need browser globals, add per-file global declarations in `eslint.config.mjs`; see the example in the [README](./README_en.md#undefined-name-check-no-undef).
- **Legacy `-test.mjs` and `-tests.mjs` files in the bin/export/config partitions turn wrong-named as of this release**: rename them to `<prefix>.test.mjs` or `<prefix>-<suffix>.test.mjs` and update the `test` script glob to `*.test.mjs`.
