# REQ-20261216-001 在 createConfig 中统一启用 bin 与 exports 测试覆盖检查

- 状态：accepted（已接受，待移入计划）
- 创建：2026-12-16T01:34:14.026Z

<!-- atb:root-docs README.md README_en.md FEATURES.md FEATURES_en.md GUIDE.md GUIDE_en.md CHANGELOG.md CHANGELOG_en.md -->

## 背景

atb-eslint-plugin 对使用方有两种接入形态：手动注册单条规则，或调用公开配置工厂 `createConfig()`（`scripts/config.mjs`）一次拿到整套 flat config——工厂是推荐的最佳模板形态，规则接线、目录角色和解析面都由它统一给出。

清单与覆盖守护一族的三条规则里，工厂的现状不一致：

- `atb/no-missing-config-tests`（配置文件守护）与 `atb/no-missing-bin-tests`（bin 命令调用证据）已接在工厂产出的根配置块上（锚定 `eslint.config.mjs` / `eslint.config.ts` 双形态），并从工厂透传目录参数；
- 同族的 `atb/no-missing-exports-tests`（公开入口方法调用证据）只注册在插件里，工厂没有接线——README 与 FEATURES 明确写着它「不随工厂默认启用，需要手动启用」。

本仓自己也直接使用工厂：根 `eslint.config.mjs` 的全部内容就是一次 `createConfig()` 调用。因此工厂补齐接线后，本仓自检 lint 会同步启用这条检查。

相关背景两条：

- REQ-20261212-001 已为 `config.mjs` 入口建立了 export 分区覆盖用例先例（`scripts/tests/export/config-factory-tests.mjs`），覆盖文件的命名约定单一来源在 `scripts/lib/naming-conventions.mjs`。
- REQ-20261214-003（统一 bin、config、export 三个分区的测试文件命名）截至本分析时仍为 submitted、未落地。本单迁移用例的文件命名按实现时 `naming-conventions.mjs` 现行约定执行；若该单先行合入，命名跟随其统一后的口径，不需要在本单重复实施（见未覆盖范围 UC-01）。

## 痛点

1. **覆盖守护只有一半。** 走工厂的使用者有了「配置必须有守护测试」「bin 命令必须有调用证据」的保障，但「公开入口的每个对外方法必须有实际调用证据」这条同族检查缺席。往 `exports` 里新增公开面（比如新增一个规则文件）后，即使没有任何用例真正调用它，lint 仍然全绿——入口覆盖守护的承诺在工厂路径上落空，使用方必须手动接线才能补上。
2. **本仓自检不同步。** 本仓 lint 经工厂配置执行，工厂不接线 exports 检查，本仓自身同样测不出「公开方法缺调用证据」的缺口；要启用只能绕开工厂往根配置手写规则块，与「本仓直接使用工厂配置」的现状冲突。
3. **选项接不上。** 规则支持 `testDir` 与 `packageJsonPath` 两个相对路径选项，工厂已有同名入参，但 exports 规则拿不到透传，自定义目录 / 清单布局的使用者手动接线时只能自己再写一遍。

## 规格

（先正常后异常；每条规格附可观察的验收条件。本条目只改 ESLint 配置产出的规则接线与文档口径。）

### 正常流程

**SPEC-01 createConfig 缺省接线 exports 覆盖检查（error）**

调用 `createConfig()` 不传任何参数时，产出的 flat config 里 `atb/no-missing-exports-tests` 被接线为 `error`：

- 接线块锚定根配置文件双形态 `['eslint.config.mjs', 'eslint.config.ts']`（与 `atb/no-missing-config-tests`、`atb/no-missing-bin-tests` 同一块）；
- 该规则在全部产出中恰好接线一处（同一规则不出现在多个块，不产生覆盖语义）；
- 缺省选项为透传形态 `['error', { testDir: 'scripts/tests', packageJsonPath: 'package.json' }]`；
- 行为可验证：对内存夹具项目（`package.json` 的 `exports` 把 `.` 指到导出了公开方法 `create` 的入口文件、项目内无任何约定命名覆盖用例），用真实 ESLint 检查夹具根配置文件，`atb/no-missing-exports-tests` 报 `missingExportsMethod`、指出入口子路径与方法名。

**SPEC-02 工厂入参透传目录与清单选项**

`createConfig({ testDir, packageJsonPath })` 把两个值原样透传给 exports 规则：

- 结构：接线块内规则选项为 `['error', { testDir: <传入值>, packageJsonPath: <传入值> }]`；
- 行为（读面真实生效）：夹具项目用自定义布局——锚定 `package.json` 之外把 exports 声明放在自定义清单（如 `configs/manifest.json`）、覆盖用例分区用自定义 `testDir`（如 `custom/tests`）——规则读自定义清单枚举入口、只认自定义分区里的覆盖证据：缺省分区里放再合规的覆盖用例也不算数，无覆盖时照报；自定义分区里放合规命名且实际调用该方法的用例时放行；
- 边界澄清：`packageJsonPath` 只决定规则读哪份清单拿 exports；包根锚定（受检文件向上找最近 `package.json`）是规则内置口径，夹具根仍须有 `package.json`，不受该入参影响。

**SPEC-03 bin 接线保持并与 exports 共存**

既有 bin 接线不变（`atb/no-missing-bin-tests` 接线为 `['error', { testDir }]`，与 config 守护同块）。一次 `createConfig()` 调用里两规则同时生效：夹具项目同时缺 bin 命令用例与 exports 方法覆盖时，用真实 ESLint 检查同一份产出配置，两条规则各自报告自己的缺口，互不挤占。

**SPEC-04 本仓自检闭环**

接线完成后（本仓根配置即 `createConfig()` 调用），本仓 lint 与测试全绿：

- `npm run lint` 无 `atb/no-missing-exports-tests` 诊断：公开入口的全部对外方法都有 export 分区约定命名用例的实际调用证据。分析时实测：按本单接线后，本仓会新增 35 条「公开方法 `create` 缺少测试证据」诊断，全部来自 `./rules/*.mjs` 通配入口（35 个规则文件各 1 条）；`config.mjs` 入口已由 `config-factory-tests.mjs` 覆盖，plugin.mjs 两个入口（`.` 与 `./plugin.mjs`）没有可静态识别的可调用成员，均不报；
- 迁移 / 新增的覆盖用例文件被 `npm test` 现有发现配置发现并通过（`scripts/tests/**/*.test.mjs` 与 `scripts/tests/**/*-tests.mjs` 两个通配已覆盖 `-tests.mjs` 形态），不修改 npm test 发现配置；
- 覆盖文件命名按实现时 `naming-conventions.mjs` 现行约定（`<入口名>-<非空后缀>-tests.(mjs|ts|mts|cts)`，放在 `testDir` 的 `export` 分区；REQ-20261214-003 落地后按其统一命名，见 UC-01）；
- 不修改规则实现（`scripts/rules/`）、命名约定单一来源（`scripts/lib/naming-conventions.mjs`）与清单里两条规则的既有声明。

**SPEC-05 使用方文档与变更记录同步**

工厂默认启用范围变了，使用方文档口径同步（中英文各一份同步改）：

- `README.md`：规则清单里 exports 规则的「需要手动启用」改为「使用配置工厂时默认启用」；规则表「不随工厂默认启用」的说法与「公开方法覆盖守护」节的接入说明同步改写；
- `FEATURES.md`：规则表「需手动启用」标注与「工厂默认启用的内容」清单补上 exports 检查；
- `GUIDE.md`：「工厂会默认启用 no-missing-bin-tests……exports 仍需按前面的写法手动注册」段落改写为两规则都默认启用（手动注册示例可保留为「不经工厂的接法」）；
- `CHANGELOG.md`：当前开发版本节（现为 1.3.0）记录工厂默认接线 exports 检查与升级影响——此前手动注册过的项目，手动配置与工厂接线同规则同参、不产生重复诊断，可保留或删除；
- `API-export.md` 不需要改：其表格没有「是否随工厂接线」列，两个选项已如实列出。

### 异常流程

- **工厂未知入参拒绝行为不变**：接线不新增工厂入参（`testDir`、`packageJsonPath` 都是既有入参），传入未知入参仍抛 `TypeError`（既有护栏用例已覆盖拒绝形态，本单不新增断言）。
- **无 exports 声明或清单不可读的项目**：规则内置「存在才要求」口径——清单读不到时不设要求，接线后不产生误报；包根没有 `package.json` 时规则不锚定，同样不报。该口径属规则自身行为，本单不重复验证（见 UC-03）。
- **清单存在但入口目标缺失或成员无法静态识别**：规则给出 `unresolvableEntry` / `unresolvableMembers` 可定位提示，属规则既有行为，工厂接线不改变它。
- **手动注册过的下游项目升级**：手动配置与工厂接线是同规则同参，flat config 下同一文件同一规则按块序取一个生效配置，不产生重复诊断；升级后新增的诊断只出现在「此前没接这条规则」的项目上，属规则本意（见 UC-02）。

### 界面展示

不涉及界面改动：本条目只调整 ESLint 配置工厂产出的规则接线与使用方文档口径，不新增或修改任何界面布局、控件与交互，无需界面演示文件。

### 验收条件

- [ ] **AC-01（SPEC-01）**：真实 ESLint 仅用 `createConfig()` 缺省产出的配置检查夹具根配置，无覆盖证据的公开方法被 `atb/no-missing-exports-tests` 报告；本单登记的 5 个红灯用例全部转绿，既有用例保持绿。
- [ ] **AC-02（SPEC-02）**：自定义 `testDir` 与 `packageJsonPath` 的夹具项目上，检查指向自定义清单与自定义分区——缺省分区的合规覆盖不算、自定义分区的合规覆盖放行。
- [ ] **AC-03（SPEC-03）**：同一份 `createConfig()` 产出使 bin 与 exports 两规则同时真实报告各自缺口；bin 接线形态与现状一致（`['error', { testDir }]`）。
- [ ] **AC-04（SPEC-04）**：本仓 `npm run lint` 通过（无 no-missing-exports-tests 诊断），`npm test` 通过且新增覆盖用例被现有通配发现；规则实现、命名约定单一来源与 npm test 发现配置未被修改。
- [ ] **AC-05（SPEC-05）**：README / FEATURES / GUIDE / CHANGELOG 中英文口径同步（工厂默认启用 exports 检查），与实际行为一致。
