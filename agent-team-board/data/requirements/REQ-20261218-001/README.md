# REQ-20261218-001 no-business-imports-in-lib：动态加载目标落在 lib 目录内时不报 unresolvedTarget

- 状态：submitted（待人工接受）
- 创建：2026-12-18T01:27:56.588Z

## 描述

### 背景

本插件的规则 `no-business-imports-in-lib`（scripts/rules/no-business-imports-in-lib.mjs）约束「内部库目录」（可配项 `libDir`，默认 `scripts/lib`）内的文件：只能加载库内本地模块、Node 内置模块与清单已声明的运行依赖，不许反向依赖库外业务代码。规则覆盖的加载通道包括静态 import、再导出、动态 `import()`、全局 `require`、`module.require`，以及 `createRequire`（含稳定别名）。

规则的判定分两步：先把加载目标表达式静态求值成一个具体路径（支持字面量、const 别名、模板字符串、字符串拼接、标准 URL/path 构造），再解析该路径、判断是否落在 `libDir` 内。求值失败（目标里有运行时值）时，规则按「未知目标明确报告」直接报 `unresolvedTarget`，并不区分「目标其实在库内」的情况。

真实消费方 agent-team-board 的 `scripts/lib` 需要按运行时参数加载库内文件：`createRequire` 以 lib 目录内的路径为解析基准，加载目标写成「库内静态前缀 + 运行时文件名」（如 `` require(`./stacks/${lang}.mjs`) ``、`require('./registry-' + name)`）。这类加载无论运行时值是什么，目标都拼在库内前缀之后，语义上不违反「内部库不得加载库外业务代码」的本意，但当前实现一律报 `unresolvedTarget` 误报。使用方目前只能等人工决策的豁免口径过渡（关联 REQ-20261218-002 / REQ-20261218-004，2026-12-18 均待人工决策）。

### 痛点

规则在「库内动态加载」这一真实形态上必然误报，消费方要么关闭整条规则、要么逐处行内豁免，内部库边界的自动防护被折扣；而规则只有 `libDir` 一个可配项，没有任何选项能表达「库内动态加载是合法的」，无法靠配置消除误报。

### 规格

规则补上「库内动态加载」的放行判定。以下 `libDir` 均指规则当前生效文件的内部库目录；「解析基准」指加载器实际用来解析相对目标的位置（`require` / `import()` 为当前文件，`createRequire(base)` 为 `base`）；「静态拼接前缀」指目标表达式中位于首个运行时片段之前的静态字符串段（模板字符串首个占位前的 quasi、字符串拼接表达式最左侧的静态字符串操作数）。

#### SPEC-01 正常流程：库内基准 + 库内拼接前缀的动态加载不报诊断

动态加载目标无法完整静态求值，但同时满足以下两个条件时，规则不报任何诊断：

1. 解析基准可确定为 `libDir` 之内——基准是完全可静态求值且位于 `libDir` 内的路径（当前文件自身、`import.meta.url` / `import.meta.dirname` 派生的路径、静态 URL 或绝对路径），或是「`libDir` 内静态前缀 + 运行时片段」拼接的路径（如 `createRequire(path.join(import.meta.dirname, section))`，静态前缀 `import.meta.dirname` 解析后在 `libDir` 内）；
2. 目标表达式含非空、相对路径形态的静态拼接前缀（`./` 或 `../` 开头），且该前缀相对解析基准所在目录解析后仍在 `libDir` 内（如 `` require(`./stacks/${lang}.mjs`) `` 的前缀 `./stacks/`）。

满足时即视为库内加载，目标完整路径不可静态确定不影响放行；不产生 `unresolvedTarget`，也不因文件不存在产生其他诊断。

#### SPEC-02 异常流程：解析基准在库外时维持报告

解析基准可静态确定为 `libDir` 之外（含以库外静态前缀拼接的基准），且目标无法完整静态求值时，维持现状报 `unresolvedTarget`——即使目标静态拼接前缀相对该基准解析后落在 `libDir` 内，也不得因前缀放行（基准不在库内，条件 1 不成立）。基准与目标都完整可静态求值时行为不变（库外目标仍报 `outsideLib`）。

#### SPEC-03 异常流程：拼接前缀越出库边界时维持报告

解析基准在 `libDir` 内，但目标的静态拼接前缀相对基准目录解析后落在 `libDir` 之外（如 `` require(`../business-${name}.mjs`) `` 的前缀 `../`）时，视为条件 2 不成立，维持现状报 `unresolvedTarget`。

#### SPEC-04 异常流程：基准或前缀无法确定时维持现状报告

以下情况均维持现状报 `unresolvedTarget`，不适用放行：

- 解析基准无法静态确定（如 `createRequire(base)` 的 `base` 是纯运行时值，且无库内静态前缀可提取）；
- 目标没有任何静态拼接前缀（纯运行时变量，如 `import(target)`；或模板字符串/拼接的静态首段为空）；
- 目标静态前缀不是路径形态：包 imports 别名（`#` 开头，别名可能映射到包内任意位置，含库外）、裸包名、非 file 协议 URL，均不属于「可与基准拼接的相对路径前缀」。

#### SPEC-05 保持项：既有静态判定与配置面不变

- 静态导入、再导出、可解析常量目标的判定与诊断（`outsideLib` / `undeclaredDependency` / `unresolvedTarget`）完全不变；
- 规则可配项仍只有 `libDir` 一个，不新增豁免清单、选项或注释协议。

#### 边界与残留风险（明确接受）

静态分析不执行代码。SPEC-01 放行后，运行时值若被注入 `..` 段（如 `` require(`./${name}.mjs`) `` 运行时传入 `../business.mjs`），目标可能逃出 `libDir`，规则无法识别——本条目明确接受该残留风险：规则只保证「静态已知部分」落在库内，运行时值的合法性由调用方负责。该风险记入 test-cases.md 的「未覆盖范围」。

## 验收标准

- [ ] SPEC-01：四种放行形态（文件自身基准 + 模板前缀、`createRequire` 静态库内基准 + 拼接前缀、动态 `import()` 模板前缀、库内静态前缀拼接基准 + 模板前缀）在 `libDir` 内均不报任何诊断，对应红灯用例（SC-01～SC-04）转绿；
- [ ] SPEC-02：库外基准的未知目标用例报 `unresolvedTarget`，不因前缀放行；
- [ ] SPEC-03：拼接前缀越出库边界的用例报 `unresolvedTarget`；
- [ ] SPEC-04：纯运行时目标、无静态前缀目标、`#` 别名运行时目标的用例维持报 `unresolvedTarget`；
- [ ] SPEC-05：`scripts/tests/export/no-business-imports-in-lib.test.mjs` 既有用例与配置守护用例全部通过，规则可配项仍仅 `libDir`。
