# REQ-20261214-001 界面用例禁止直调写请求和执行命令行替代页面操作，白名单放行

- 状态：submitted（待人工接受）
- 创建：2026-12-13T16:47:11.825Z

## 描述

## 背景与痛点

界面用例应当通过页面元素驱动被测行为。现有规则 `atb/no-fake-page-interactions-in-test` 已有「写请求不能替代交互」的意图，但只覆盖全局 `fetch`、`XMLHttpRequest` 和 `page.evaluate` 里的写请求，拦不住两种写法：

- 直调请求：`environment.http.request('POST', …)`、`page.request.post(…)`、直接用 `liteHttp.request` 发写请求。
- 执行命令行：启动进程运行被测项目的命令，例如 `node scripts/atb.mjs claim …`。

以 agent-team-board 为例，界面用例里已有约 90 处直调写请求，分布在 53 个文件；另有 5 个文件直接执行 `atb` 命令。测试辅助模块的注释写明直调面只用于「装配期经生产接口操作世界」，但没有工具守住。

本单让这两类写法在界面用例里默认报错，只放行白名单里登记的函数。

## 规格

1. 范围：测试目录下 `ui/` 目录内的文件（`<testDir>/ui/**`）视为界面用例，其他目录不受影响。没有 `ui/` 目录的项目（如 litenvi-node）因此不受影响。
2. 默认禁止：界面用例文件里出现下列写法即报 error。一是直调写请求，不论通道：经辅助面 `*.http.request(…)`、`page.request.post/put/patch/delete(…)`、直接使用 HTTP 客户端（含 `litenvi-node/lite-http.mjs`）、全局 `fetch` 或 `XMLHttpRequest`，请求方法为 POST、PUT、PATCH、DELETE。二是启动进程执行被测项目的命令行，例如经 `liteChildProcess` 的 `spawn`、`spawnSync`、`exec` 运行本包 bin。GET 不受限。
3. 白名单：按「模块 + 函数」登记，配置在项目的 `eslint.config.mjs`，经配置工厂参数传入。只有白名单函数的函数体内可以出现上述写法；界面用例调用白名单函数不受限。只按函数名登记无效，必须同时匹配模块路径。
4. 请求方法不是字面量：同文件内能追到字面量的（常量、别名、条件表达式、辅助函数传参）按字面量判；追不到的一律按写请求报错。项目可同时给界面用例只暴露不带方法参数的只读请求函数（如 `http.get`），从结构上消除。
5. 不限制白名单函数的调用位置。页面操作之后再预置数据是正当需求，位置判断不了意图。
6. 落点：扩展 `atb/no-fake-page-interactions-in-test` 或新增规则，留给分析阶段确定。在 `scripts/plugin.mjs` 登记，经配置工厂以 `error` 启用；同步 README 的规则一览与配置键说明；规则行为用真实 ESLint（RuleTester 或 Linter）测试，配置工厂测试覆盖范围与选项。

## 验收标准

- [ ] （待补充）
