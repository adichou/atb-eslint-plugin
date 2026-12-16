# 更新日志

[中文](./CHANGELOG.md) | [English](./CHANGELOG_en.md)

本文件记录 atb-eslint-plugin 每个版本对使用方可见的变化。规则的完整说明见 [README](./README.md)，功能分类总览见 [FEATURES](./FEATURES.md)，第一次接入请看 [上手教程](./GUIDE.md)。

## 未发布

- 默认模块黑名单新增 `playwright`，直接加载该包或其子路径会触发 ESLint 报错。

### 移除

- 移除 `atb/no-unmanaged-js` 及其具名导出 `unmanagedJs`。曾手动启用的项目须删除对应规则配置。

### 新增

- **配置工厂接入 TypeScript**：`createConfig` 把 `**/*.ts` 与 `**/*.tsx` 纳入受管范围——全部 atb 规则块与内置基线规则（`no-undef`、通配符导入禁令等）对 TS 文件生效，判定口径与 JS 相同。TS 家族以独立解析面块覆盖同一批规则（块级 `languageOptions` 隔离），js/mjs/cjs 保持既有 Espree 解析面与三扩展名，检查结果不变。`.ts`/`.tsx` 经运行时依赖 `typescript-eslint` 接线解析器，类型注解、`import type`、枚举、非空断言、类字段访问修饰符、旧式装饰器（`@ccclass`/`@property` 形态）与 `resolveJsonModule` 式 JSON 导入均可解析；`.tsx` 的 JSX 按文件名自动启用。接入步骤与边界说明见 [README 的 TypeScript 项目接入](./README.md#typescript-项目接入)。
- **布局约定对 TS 文件生效**：`testDir` 下的 `.ts`/`.tsx` 测试文件受测试纪律规则管辖（`.test.ts` 与 `.test.js` 同一分区与入口纪律）；`browserDir` 下的 TS 文件声明浏览器内置全局，目录外 TS 文件保持 Node 全局；`depsDir` 与八层内置忽略层同样豁免 TS 文件。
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
