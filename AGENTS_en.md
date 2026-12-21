# atb-eslint-plugin Development Guide

[中文](./AGENTS.md) | [English](./AGENTS_en.md)

This repository maintains ESLint rules and flat config factories for use by other projects. Rules decide when code violates them, and the config factories decide on which files rules are enabled. Both are behavior that callers depend on. For integration instructions, the rule list, and config options, see [README.md](./README_en.md); for getting-started steps, see [GUIDE.md](./GUIDE_en.md); for feature categories, see [FEATURES.md](./FEATURES_en.md); for version changes, see [CHANGELOG.md](./CHANGELOG_en.md).

## Development Entry Points

- Use Node.js 22.12 or later; run `npm ci` at the repository root to install dependencies.
- Maintain rules in `scripts/rules/`, and reuse the existing module attribution, access level, and test analysis logic in `scripts/lib/`. Prefer fixing existing analysis logic. Static checks only analyze source code and configuration; avoid executing the code under check.
- When adding a rule, update the registration in `scripts/plugin.mjs`. When a rule needs to be enabled by default, wire it into `scripts/config.mjs` for the corresponding file role, and use `error`. This convention also applies to optional config blocks and wired-in ESLint core rules.
- Keep existing rule IDs, options, and public exports compatible. When behavior or configuration changes, update the corresponding README documentation; consumer-visible changes must also be recorded in `CHANGELOG.md`. By default, write new or modified code comments in Chinese.
- Consumer-facing documentation (README, GUIDE, FEATURES, CHANGELOG, and this file) has one copy per language; keep the language switch line under the first-line heading. Only document features actually merged in the current version; features not yet merged must not be described as released.

## Writing and Running Tests

- First add test cases for the behavior you intend to change and confirm they catch the problem, then adjust the implementation. Rule tests go in `scripts/tests/export/`, and config file guard tests go in `scripts/tests/config/`. Coverage and guard tests use the unified naming `<prefix>-<nonempty-suffix>-test.mjs` (the bin prefix is the manifest command name, the export prefix is the entry file name minus its extension, and the config prefix is the config name minus its extension), placed in the partition directory under the corresponding `testDir` (bin, export, config); the suffix must not be omitted, and tests must not import other `-tests.mjs` files inside the test directories.
- Use the real ESLint or Linter through public entry points; verify the rule ID, diagnostics, and, where necessary, position or severity when violations occur, and cover adjacent scenarios that should pass. When project files are involved, prefer reusing the in-memory fixtures from `scripts/tests/lint-fixture.mjs`, and reset them within the lifecycle of each test case.
- When modifying the config factory, verify rule enablement scope, options, and severity in `scripts/tests/export/config-core-test.mjs`. Rules registered only manually should also have behavior tests.
- Run a target file with `node --test scripts/tests/export/<file-name>-test.mjs`. Before delivery, run `npm test`; it runs lint first, then all tests (matching `*-test.mjs`). Fix any problems found, and preserve existing assertions and the lint check scope.
