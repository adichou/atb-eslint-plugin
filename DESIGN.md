# atb-eslint-plugin 设计

[中文](./DESIGN.md) | [English](./DESIGN_en.md)

`scripts/plugin.mjs` 注册规则，`scripts/config.mjs` 的 `createConfig` 根据源码所在目录配置适用的规则和全局环境。JavaScript 使用 ESLint 默认解析器，TypeScript 使用 `typescript-eslint` 解析器。`scripts/lib/` 提供模块归因、访问级别和测试分析，供多条规则复用。规则读取源码与配置并给出诊断，受检代码在分析中不会执行。

`browserDir` 内的文件使用浏览器全局环境。页面全局入口按文件和属性名精确登记。生产代码与测试代码沿用公开入口和访问级别约定，规则与配置工厂的使用方式见 [README](./README.md)。
