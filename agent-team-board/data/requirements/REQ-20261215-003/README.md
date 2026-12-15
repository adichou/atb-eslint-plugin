# REQ-20261215-003 配置工厂接入 TypeScript，让 atb 规则检查 .ts 与 .tsx 文件

- 状态：submitted（待人工接受）
- 创建：2026-12-15T02:04:41.138Z
- 类型：需求（配置工厂能力扩展，不涉及界面，无 ui-demo.html）

## 背景

atb-eslint-plugin 的配置工厂（`scripts/config.mjs` 的 `createConfig`）按「仓库布局契约」产出 flat
config，目前只把 js、mjs、cjs 三种扩展名列为受管文件：各规则块的 `files` 全部写死三扩展名 glob，
也没有 TypeScript 解析器。TS 项目里即使自己接入 typescript-eslint，atb 规则也不会检查任何 .ts
文件——文件不落在任何规则块的管辖范围内，等价于整套 atb 规则在 TS 项目里失效。

首个消费方：idiom-defense（Cocos Creator 3.8 微信小游戏，TypeScript）。Cocos Creator 3.8 的组件
脚本只支持 TypeScript，官方文档写明 JavaScript 只能以插件脚本形式导入，所以该项目不能改成 JS 来
适配本插件，只能由本插件支持 TS。它的组件脚本使用 @ccclass / @property 旧式装饰器，并通过
resolveJsonModule 导入配置 JSON，这两类语法必须能被解析；它的测试用 `node --import tsx` 直接跑
.ts 文件。

本单是「让 atb 规则跑在 TS 上」两步中的第一步：让全部 atb 规则能在 .ts 与 .tsx 文件上运行，规则
本身的判定口径不变。不在本单范围：三个仓库扫描分析库（exports-test-analysis、test-entry-analysis、
config-test-analysis）直接调 Espree 解析文件、以及写死的 .mjs 命名约定，由下一条需求处理。

## 痛点

- TS 项目接入 atb 后得到「零违规」的假象：.ts/.tsx 不在任何规则块的 `files` 范围内，真实 ESLint
  连结果对象都不产出，越级访问、吞错、依赖三级链、测试纪律等全部检查静默失效。
- TS 特有语法无法被解析：类型注解、import type、枚举、非空断言、类字段访问修饰符、旧式装饰器、
  resolveJsonModule 式 JSON 导入都不是 Espree 认识的语法，没有 TS 解析器就没有检查的前提。
- 布局约定只覆盖 JS：testDir 的测试纪律、browserDir 的浏览器全局声明、depsDir 的依赖豁免都写死
  三扩展名 glob，TS 文件享受不到同一套布局约定。

## 规格

### 正常流程

- **SPEC-01 受管范围与 JS 兼容**：工厂把 **/*.ts 与 **/*.tsx 纳入受管范围——对这些文件的检查返回受管结果对象（不再「连结果对象都不产」），全部 atb 规则块与内置基线规则（如 no-restricted-syntax 通配符导入禁令）对它们生效，受管范围扩大不改变规则本身对代码的判定口径；现有 js/mjs/cjs 项目的检查结果不变——JS 受管范围、解析面与规则接线保持现状。
- **SPEC-02 TypeScript 解析器接线**：`.ts` 与 `.tsx` 文件接 typescript-eslint 解析器；类型注解、import type、枚举、非空断言、类字段访问修饰符（private/public/protected/readonly）、旧式装饰器（@ccclass/@property 形态）、resolveJsonModule 式 JSON 导入七类语法必须可解析（无致命解析错误）；`.tsx` 的 JSX 语法同样可解析。js/mjs/cjs 保持既有 Espree 解析面不变（含 .cjs 按 commonjs 推断、.mjs/.js 按清单 type 推断）。
- **SPEC-03 规则在 TS 文件上正确判定**：atb 规则在 TS 文件上该报的报、不该报的不报——TS 语法本身不构成误报源。对 TS 语法存在误报或漏报的规则，在本单内逐条修正，或在 design.md 记明原因归到下一步；每条规则至少一组 TS 源码用例（普通写法 + TS 特有语法）由开发阶段补齐并登记。
- **SPEC-04 布局约定对 TS 文件同样生效**：全局声明（no-undef 与 Node/浏览器 globals）、testDir、browserDir、depsDir 对 `.ts`/`.tsx` 同一约定——testDir 下 TS 测试文件受测试纪律规则管辖；browserDir 下 TS 文件声明浏览器内置全局 + 语言内置，目录外 TS 文件保持 Node 全局（未声明名字照报）；depsDir 下 TS 文件随全局忽略层豁免。
- **SPEC-05 运行时依赖与许可**：typescript-eslint 与 typescript 以运行时依赖（dependencies）引入，License 在开源友好白名单内（MIT / Apache-2.0），按开源选型规则在条目 licenses.md 登记；是否为项目配置启用类型感知解析（projectService/tsconfig），在 design.md 给出耗时对比后决定。
- **SPEC-06 README 说明 TS 项目接入方式**：消费方按 README 即可完成 TS 项目接入（依赖、配置调用与布局约定说明）。

### 异常流程

- `.ts`/`.tsx` 不得以「降级为 JS 解析」的方式处理：接错解析面（如 Espree 检查 TS 文件、或 .tsx 未
  启用 JSX）会表现为致命解析错误，七类 TS 语法样本无 fatal 是验收线（SPEC-02）。
- 规则级误报（如 import type 被记为死导入、类方法被访问级别规则误报）不属于解析错误，由 SPEC-03 的
  逐规则矩阵把关；本单登记的红灯用例只断言解析面与代表性规则行为，规则级风险清单见 design.md。
- depsDir 与八层内置忽略层下的 TS 文件与 JS 同口径：不产出结果对象。

### 界面展示

不涉及界面改动：本需求是配置工厂能力扩展（ESLint flat config 的受管范围与解析器接线），不产生任何
用户界面变化，无需 ui-demo.html 演示；正文中出现的「布局」均指仓库布局契约（目录角色与受管文件
范围），不是界面布局。

### 验收条件

- [ ] SPEC-01：真实 ESLint 对 .ts/.tsx 返回受管结果，atb 基线规则在 TS 文件上生效（SC-01、SC-02）；
      js/mjs/cjs 检查结果不变由既有用例全量护栏。
- [ ] SPEC-02：七类 TS 特有语法与 .tsx 的 JSX 无致命解析错误，js/mjs/cjs 解析面不变（SC-03）。
- [ ] SPEC-03：代表性规则在 TS 文件上该报的报、不该报的不报（SC-04、SC-05）；逐规则 TS 用例矩阵由
      开发阶段补齐登记，误报/漏报规则逐条修正或记明归到下一步。
- [ ] SPEC-04：testDir / browserDir / 全局声明对 TS 生效（SC-06、SC-07）；depsDir 豁免为护栏行为。
- [ ] SPEC-05：typescript-eslint 与 typescript 在 dependencies（SC-08），licenses.md 登记供人工核对。
- [ ] SPEC-06：README 增补 TS 项目接入说明（SC-09）。
