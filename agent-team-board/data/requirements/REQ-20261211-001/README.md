# REQ-20261211-001 atb/no-blacklist-module-imports 检出受管代码里对全局定时器的直接调用

- 状态：submitted（待人工接受）
- 创建：2026-12-10T16:20:50.908Z

## 描述

atb-eslint-plugin 的 no-blacklist-module-imports 规则已经禁止全部受管 JS 导入 node:timers 等原生环境模块，但它只检查模块加载：直接调用全局的 setTimeout / setInterval 等（不经 import）不在检查范围内，规则 README 也写明「定时器全局对象不在本规则中全面封禁」。结果是源码里只要不 import timers，就可以一直用全局定时器，测试侧的 lite-timer 虚拟时钟管不到这类等待。本单让这条规则补上对全局定时器直接调用的检查（裸名、globalThis 成员等写法），从 litenvi-node/lite-timer.mjs 导入的同名函数照常放行。浏览器代码不纳入：浏览器代码里的定时器由测试用页面假时钟 page.clock 控制，页面代码不必改动，配置了浏览器代码目录（browserDir）时该目录不检查。规则对其余受管 JS 生效，接入方升级后 Node 一侧的存量调用会报错，需先迁移再升级。`agent-team-board` 的迁移已立项，和本单配对（见下文「配对关系」）。

### 背景

- `atb/no-blacklist-module-imports` 是本仓库（`atb-eslint-plugin`）的一条规则，对接入项目里全部受管 JS 启用。它把 `fs`、`http`、`child_process`、`timers` 等原生环境模块列为禁止导入（连带 `node:` 前缀和子路径），目的是让源码统一走 `litenvi-node` 提供的门面，这样测试才能替换这些能力。
- `lite-timer` 是 `litenvi-node` 的定时器门面：源码从它导入 `setTimeout` 等同名函数，线上行为与原生一致；测试把时钟切成虚拟时钟后，这些定时器就由测试推进，不再真实等待。
- 本单最初登记在 `agent-team-board` 项目的看板上（单号 REQ-20261211-002），后移到本项目的看板。起因见下一节。

### 痛点

规则只查「有没有导入模块」，查不到「直接调用全局函数」。源码只要不写 `import ... from 'node:timers'`，直接用全局的 `setTimeout` 就不会被拦。规则 README 自己写明了这个边界：「本规则限制模块加载，不等同于禁止全部全局 API……定时器全局对象不在本规则中全面封禁」。

实际例子（来自 `agent-team-board` 项目）：它的 `scripts/atb.mjs` 里有个等待函数写的是 `new Promise((r) => setTimeout(r, ms))`，lint 不报错。因为等待用的是原生定时器，测试的虚拟时钟管不到它，两条只验证缺省端口的测试用例只能真实等，分别耗时约 10 秒和 20 秒。

现有的两条定时器规则 `no-fixed-sleep-in-test` 和 `no-custom-timers-in-test` 能认出这种写法，但只开在测试目录，对源码不起作用。

### 规格

1. `atb/no-blacklist-module-imports` 在现有「模块加载检查」之外，增加对全局定时器直接调用的检查，覆盖除浏览器代码目录以外的全部受管 JS（浏览器代码目录见第 7 条；原有的「模块加载检查」范围不变，仍是全部受管 JS）。
2. 检查的调用写法：
   - 裸名调用：`setTimeout(...)`、`setInterval(...)`、`setImmediate(...)`、`clearTimeout(...)`、`clearInterval(...)`、`clearImmediate(...)`，且这个名字没有被本文件的局部变量、参数或 import 遮蔽；
   - 全局对象成员调用：`globalThis.setTimeout(...)`，以及方括号取属性的等价写法。
3. 放行的情况：
   - 名字来自 `litenvi-node/lite-timer.mjs` 的导入（按导入来源判断，本地别名不影响放行）；
   - 名字是本文件内定义的局部函数或参数（与调用处同名的自定义实现不算全局定时器）。
4. 报错信息说明两件事：这里直接调用了全局定时器；应改为从 `litenvi-node/lite-timer.mjs` 导入。
5. 规则文档（README 的规则表和选项说明）同步更新，删掉「定时器全局对象不在本规则中全面封禁」的表述。
6. 规则行为测试放在 `scripts/tests/export/`，覆盖上面第 2、3 条的每种写法。
7. 浏览器代码不检查全局定时器调用：配置工厂已启用了浏览器代码目录（`browserDir` 选项）时，该目录下的文件继续允许直接调用 `setTimeout` 等全局定时器。原因是浏览器代码里的定时器由测试用页面假时钟（Playwright 的 `page.clock`）控制，页面代码不需要为它做任何改动，没有改走 `lite-timer` 的必要。`browserDir` 未配置（缺省空字符串）时不豁免任何目录。

### 范围：浏览器代码不纳入

规则生效后，接入项目 Node 一侧的现有直接调用会报错。以 `agent-team-board` 为例，登记时的盘点如下（统计的是调用处数，未逐处核对是否为全局调用）：

| 位置 | 直接调用处数 | 说明 |
| --- | --- | --- |
| `scripts/atb.mjs`、`scripts/lib/git-flow.mjs`、`scripts/lib/refine-verification.mjs` | 4（3 个文件） | 已显式从 `lite-timer` 导入，规则不会报 |
| `scripts/lib/scheduler.mjs`、`scripts/lib/codex-adapter.mjs`、`scripts/lib/cron-tasks.mjs` | 20（3 个文件） | 有意写裸名、由测试侧注入遮蔽，规则会报，见下一节 |
| `scripts/server.mjs` 与 `scripts/lib` 其余 7 个文件 | 20（8 个文件） | 既没导入也没注入，规则生效后需要迁移 |

合计 44 处、14 个文件（2026-12-12 重新盘点；2026-12-11 首次盘点时是 41 处）。迁移立项见 `agent-team-board` 的 REQ-20261212-004。
| `scripts/web` | 85（11 个文件） | 浏览器一侧，不纳入本单 |

浏览器代码的处理方式已定（2026-12-11，人工决定）：浏览器代码里的定时器用页面假时钟 `page.clock` 控制，不改走 `lite-timer`，规则也不检查浏览器代码目录。

这样定的理由：

- `page.clock` 是 Playwright 提供的页面假时钟。装上之后页面里的定时器和时间读数都由测试控制，页面代码不用做任何改动。
- `lite-timer` 是 Node 一侧的门面，浏览器代码用不了。
- `agent-team-board` 已经在把界面测试的时钟统一到 `page.clock`（该项目看板 REQ-20261208-006），本单的做法与它一致。

存量 Node 一侧调用的迁移不在本仓库做：规则发版后，接入方升级依赖时这些位置会报 lint 错误，接入方需要先迁移完再升级，迁移工作在接入方各自立项。

### 配对关系

| 项目 | 单号 | 内容 |
| ---- | ---- | ---- |
| atb-eslint-plugin（本单） | REQ-20261211-001 | 让 lint 规则检出对全局定时器的直接调用 |
| agent-team-board | REQ-20261212-004 | 升级插件之前，把 Node 一侧的这类写法迁移到 lite-timer |

顺序：本单实现并发版 → `agent-team-board` 完成迁移 → `agent-team-board` 升级插件版本。

### 规格里需要先定的一点：测试侧注入的写法怎么算

`agent-team-board` 盘点存量时发现（2026-12-12，Node 一侧 44 处、14 个文件），有一类写法和本单规格第 2、3 条冲突：

- 它有三个源码文件（`scripts/lib/scheduler.mjs`、`scripts/lib/codex-adapter.mjs`、`scripts/lib/cron-tasks.mjs`，共 20 处）**有意写裸名**，文件里不写导入语句，由测试用模块加载钩子在源码头部塞入一条 `litenvi-node/lite-timer.mjs` 的导入，把裸名遮蔽掉。这是该项目 REQ-20261208-006 定下的做法。
- 按本单规格，裸名调用且没有从 `lite-timer` 导入就报错，这三个文件会被全部报出来。

两种处理办法，取决于 `agent-team-board` 那边怎么迁：

- 那边改成显式导入并撤掉注入钩子（`agent-team-board` REQ-20261212-004 建议这样做）：本单规格不用改。
- 那边保留注入写法：本单的规则需要增加“按文件豁免”的配置，规格第 3 条要补一项，验收要加对应用例。

**已定（人工确认，2026-12-17）**：`agent-team-board` 那边选了改成显式导入并撤掉注入钩子（其 REQ-20261212-004 选甲）。因此本单规格不用改：规则不需要“按文件豁免”的配置，规格第 3 条维持“不需要按文件豁免”。

### 发布顺序

本单不需要 `litenvi-node` 先发版：新规则只分析源码文本，判断“名字是不是从 `litenvi-node/lite-timer.mjs` 导入的”也只看导入语句里写的来源，不需要调用 `litenvi-node` 的任何能力。`litenvi-node` 出现在这个顺序里，是因为本仓库把它列为依赖（当前 1.1.0，本仓库自己的测试会用到），它有改动时要排在最前面发；本单没有改它，所以这一单实际的顺序只有两步：本仓库发新版本 → `agent-team-board` 迁移后升级。

## 验收标准

- [ ] 受管代码里出现裸名 `setTimeout(...)` 等六种全局定时器调用时报错，规则 ID 为 `atb/no-blacklist-module-imports`。
- [ ] `globalThis.setTimeout(...)` 及方括号取属性的等价写法同样报错。
- [ ] 从 `litenvi-node/lite-timer.mjs` 导入的 `setTimeout` 被调用时不报错，使用本地别名时也不报错。
- [ ] 与定时器同名的本文件局部函数或参数被调用时不报错。
- [ ] 配置了 `browserDir` 时，该目录下的文件里直接调用 `setTimeout(...)` 不报错；未配置 `browserDir` 时没有目录被豁免。
- [ ] 用一段含 `new Promise((r) => setTimeout(r, ms))` 的夹具代码运行 lint，能报出其中的 `setTimeout` 调用（最初写的是对 `agent-team-board` 的 `scripts/atb.mjs` 运行 lint，但该文件已随它的 REQ-20261211-001 改为从 `lite-timer` 导入，不再触发，改用夹具）。
- [ ] README 的规则说明与第 5 条规格一致。
- [ ] 本仓库 `npm test` 通过。
