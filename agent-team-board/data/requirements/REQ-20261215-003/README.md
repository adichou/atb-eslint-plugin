# REQ-20261215-003 配置工厂接入 TypeScript，让 atb 规则检查 .ts 与 .tsx 文件

- 状态：submitted（待人工接受）
- 创建：2026-12-15T02:04:41.138Z

## 描述

背景：atb-eslint-plugin 的配置工厂只把 js、mjs、cjs 列为受管文件，也没有 TypeScript 解析器。TS 项目里即使自己接入 typescript-eslint，atb 规则也不会检查任何 .ts 文件。

目标（分两步中的第一步）：让全部 atb 规则能在 .ts 与 .tsx 文件上运行，规则本身的判定口径不变。

验收标准
1. 工厂把 **/*.ts 与 **/*.tsx 纳入受管范围，并给这些文件接上 typescript-eslint 的解析器；现有 js/mjs/cjs 项目的检查结果不变。
2. 每条规则至少补一组 TS 源码用例，覆盖普通写法与 TS 特有语法（类型注解、import type、枚举、非空断言、类字段的访问修饰符、旧式装饰器、导入 JSON 文件），确认该报的报、不该报的不报；对 TS 语法存在误报或漏报的规则，在本单内逐条修正或在 design.md 记明原因并归到下一步。
3. 全局声明、browserDir、testDir、depsDir 等布局约定对 TS 文件同样生效。
4. typescript-eslint 与 typescript 以运行时依赖引入，License 在白名单内，按开源选型规则登记 licenses.md；是否启用需要项目配置的类型感知解析，在 design.md 给出耗时对比后决定。
5. README 说明 TS 项目怎么接入。

首个消费方：idiom-defense（Cocos Creator 3.8 微信小游戏，TypeScript）。Cocos Creator 3.8 的组件脚本只支持 TypeScript，官方文档写明 JavaScript 只能以插件脚本形式导入，所以该项目不能改成 JS 来适配本插件，只能由本插件支持 TS。它的组件脚本使用 @ccclass / @property 旧式装饰器，并通过 resolveJsonModule 导入配置 JSON，这两项必须能被解析；它的测试用 node --import tsx 直接跑 .ts 文件。

不在本单范围：三个仓库扫描分析库（exports-test-analysis、test-entry-analysis、config-test-analysis）直接调 Espree 解析文件、以及写死的 .mjs 命名约定，由下一条需求处理。

## 验收标准

- [ ] （待补充）
