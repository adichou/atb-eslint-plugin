# 功能一览

[中文](./FEATURES.md) | [English](./FEATURES_en.md)

atb-eslint-plugin 是一套 ESLint 规则，管两件事：**代码里的接口谁能用**，以及**测试怎么写才算测了真东西**。本页按这两件事归类，列出每条规则管什么，方便快速找到需要的规则。每条规则的完整判定口径和配置项见 [README](./README.md)，本版新增的内容见 [更新日志](./CHANGELOG.md)，第一次接入请看 [上手教程](./GUIDE.md)。

1.4.0 版统一 bin、export、config 三个分区测试用例的命名，并新增统一的环境变量登记与行内禁用指令登记审查。本次版本的变化见 [更新日志](./CHANGELOG.md#140)。

## 接口谁能用

用文件名前缀表示接口级别：无前缀是公开接口，`i_` 是包内同侧协作，`t_` 是测试专用，`f_` 是文件私有。

| 规则 | 管什么 |
| --- | --- |
| `atb/no-out-of-level-access` | 不越级使用接口：`f_` 不能跨文件用，`i_` 不能跨包用、生产和测试两侧不能互相用，生产代码不能用 `t_` |
| `atb/no-wrong-access-level` | 导出的名字前缀要与实际用途一致：非导出方法用 `f_`，对外测试接口用 `t_` 并登记入口，公开导出必须位于 package.json 声明的入口 |
| `atb/no-business-imports-in-lib` | 内部库只能依赖库内模块、Node 内置模块和已声明的依赖（需手动启用） |
| `atb/no-import-cycles` | 包内模块不能成环 |

## 依赖从哪里来

| 规则 | 管什么 |
| --- | --- |
| `atb/no-undeclared-dependencies-imports` | 导入的包必须在 package.json 里声明；开发路径（测试、构建工具、根配置）可以用 devDependencies |
| `atb/no-loose-dependency-specs` | 依赖版本不能用 `latest` 这类 dist-tag 浮动标签；`^`、`~` 等浮动范围由工厂接线的 `package-json/restrict-dependency-ranges` 报错（默认配置一并生效） |
| `atb/no-blacklist-module-imports` | 原生文件、网络、进程、定时器等模块统一走 litenvi-node 的入口加载，不直接 `import 'node:fs'`；浏览器驱动包 `playwright` 属规则内部固定禁令，任何配置都关不掉（唯一例外是 litenvi-node 内置浏览器门面 `scripts/lite-browser.mjs`）；也不直接调用全局 `setTimeout` 等定时器，统一从 `litenvi-node/lite-timer.mjs` 导入（`browserDir` 浏览器目录除外）；litenvi-node 测试文件的模块豁免按「文件角色 + 命名约定」识别（export 分区统一命名覆盖测试按前缀 lite-os / native-reference 授权），不写死文件名 |
| `atb/no-unregistered-browser-global-export` | 浏览器源码向页面全局（`window` 等）挂自定义接口必须登记入口：未登记写入、`f_` 私有实现上全局、双下划线形态、句柄成员越级与生产消费 `t_` 入口都报；入口经工厂 `browserGlobalEntries` 按「文件 + 属性名」登记（随 `browserDir` 启用） |
| `atb/no-unused-runtime-dependencies-in-package` | 声明了却从未导入的运行时依赖要删掉 |

## 测试怎么写才算数

### 每个用例都要合规

| 规则 | 管什么 |
| --- | --- |
| `atb/no-missing-test-comment` | 用例紧邻注释须逐项标注场景、输入、预期，可选要求 REQ-/BUG- 单号；报错文案自带写法与文档出处 |
| `atb/no-invalid-test-definition` | 用例标题非空，回调是内联的具名函数，完成机制要写对 |
| `atb/no-skip-test-exectution` | 不能用 only、skip、todo 或运行时跳过（规则 ID 的拼写就是如此，沿用既有 ID） |
| `atb/no-invalid-test-assertions` | 必须真的断言，断言要带说明，不能写恒真条件 |
| `atb/no-unawaited-test-operations` | 异步操作要等待结果，不能发起后不管 |
| `atb/no-fixed-sleep-in-test` | 不能靠固定等待（`setTimeout` 睡一会儿）等结果 |
| `atb/no-custom-timers-in-test` | 测试里的模拟时间统一用 `lite-timer`，不自己造时钟 |
| `atb/no-direct-page-clock-in-test` | 页面时钟只经统一入口安装、暂停，暂停后要恢复 |
| `atb/no-unrestored-process-state-in-test` | 改了 `process.env` 等状态，用例内要恢复 |
| `atb/no-unreset-onRun-hooks-in-test` | 注册的 `t_onRun` 命令钩子要在本例复位 |

### 用例要走到声明的入口

| 规则 | 管什么 |
| --- | --- |
| `atb/no-undeclared-entry-in-test` | bin 用例要调用声明的命令，export 用例要使用声明的导出，config 用例要真实读取配置并断言，UI 用例要启动并导航到首页 |
| `atb/no-unregistered-env-values` | 在 ESLint 配置中登记环境变量的名称和用途，检查具名读写、删除、整体读取和动态键。 |
| `atb/no-test-case-imports-in-test` | 测试文件之间不能互相导入 |

### 测试要像真实使用

| 规则 | 管什么 |
| --- | --- |
| `atb/no-fake-page-interactions-in-test` | 不能伪造页面交互：不写响应桩、不用 `page.evaluate` 回调内的 fetch 写请求代替用户操作（直接调全局 `fetch`/`XMLHttpRequest` 需显式开启 `banDirectHttp`，默认关闭）、不强制点击 |
| `atb/no-external-reference-in-page-evaluate` | `page.evaluate` 回调里只能用浏览器内置和自己的参数，不带页面内部名字 |
| `atb/no-observation-data-write-in-test` | 不能修改登记的观察接口返回的数据 |
| `atb/no-uncleanup-injection-in-test` | 用例里的持续注入（监听、剪贴板等）要在本例内清理 |
| `atb/no-unmocked-litenvi-in-test` | 用 litenvi 门面要先装配，用完要复位 |
| `atb/no-business-replacement-in-test` | 不能替换本项目的业务方法；环境装配数据可以改 |

### 声明了的东西都要有测试

这一组从清单出发反向核对。前面几组都从用例出发，检查用例写得对不对；这里检查的是「你对外提供的东西，有没有测试在用」。

| 规则 | 管什么 |
| --- | --- |
| `atb/no-missing-config-tests` | 根 ESLint 配置、package.json 和 hook 配置，都要有读取并断言关键字段的守护测试；守护测试统一命名 `<配置名>[-<后缀>].test.mjs`（后缀段可省），分区内的旧连字符形态测试文件按相对路径逐个点名 |
| `atb/no-missing-bin-tests`（1.2.0 新增） | `bin` 声明的每个命令，都要有用例实际调用它的入口文件；用例统一命名 `<命令名>[-<后缀>].test.mjs`（后缀段可省，前缀取命令名），分区内的旧连字符形态测试文件按相对路径逐个点名 |
| `atb/no-missing-exports-tests`（1.2.0 新增） | `exports` 声明的每个公开入口，其对外成员都要有覆盖证据（按访问级别区分：无前缀公开成员与 `t_` 测试专用成员要求证据——可调用成员实际调用、访问器（`get`）与只读数据属性的读取即算，ESM 默认导入与动态导入命名空间的成员调用与具名导入同等采信；`i_` 包内成员不要求也不报，越级导出的 `f_` 成员归访问级别规则）；用例统一命名 `<入口名>[-<后缀>].test.mjs`（后缀段可省），分区内的旧连字符形态测试文件按相对路径逐个点名（litenvi-node 身份的 `native-reference` 守护名不判错名）；使用配置工厂时默认启用（1.4.0 起） |

## 没用的代码要清掉

| 规则 | 管什么 |
| --- | --- |
| `atb/no-unused-exports` | 导出了却没人用的要删 |
| `atb/no-unused-file-private-codes` | 文件内没人用的 `f_` 绑定要删 |
| `atb/no-unused-imports` | 导入了却没用的要删 |
| `atb/no-silent-catch` | 不能写空的 `catch`，异常至少要处理或记录 |

## 包的入口面要干净

| 规则 | 管什么 |
| --- | --- |
| `atb/no-wrong-exports-in-package` | package.json 的 `main`、`exports` 不能暴露可执行测试文件和构建工具 |

## 一次配好：配置工厂

`createConfig()` 按项目的目录布局把规则组合好，大部分项目只需一行：

```js
import { createConfig } from 'atb-eslint-plugin/config.mjs';

export default createConfig();
```

工厂默认启用的内容：

- 按目录划分身份：测试目录 `testDir`、依赖目录 `depsDir`，其余按生产代码处理。
- 按环境声明全局变量：默认 Node 全局；设置了 `browserDir` 后，该目录用浏览器全局。未定义的名字一律报错。
- 三条 package.json 相关的 atb 规则与第三方范围政策规则 `package-json/restrict-dependency-ranges`（`^`/`~` 浮动范围照报），以及 **1.2.0 起的 `atb/no-missing-bin-tests`** 与 **1.4.0 起的 `atb/no-missing-exports-tests`**（公开方法覆盖守护，`testDir` 与 `packageJsonPath` 缺省透传）。
- **TS 受管面（1.3.0 起）**：`**/*.ts` 与 `**/*.tsx` 与 JS 同受管、同布局约定，经 `typescript-eslint` 解析（`.tsx` 含 JSX），全部规则对 TS 文件生效；接入步骤见 [README 的 TypeScript 项目接入](./README.md#typescript-项目接入)。

需要时可以传入的常用参数（完整列表见 [README](./README.md#配置键贯穿各规则)）：

| 参数 | 作用 |
| --- | --- |
| `testDir`、`depsDir`、`buildToolDir` | 自定义目录布局 |
| `browserDir` | 指定浏览器环境代码目录 |
| `hooksDir` | Agent 插件的 hook 目录，自动发现 hook 命令和配置 |
| `uiTest` | 页面测试的启动命令和首页路径 |
| `requireItemNumberInTest` | 要求用例注释带 REQ-/BUG- 单号 |
| `referencesDir` | 七条衍生规则的报错文案引用参考文档的目录（缺省 `agent-team-board/runtime/skills/references`） |

不想用工厂也可以手动注册插件、逐条启用规则，写法见 [上手教程](./GUIDE.md#第一次使用)。
