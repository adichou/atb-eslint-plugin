# 更新日志

[中文](./CHANGELOG.md) | [English](./CHANGELOG_en.md)

本文件记录 atb-eslint-plugin 每个版本对使用方可见的变化。规则的完整说明见 [README](./README.md)，功能分类总览见 [FEATURES](./FEATURES.md)，第一次接入请看 [上手教程](./GUIDE.md)。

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
