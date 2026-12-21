# 更新日志

[中文](./CHANGELOG.md) | [English](./CHANGELOG_en.md)

本文件记录 atb-eslint-plugin 每个版本对使用方可见的变化。规则的完整说明见 [README](./README.md)，功能分类总览见 [FEATURES](./FEATURES.md)，第一次接入请看 [上手教程](./GUIDE.md)。

## 未发布

### 新增

- **`atb/no-undeclared-env-vars` (REQ-20261213-001)**：环境变量「先声明再使用」——代码读写未登记的 `process.env` 变量名（点访问读取与写入含 `=`/`+=`/`??=` 赋值、方括号字面量读写、可解析常量键、解构读取、`delete`）逐处报 error，消息包含变量名。声明清单在所属包 package.json 的自定义字段 `atb.envVars`（字符串数组，逐名精确匹配）；规则自锚定所属包根，monorepo 各包按自身清单自查；清单缺失或没有 `atb` 字段视为空清单，形态非法（非数组或含非字符串项）在装配时明确报错。规则已注册在插件里并随配置工厂默认启用，JS 与 TS 家族各接线 `error`；动态键、整对象操作、别名链与遮蔽 `process` 的影子对象不报告（边界如实声明）。接入项目升级迁移（一次性）：先全仓搜索 `process.env` 把在用变量逐名登记进各自 package.json 的 `atb.envVars`，再升级插件。本包自身已在 package.json 登记 `ATB_DEBUG_CLEANUP`。
- **`playwright` 移入 `atb/no-blacklist-module-imports` 规则内部的固定环境组 (REQ-20261216-002)**：浏览器驱动包 `playwright` 与原生环境模块同级，成为规则内部固定禁令——任何项目、任何 `deniedModules` 配置（含空数组）下，直接加载该包或其子路径（如 `playwright/chromium`）都报错；静态 import、再导出、动态 import、require/createRequire 与 `process.getBuiltinModule` 各加载通道同样命中。唯一例外是 litenvi-node 内置浏览器门面 `scripts/lite-browser.mjs`（随 litenvi 例外登记放行）。同时配置工厂 `createConfig()` 的缺省 `deniedModules` 回归五个原生模块（`node:fs`、`node:http`、`node:https`、`node:child_process`、`node:process`），不再追加 `playwright`。升级指引：升级前传了自定义 `deniedModules`（不含 playwright）的项目，升级后会开始报 `playwright` 违规——请把浏览器驱动改走 `litenvi-node/lite-browser.mjs`；确需自管的项目没有配置豁免口。

## 1.3.0

- 默认模块黑名单新增 `playwright`，直接加载该包或其子路径会触发 ESLint 报错。
- **配置工厂默认接线 `atb/no-missing-exports-tests` (REQ-20261216-001)**：`createConfig()` 产出的根配置块（锚定 `eslint.config.mjs` / `eslint.config.ts`）现在与 `atb/no-missing-config-tests`、`atb/no-missing-bin-tests` 同块接线公开方法覆盖守护，级别 `error`，工厂入参 `testDir` 与 `packageJsonPath` 同名透传给规则选项——走工厂的使用方无须任何配置，`exports` 声明的公开方法没有实际调用证据时 lint 会直接报出。升级影响：此前手动注册过该规则的项目，手动配置与工厂接线同规则同参，flat config 下不产生重复诊断，现有手动配置可保留或删除；此前未接线的走工厂项目会新增诊断，按报错补齐 export 分区约定命名的覆盖用例即可。

### 移除

- 移除 `atb/no-unmanaged-js` 及其具名导出 `unmanagedJs`。曾手动启用的项目须删除对应规则配置。

### 新增

- **默认配置拦截宽松依赖版本范围（REQ-20261215-001）**：`createConfig` 在 package.json 清单块以 `['error', { rangeType: 'pin' }]` 接线第三方规则 `package-json/restrict-dependency-ranges`——registry 依赖写 `^1.1.0`、`~1.1.0` 这类浮动范围即报错（诊断文案指明只接受精确版本），dependencies 与 devDependencies 同受管辖；精确版本（含 `v` 前缀、预发布与构建元数据）与本地 `file:`/`link:` 来源照常放行，`latest` 等 dist-tag 仍由 `atb/no-loose-dependency-specs` 报告、不重复报。该第三方插件此前只提供 JSON parser，本次起在清单块额外注册这一条规则（不继承其 recommended 的其余规则）。接入项目升级后，清单里的浮动范围会新增报错，请先改成精确版本再升级。
- **`atb/no-blacklist-module-imports` 检出全局定时器的直接调用 (REQ-20261211-001)**：受管代码里裸名调用 `setTimeout` / `setInterval` / `setImmediate` / `clearTimeout` / `clearInterval` / `clearImmediate`（名字没有被本文件的局部变量、参数或导入遮蔽），或经 `globalThis` / `global` 成员调用（含方括号取属性）时报错，提示改从 `litenvi-node/lite-timer.mjs` 导入同名函数——这样测试才能冻结时钟、控制定时器。从该门面导入的同名函数（含本地别名）与本文件同名局部实现照常放行。配置工厂传入 `browserDir` 时，该目录下的文件不检查定时器调用（页面定时器由 page.clock 控制）；未配置时没有任何目录被豁免。模块加载检查的范围不变。接入项目升级后 Node 一侧未迁移的裸名调用会新增报错，请先完成迁移再升级插件。
- **新增规则 `atb/no-unregistered-browser-global-export` (REQ-20261217-001)**：浏览器源码（工厂 `browserDir` 目录）向页面全局（`window`、`globalThis`、`self`、`globalThis.window` 及静态别名）写入未登记的自定义接口即报错——点访问、静态方括号键、复合赋值、`++/--`、`Object.assign` 字面量与 `Object.defineProperty` 字面量键逐处检查，动态键等无法静态确定的写入给出可操作指引。合法入口经工厂新选项 `browserGlobalEntries` 按「文件 + 精确属性名 + 用途说明」登记（缺 `browserDir` 不接线），登记仅在登记文件内放行；级别沿用 f_/i_/t_/无前缀公开同一套前缀口径：`f_` 与双下划线形态不得进入页面全局导出面，句柄对象字面量的越级 i_/t_ 成员与生产消费 `t_` 入口分别点名 no-wrong-access-level / no-out-of-level-access。判定口径与登记示例见 [README 的页面全局导出面](./README.md#页面全局导出面no-unregistered-browser-global-export)。

- **配置工厂接入 TypeScript（REQ-20261215-003）**：`createConfig` 把 `**/*.ts` 与 `**/*.tsx` 纳入受管范围——全部 atb 规则块与内置基线规则（`no-undef`、通配符导入禁令等）对 TS 文件生效，判定口径与 JS 相同。TS 家族以独立解析面块覆盖同一批规则（块级 `languageOptions` 隔离），js/mjs/cjs 保持既有 Espree 解析面与三扩展名，检查结果不变。`.ts`/`.tsx` 经运行时依赖 `typescript-eslint` 接线解析器，类型注解、`import type`、枚举、非空断言、类字段访问修饰符、旧式装饰器（`@ccclass`/`@property` 形态）与 `resolveJsonModule` 式 JSON 导入均可解析；`.tsx` 的 JSX 按文件名自动启用。接入步骤与边界说明见 [README 的 TypeScript 项目接入](./README.md#typescript-项目接入)。
- **布局约定对 TS 文件生效（REQ-20261215-004）**：`testDir` 下的 `.ts`/`.tsx` 测试文件受测试纪律规则管辖（`.test.ts` 与 `.test.js` 同一分区与入口纪律）；`browserDir` 下的 TS 文件声明浏览器内置全局，目录外 TS 文件保持 Node 全局；`depsDir` 与八层内置忽略层同样豁免 TS 文件。
- **运行时依赖新增 `typescript-eslint`（MIT）与 `typescript`（Apache-2.0）**：工厂的 TS 解析面经 `typescript-eslint` 统一入口取 parser；`typescript` 是其 peer 伴生依赖（代码内无直接导入）。消费项目应把两者列入自身依赖，接入说明见 README。

### 修正

- **`atb/no-unused-runtime-dependencies-in-package`**：依赖扫描把 `.ts`/`.tsx` 源码计入裸导入收集（此前 TS 项目的依赖只被 TS 文件导入会被误报为死依赖）；运行时依赖出现在其他已使用依赖安装清单的 `peerDependencies` 里时按伴生认定放行（解析器伴生形态，如 `typescript-eslint` 运行时消费 `typescript`），伴生清单缺失时不猜测、照报。
- **`atb/no-unused-exports`**：消费图扫描与相对说明符解析认 `.ts`/`.tsx`（此前 TS 项目的跨文件消费不可见，会误报死导出）。
- **`atb/no-import-cycles`**：模块图对非 JS/TS 目标（如 `resolveJsonModule` 式 JSON 导入）按数据叶子处理，不再报「无法分析依赖」；`.tsx` 参与建图时按扩展名启用 JSX 解析。免扩展名 TS 相对导入暂不建边（显式扩展名 `./x.ts` 完整参与），由下一条需求补齐。
- **`atb/no-undeclared-entry-in-test` / `atb/no-test-case-imports-in-test` / `atb/no-wrong-exports-in-package`**：测试文件识别扩展 `.test.ts`/`.test.tsx`——TS 测试文件与 JS 同分区、同入口纪律与同禁令（bin 覆盖守护的 `-tests.mjs` 固定命名约定不变）。

## 1.2.0

### 新增

- **`atb/no-missing-bin-tests`**：package.json `bin` 声明的每个命令，都必须有用例实际调用它的入口文件。候选用例放在 `<testDir>/bin/`，文件名为 `<入口文件名去掉扩展名>-<后缀>-tests.mjs`（例如入口 `scripts/cli.mjs` 对应 `cli-help-tests.mjs`）。缺少用例时报出命令名和入口文件；只读清单、在注释或字符串里提到命令名、调用的是别的命令，都不算覆盖；多个命令共用一个入口文件时，同一批用例同时覆盖它们。使用配置工厂时默认以 `error` 启用。
- **`atb/no-missing-exports-tests`**：`exports` 声明的每个公开入口，其对外方法都必须有用例实际调用。候选用例放在 `<testDir>/export/`，命名规则同上（例如入口 `./config.mjs` 对应 `config-factory-tests.mjs`）。一个方法有用例不能代替同一入口的其他方法；`export *` 再导出、对象展开、计算键这类无法静态识别的成员，规则会给出可定位的提示，不静默放过。规则已注册在插件里，**不随工厂默认启用**，需要手动注册，写法见[上手教程](./GUIDE.md#第一次使用)。
- 统一的入口测试命名 `<入口名>-<后缀>-tests.mjs`：bin、export、config 三个分区里的这类文件，和原有的 `<名>.test.mjs` 一样接受逐例入口检查；测试之间不能互相导入测试目录内的 `-tests.mjs` 文件。采用该命名时，需把 `*-tests.mjs` 加进自己的 npm `test` 脚本匹配范围。

以上两条规则只做静态分析，不执行被检查的命令、测试或模块。

### 变更

- **移除配置工厂参数 `browserGlobalsInTest`**。此前可以用它让测试目录叠加浏览器全局；现在工厂不再接收该参数，传入会抛出 `createConfig 不支持配置参数：browserGlobalsInTest`。替代做法：需要浏览器全局的文件，在自己的 `eslint.config.mjs` 里按文件追加全局声明，示例见 [README](./README.md#未定义名字检查no-undef)。`browserDir` 参数不受影响，它仍为整个浏览器目录声明浏览器全局。
- `no-undeclared-entry-in-test` 与 `no-test-case-imports-in-test` 识别新的 `-tests.mjs` 命名：这些文件里的用例同样要调用声明的入口，测试文件之间同样不能互相导入。

### 依赖与内部

- 运行时依赖 `litenvi-node` 从 1.1.0 升级到 1.2.0。
- 本包自身的 `npm test` 同时匹配 `scripts/tests/**/*.test.mjs` 与 `scripts/tests/**/*-tests.mjs`。

## 1.1.0 及更早

这两个版本的变更没有在本文件中逐条记录。
