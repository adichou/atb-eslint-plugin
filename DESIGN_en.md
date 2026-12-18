# atb-eslint-plugin design

[中文](./DESIGN.md) | [English](./DESIGN_en.md)

`scripts/plugin.mjs` registers rules. The `createConfig` factory in `scripts/config.mjs` selects rules and globals based on source directories. JavaScript uses ESLint's default parser, and TypeScript uses the `typescript-eslint` parser. Shared code in `scripts/lib/` resolves module references and analyzes access levels and tests. The rules diagnose source and configuration through static analysis.

Files under `browserDir` use browser globals. Each custom page global is registered by source file and exact property name. Production and test code follow the public entry and access-level conventions. See the [README](./README_en.md) for rule and factory usage.
