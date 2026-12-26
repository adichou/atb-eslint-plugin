# atb-eslint-plugin

[中文](./README.md) | [English](./README_en.md)

相关文档：[更新日志](./CHANGELOG.md) · [功能一览](./FEATURES.md) · [上手教程](./GUIDE.md)

ATB 访问级别与测试边界 ESLint 规则集。解决两个问题：**代码里的接口谁能用**（f_/i_/t_ 前缀级别体系）与**测试怎么写才算测了真东西**（依赖来源、装配纪律、交互真实性）。

适用任何采用该前缀体系的项目（当前：agent-team-board、litenvi-node）。ESLint 9 flat config，Node ≥ 22.12。

本文的「内部库」指 `libDir` 指定的项目内代码目录，默认 `scripts/lib`；第三方依赖由 `depsDir` 指定，默认 `node_modules`。

## 本版变化（1.4.0）


```json
{
  "atb": { "envVars": ["ATB_BODY_LIMIT_BYTES"] }
}
```

- **`atb/no-missing-bin-tests`**：package.json `bin` 里声明的每个命令，都要有用例实际调用它的入口文件。用例放在 `<testDir>/bin/`，文件名写成 `<命令名>[-<后缀段>].test.mjs`（后缀段可省，前缀取清单 bin 的命令名，如命令 `atb` 对应 `atb-help.test.mjs`）；分区内命名不符的测试文件会按相对路径逐个点名。使用配置工厂时默认启用。
- **`atb/no-missing-exports-tests`**：`exports` 声明的每个公开入口，其对外方法都要有用例实际调用（按访问级别区分：无前缀公开成员与 `t_` 测试专用成员要求证据，`i_` 包内协作成员不要求也不报）。用例放在 `<testDir>/export/`，文件名写成 `<入口文件名去掉扩展名>[-<后缀段>].test.mjs`（后缀段可省）（如入口 `./config.mjs` 对应 `config-factory.test.mjs`）；分区内命名不符的测试文件会按相对路径逐个点名。规则已注册在插件里；使用配置工厂时默认启用（1.4.0 起），不经工厂时手动注册，写法见[上手教程](./GUIDE.md)。


## 级别体系

| 前缀 | 级别 | 谁能用 |
| --- | --- | --- |
| 无前缀 | 公开 | 任何调用方 |
| `i_` | 包内同侧协作 | 生产代码之间、测试代码之间分别允许；两侧互访及跨包访问禁止 |
| `t_` | 测试专用 | 仅测试代码路径内的文件（生产引用即报） |
| `f_` | 文件私有 | 仅定义文件内（跨文件一律报） |

测试代码使用三层接口：文件私有实现用 `f_`，本项目测试文件间协作用 `i_`，对外提供的测试接口用 `t_` 并登记在包导入入口。生产代码不能使用测试侧的 `i_`，测试代码也不能使用生产侧的 `i_`；跨包 `i_` 禁止，不能通过别名、解构或再导出绕过。仅本文件使用的函数仍应取消导出并使用 `f_`。第三方 lite 门面的 `t_mock`、`t_unmock` 等真实对外测试 API 保留原名。

`main/exports` 可以精确登记测试辅助模块；可执行 `.test.*` 文件、指向测试目录的 bin 命令及可能暴露测试用例的宽泛模式仍禁止。对外导入面上的 `t_` 允许包外测试消费，不要求仓内调用；该文件中的 `i_` 仍须有本包消费者。定义处的级别注释有标注时必须与接口级别一致。无前缀数据键随句柄，测试内部句柄可提供 `i_` 契约键，对外 `t_` 句柄不能返回 `i_` 成员。


## 规则一览

项目可显式启用 `atb/no-business-imports-in-lib` 检查内部库依赖，全局 `no-restricted-syntax` 只禁止通配符导入。内部库不再全面禁止动态 `import()`：目标明确且属于允许范围时可以使用。

| 规则 | 管什么 |
| --- | --- |
| `atb/no-business-imports-in-lib` | 内部库的静态导入、再导出、动态导入与已识别的 require 共用实际目标检查；允许库内模块、Node 内置与声明的运行/可选/peer 依赖，库外本地目标、未声明依赖及未知目标明确报告；软链接、包自引用、标准条件导出与 imports 别名按实际身份处理 |
| `atb/no-out-of-level-access` | 先禁止跨包文件路径引用和生产文件加载测试目录/可执行测试，再检查 f_ 跨文件、i_ 跨包与生产/测试跨侧访问、t_ 生产消费；跨包必须通过包名与 Node 入口加载，软链接按真实包归属判断。保留模块对象来源，普通返回值不传播接口身份；未知动态目标沿静态边界停止归因 |
| `atb/no-wrong-access-level` | 非导出方法必须 f_；非导出绑定不得用 i_/t_ 前缀；测试内部导出用 i_、对外测试导出用 t_ 并登记入口；公开导出（含 default、类、解构、再导出与 CommonJS）必须位于 main/exports 声明入口，根 eslint.config.mjs 保留内置宿主入口身份，内部文件导出面用 i_；公开入口返回对象中的方法须定义于门面文件，禁止直接展开、返回或挂载非门面工厂的方法；函数返回对象树中显式前缀键的级别须与函数同级或为 f_（无前缀键随句柄不核级）；注释对账：方法紧邻注释的级别标注（私有/内部/测试专用/外部）须与前缀及导出情况一致（缺失不报，原 no-wrong-access-comment 并入） |
| `atb/no-unregistered-browser-global-export` | 浏览器源码（`browserDir` 目录）向页面全局（`window`、`globalThis`、`self`、`globalThis.window` 及静态别名）写自定义接口须按「文件 + 精确属性名」登记入口：未登记写入、f_ 文件私有实现上全局、双下划线未声明级别形态、句柄对象字面量的越级 i_/t_ 成员与生产消费 t_ 入口逐处报告；动态键等无法静态确定的写入给出可操作指引；级别判定与 no-wrong-access-level / no-out-of-level-access 同一套 f_/i_/t_ 前缀口径，页面全局导出面只由本规则核对 |
| `atb/no-unregistered-env-values` | 环境变量按「变量名 + 用途说明」登记后才能读取：`process.env` 的按名读取（点访问、字面量方括号键、无插值模板键、可选链、解构取值含默认值与重命名）逐名核对登记清单，未登记读取报错并给出登记指引，同一变量多处读取逐处报告；整体赋值、实参传递、对象展开、in 检查与带剩余成员的解构按整体读取报一次并指引改写或行内豁免；动态键读取单列诊断；测试与生产统一受检，登记清单所在的根配置自身不检；登记清单在工厂 `envEntries`，项目级生效，精确匹配区分大小写 |
| `atb/no-unregistered-eslint-disable` | ESLint 行内禁用指令集中登记审查：未登记的 `eslint-disable-line` / `eslint-disable-next-line` 按指令列出的每个规则 ID 逐条报告；整文件禁用与范围禁用对（`eslint-disable` / `eslint-enable`）、未指定规则 ID 的全禁与试图禁用本规则的指令一律报错；豁免按「文件 + 规则 ID + 目标行文本」在工厂 `eslintDisableEntries` 登记，一条登记只放行一次，过期登记（源码行或规则 ID 变动、指令已删除、重复残留）报错提醒更新 |
| `atb/no-undeclared-dependencies-imports` | 未声明依赖三级判定链：dependencies(含 optional)→peerDependencies→开发路径文件（testDir、buildToolDir、根配置 eslint.config.mjs 三源并集）+devDependencies；本包自引用（specifier 包名 = 本包名）放行；不设 ignores，不支持忽略 |
| `atb/no-import-cycles` | 按真实 AST 构建本包依赖图：相对路径、包名自引用、再导出和静态动态导入统一解析；字符串、注释与影子 require 不当作依赖；内容变更后缓存失效，成环报告完整链 |
| `atb/no-unmocked-litenvi-in-test` | 测试直接使用需开关的 litenvi 门面时，helper 链内必须有 t_mock/t_install 装配与 t_unmock 复位 |
| `atb/no-skip-test-exectution` | 禁止 only/skip/todo、测试选项和 TestContext 跳过操作缩减执行 |
| `atb/no-invalid-test-definition` | 检查非空标题、内联具名且可唯一引用的回调、测试选项和 done/async 完成机制 |
| `atb/no-missing-test-comment` | 紧邻注释须逐项标注「场景：」「输入：」「预期：」（缺任一项报错并点名缺项），可选要求 REQ-/BUG- 单号；报错文案自带四要素写法与参考文档出处 |
| `atb/no-invalid-test-assertions` | 检查实际断言、非空诊断消息、明显恒真断言和异常匹配条件 |
| `atb/no-unawaited-test-operations` | 检查异步异常断言、子测试、本地 async 操作及页面/轮询断言的 Promise 消费关系 |
| `atb/no-fixed-sleep-in-test` | 禁止页面固定等待、裸定时 Promise 与测试目录的真实 `setTimeout` / `setInterval` / `setImmediate` 调用（含 `globalThis` 成员与 `node:timers` 导入，别名导入按原导入名判断）；`litenvi-node/lite-timer` 导入的同名函数与明确的超时竞赛不报。工厂选项 `fixedSleepAllowedFiles` 可按文件豁免（缺省空清单） |
| `atb/no-direct-page-clock-in-test` | 页面时钟（Playwright `page.clock`）只经统一入口安装与暂停：用例文件里直接 `.clock.install` / `.clock.pauseAt`（挂在任何变量上的该调用形状，含「安装后以 `new Date()` 暂停」的同刻竞态写法）报 error；`fastForward` / `runFor` 推进与 `resume` 恢复放行；暂停须在同一用例或适用收尾钩子配 `resume`，漏配加报。文件内无用例注册的 helper（统一入口的内部实现）不在检查面 |
| `atb/no-custom-timers-in-test` | 测试模拟时间统一使用 `lite-timer`；检查通用时钟注入、自制时钟调用、时钟接口替换及其他虚拟时钟启用 |
| `atb/no-uncleanup-injection-in-test` | 每例的持续注入必须实际调用对应移除函数或由同生命周期的门面卸载清理；仅保存句柄无效，once 仍按契约消费。登记的装配→清理配对按子对象逐对核对（清理须在本例 finally 或 t.after/afterEach 等同生命周期清理钩子，兄弟用例与文件级 after 不能代替本例）：`lite-browser` 的 `t_clipboard.t_mock → t_clipboard.t_unmock`、`t_events.t_watch → t_events.t_unwatch`（定时门面 `t_timer` 随 `lite-browser-timer` 模块退役不再登记配对）；卸载一个子对象不能顶替另一个，剪贴板「写入挂起」装配定名后按同一清单形态追加 |
| `atb/no-fake-page-interactions-in-test` | 禁止响应桩、`page.evaluate` 回调内的 fetch 写请求替代用户操作、force 强制操作和合成 click；直接调全局 `fetch`/`XMLHttpRequest` 的 directHttp 检查需显式开启 `banDirectHttp` 选项（默认关闭），经测试环境句柄发出的写请求不在检查范围；按真实页面来源识别——页面句柄覆盖 playwright 构造链、lite-browser 的 `page()`、用例参数解构 `{ page }` 与夹具对象的 `page` 成员（如 lite-board 夹具的 `f.page`，成员名即契约、不依赖变量名）；`page.evaluate` 回调内的 DOM 合成点击（元素 `.click()`、`dispatchEvent('click')`）与页面对象上的同名操作同一口径 |
| `atb/no-unasserted-page-click-in-test` | 页面用例点击后必须有结果断言：经真实页面句柄（与 no-fake-page-interactions-in-test 同口径）发出的 click、dblclick、tap、check、uncheck、setChecked、fill、selectOption 八种点击类操作，同一用例回调内点击之后必须有实际断言（node:assert 系方法或 expect 链）核对点击带来的结果——点击之前的断言不算覆盖，中间点击由其后的断言一并覆盖，诊断定位在点击调用处并带元素描述；helper 函数体内的点击沿本文件实际调用点归属用例（helper 被多个用例调用时逐个判定），未被调用的 helper 不检查；钩子里的点击、`page.evaluate` 回调内的 DOM 合成点击、非页面句柄上的同名方法与 hover 等清单外操作不检查。点击的真假归 no-fake-page-interactions-in-test，断言质量归 no-invalid-test-assertions，本规则只核对「点击之后有没有断言」这一事实 |
| `atb/no-external-reference-in-page-evaluate` | 页面回调只判「名字来源」：`page.evaluate` / `locator.evaluate` / `$eval` / `evaluateHandle` 的回调里只允许浏览器内置全局、回调自己声明的参数与局部变量、已登记观察接口；页面内部名字（`state` 等）、测试文件导入的辅助模块与外层变量、借 `window` 访问页面属性、`navigator.clipboard`（读写都报）一律报告。字符串形式与无回调不检查；行为的性质（合成点击、回调内发请求）由 no-fake-page-interactions-in-test 负责 |
| `atb/no-undeclared-entry-in-test` | 按每个测试用例检查必需入口（含实际调用的 helper 与适用祖先 hook）：bin 必须调用 package.json bin 或 hooksDir 的 hook JSON 声明的命令文件；export 必须在本例实际使用 exports/main 声明的入口，文件仅有 import 不算本例证据；config 仅允许实际读取已登记配置并对读取结果断言字段（逐例不限定字段，关键字段守护由约定守护用例按文件负责；登记范围含 packageJsonPath、eslint.config.mjs、hooksDir 配置，以及启用 skillsDir 后的一级技能目录下的 SKILL.md——技能守护用例按技能目录名命名，如 skills/litenvi-dev/SKILL.md → config/litenvi-dev-<后缀>.test.mjs，须对读到的原文断言，但不强制每个技能都有守护测试）；ui 必须执行 uiTest.startup 并通过浏览器导航到 http://127.0.0.1:{port}/{index}（index 默认 /，端口可动态）。追踪实际调用的本地 helper，统一相对路径与包自引用的模块来源。export 允许本包公开子进程 API 自测；原生对照仅允许 litenvi-node 内置的原生对照文件（旧守护名 `native-reference.test.mjs` 与统一命名前缀 `native-reference` 的覆盖测试，与模块规则的 litenvi 例外同一识别）；启动本包 bin 始终按命令分区处理。bin 还认可两类调用：一是交付类用例——经子进程执行 `npm pack`（打交付包）或 `npm install`（安装交付包，含 npm 官方别名 `i`、`in`、`ins`、`isntall`、`add`；只认这些子命令，`run`、`test`、`publish` 等不算）后检查产物或安装结果的用例，交付与安装由外部工具完成、本产品不提供对应入口，执行了这类命令就算走过入口，之后对结果的读取与断言由用例运行时保证；二是 Agent 经 lite-ai-agent 宿主实例发起的工具调用（见下文）：Bash / exec_command / Write / Read / Edit / apply_patch，只要同一用例的调用链里见过 initAdapter 就计入入口，不要求命令串是 bin 声明的命令，也不看 hooksDir 与 initAdapter 的 hooks 选项（命令有没有真的执行、钩子有没有真的拦住，由测试运行时的断言证明）。 |
| `atb/no-blacklist-module-imports` | 统一检查生产、测试与工具代码的原生文件、网络、进程、OS、定时器等模块加载，并把浏览器驱动包 `playwright` 列入规则内部固定禁令（与原生环境组同级，任何 `deniedModules` 配置都关不掉，唯一例外是 litenvi-node 内置浏览器门面 `scripts/lite-browser.mjs`）；裸名与 node 前缀、子路径、再导出、常量动态 import、require/createRequire 别名及 getBuiltinModule 共用来源检查。另检查对全局定时器的直接调用：裸名 `setTimeout` / `setInterval` / `setImmediate` / `clearTimeout` / `clearInterval` / `clearImmediate` 与 `globalThis` / `global` 成员（含方括号取属性）报错，从 `litenvi-node/lite-timer.mjs` 导入的同名函数（含本地别名）与本文件同名局部实现放行，`browserDir` 浏览器目录豁免该项检查。仅内置 litenvi-node 必需的模块权限：生产文件按精确路径，测试文件按「文件角色 + 命名约定」识别（export 分区内统一命名覆盖测试按前缀授权，不写死文件名），不开放项目例外配置 |
| `atb/no-business-replacement-in-test` | 禁止测试通过 mock、赋值或 Object 写入替换本项目业务方法；环境装配数据可写 |
| `atb/no-test-case-imports-in-test` | 禁止测试导入或再导出其他 .test.js/.mjs/.cjs 文件；普通 helper 可复用 |
| `atb/no-observation-data-write-in-test` | 禁止修改登记观察接口的返回数据，含副本、别名及共享引用；独立新数据可写 |
| `atb/no-unreset-onRun-hooks-in-test` | 每例的命令 t_onRun 必须在本例或同生命周期清理中复位同一命令，追踪实际 helper 调用及返回的清理函数 |
| `atb/no-unrestored-process-state-in-test` | 每例修改 process.env/argv/exitCode 后须在本例或适用 afterEach 恢复原值，兄弟用例或文件 after 不能代替本例恢复 |
| `atb/no-missing-config-tests` | 关键配置文件必须有「真实读取 + 关键字段断言」的守护测试：锚定根配置 eslint.config.mjs（家族内置常量，无需 JSON parser），守护对象为根配置（关键字段 rules/plugins）、packageJsonPath 清单（缺省 package.json，关键字段 name/exports）及 hooksDir 下发现的 JSON（关键字段 hooks），不设自由守护清单入参；守护测试按统一命名（以 .test.mjs 结尾、后缀段可省，如 package.json → package-fields.test.mjs、manifest.json → manifest-fields.test.mjs）只在 testDir 的 config 目录内递归定位，其他分区的文件不算；启用 skillsDir（可选入参，缺省空，与工厂同名选项桥接）时技能目录名一并计入已登记配置名——按技能目录名命名的守护测试（skills/<目录>/SKILL.md → config/<目录>.test.mjs 或 config/<目录>-<后缀>.test.mjs）计为该技能的守护候选，但技能不强制守护测试；config 分区内旧命名形态的测试文件（-test. 与 -tests. 连字符形态）按相对仓库根的 POSIX 路径逐个报告、不计入守护；且须静态可解地真实读取仓库根该配置（import 说明符或 new URL(字面量, import.meta.url)、path.join(字面量…) 构造；支持常量绑定追踪）并有断言关键字段的 node:assert 调用（绑定归因，实际比较值来自对应配置，验证关键字段）；清单条目在仓库中不存在时不设该条要求 |
| `atb/no-missing-exports-tests` | 每个公开入口的对外方法必须有对应测试用例：从 package.json 的 exports 枚举公开入口（显式子路径与通配符逐文件展开，条件导出取 node/node-addons/import/require/default 的可解析目标），识别每个入口的命名函数、默认导出函数以及默认导出对象与公开类中字面键的静态可识别公开方法，包内重导出追踪到真实实现，不执行受检模块；成员按访问级别前缀区分——无前缀公开成员与 `t_` 测试专用成员要求「实际调用该方法」的证据，`i_` 包内协作成员不要求证据也不报错（测试按纪律不得调用生产侧 `i_`），越级导出的 `f_` 成员归 no-wrong-access-level 等规则处理、本规则不重复报告；测试证据只采纳 testDir 的 export 分区内按以 .test.mjs 结尾、后缀段可省（`<入口文件名去掉扩展名>[-<后缀段>].test.mjs`，同一入口可按后缀拆分多文件）命名文件中的用例——直接调用或经用例实际调用的本地/跨文件辅助函数（按调用实参绑定形参），仅导入、只读成员、注释提及与清单断言不算；一个方法有用例不能替代同入口其他方法，缺少用例按具体子路径和方法名报告；export 分区内旧命名形态的测试文件（-test. 与 -tests. 连字符形态）按相对仓库根的 POSIX 路径逐个报告、不计入覆盖；无法静态解析的入口（目标缺失、通配无法展开）或成员（export *、未知展开、计算键）给出可定位提示；锚定包根 eslint.config.mjs（家族内置常量），本规则注册于插件，使用配置工厂时默认启用（1.4.0 起，与 no-missing-config-tests、no-missing-bin-tests 同块，`testDir` 与 `packageJsonPath` 同名透传），不经工厂的项目按接入示例手动注册 |
| `atb/no-missing-bin-tests` | package.json bin 声明的每个命令必须有实际调用其入口的测试用例：锚定根配置 eslint.config.mjs（与 no-missing-config-tests 同锚，无需 JSON parser），清单 bin 字段逐命令核对（字符串形态按包名短名认定单命令）；候选用例在 testDir 的 bin 分区（缺省 scripts/tests/bin）内递归定位，文件名须为统一命名 `<命令名>[-<后缀段>].test.mjs`（后缀段可省，前缀取清单 bin 的命令名，如命令 `atb` 对应 `atb-help.test.mjs`），经静态调用图核对直接、经实际调用的 helper 驱动或按声明命令名启动驱动入口——只读取清单、提到命令名、驱动其他命令的入口、`npm pack`/`npm install` 交付类与无法归因目标的宿主工具调用不算覆盖；多个命令共用同一入口文件时由同一批按命令名命名的用例共同覆盖（覆盖按入口文件认定）；bin 分区内旧命名形态的测试文件（-test. 与 -tests. 连字符形态）按相对仓库根的 POSIX 路径逐个报告、不计入覆盖；入口文件不存在时不设该条要求；候选用例分析失败明确报错且不计入覆盖 |
| `atb/no-loose-dependency-specs` | package.json 版本政策：禁全部 dist-tag 浮动标签（registry 依赖须精确版本）；`^`/`~` 等精确范围由工厂接线到同一清单块的 `package-json/restrict-dependency-ranges` 承接（pin 语义，诊断归属该第三方规则）；本地 file:/link: 来源不检——开发分支平级仓联调形态，main 分支合入前替换为正式版本属交付流程约束（看板需求承接） |
| `atb/no-silent-catch` | 默认对生产、工具和测试启用：空或仅注释 catch 块，以及可确认 Promise 的空拒绝回调均报告；普通同名 catch 方法和未知返回值不猜测，无自动修复 |
| `atb/no-unused-runtime-dependencies-in-package` | 清单声明但从未导入的运行时依赖（dependencies/optionalDependencies 检；dev/peer 如实留白）；与死导出/文件私有死绑定同属死代码块区——package.json 面由工厂内置 parser 并默认接入，包内全量 js 正则扫描收集裸导入包名 |
| `atb/no-unused-exports` | 导出但无消费方的死导出（按受众分类）：内部测试 helper 全检（显式声明对外 t_ 的入口按导入面检查）；bin 直驱入口整放过（不走 import 加载器，死活不可判）；对外导入面文件（manifest main/exports/根配置）只检 i_（公开/t_ 受众可能在包外）；其余内部文件全检（npm scripts 直驱的脚本亦在此列——直驱脚本不该有导出）；f_ 导出移交 no-out-of-level-access。项目根自锚定 + AST 导出面 + 正则消费图（与依赖循环同口径）；touched（命名空间/副作用/动态字面量/export *）文件级保守豁免 |
| `atb/no-unused-file-private-codes` | 文件内零引用的 f_ 绑定（文件私有死代码）：f_ 契约即仅本文件可用，作用域引用计数判准，无需跨文件分析；顶层绑定与 f_ 分级同界，嵌套局部不查（core no-unused-vars 领域，经典脚本桥接形态不代其表态）；导出面移交 no-out-of-level-access |
| `atb/no-unused-imports` | 导入但未使用的绑定（死导入）：具名/默认/命名空间/别名全形态，作用域引用计数判准，报告带来源说明符；副作用导入（import 'x'）无绑定不检；CJS require 与普通变量留白（core no-unused-vars 领域） |
| `atb/no-wrong-exports-in-package` | 禁止入口面暴露可执行测试和构建工具，测试目录的 bin 仍禁止；main/exports 可以精确登记测试辅助模块，公开接口级别由定义规则继续检查，宽泛测试目录模式拒绝；跑在 package.json 上（JSON parser 接线，与 no-unused-runtime-dependencies-in-package 同块） |

## 配置键（贯穿各规则）

`no-custom-timers-in-test` 默认以 error 启用，替代原子进程专用检查。测试模拟时间应使用 `litenvi-node/lite-timer.mjs` 的装配、推进与复位能力；生产默认使用真实时间的行为保持不变。

规则不依赖消费模块、变量或选项名称。对象具有成对的定时函数接口（setTimeout/clearTimeout、setInterval/clearInterval 或 setImmediate/clearImmediate），并传入外部模块、构造函数或实际调用定时方法时，必须使用 lite 来源；允许对应方法及 now、Date 的直接转发，混入自制时间读取仍报错。覆盖同文件别名、解构、对象展开、条件表达式和 helper 传参。

替换宿主或已知时钟模块的定时方法、Date、Date.now、performance.now 同样检查，覆盖直接赋值、Object.assign/defineProperty/defineProperties、Reflect.set 与 Node mock.method。Node Mock Timers 的 enable、fake-timers 的 createClock/install、Sinon 的 useFakeTimers 应改用 lite-timer。普通同名局部对象、单个业务同名方法、数据字段、日志/断言读取以及本地空操作不因名称相同报错。

静态边界：不推断任意跨文件 helper 返回值、运行时构造和动态对象；只有 now 字段的未知外部对象无法单凭名称认定为时钟。该规则不执行代码，也不验证推进时间的结果；装配与复位仍由 `no-unmocked-litenvi-in-test` 和行为测试检查。

- **scanPath**（依赖类规则）— 管辖路径：路径内文件受检，路径外不受检（由其所属仓库自查）。`no-wrong-access-level`、`no-unmocked-litenvi-in-test` 与 `no-out-of-level-access` 不设 scanPath：前两者受检面由 ESLint files 决定；后者按受检文件向上查找最近 package.json 自锚定项目根（manifest、内外部判定与显示路径的基准），不落在任何包内的文件不受检。`no-undeclared-dependencies-imports` 同样不设 scanPath：自锚定所属包根读依赖清单与解析开发路径（testDir/buildToolDir 同名桥接、根配置内置识别），monorepo 各包按自身清单自查。
- **testDir**（no-wrong-access-level、no-out-of-level-access）— 测试目录：测试代码唯一居所，目录内文件即测试身份——前者据此要求导出面 `t_`，后者据此放行 `t_`、禁 `i_` 触达。不设多目录与 fixture 名单，所有测试代码集中在 testDir 下管理。仅支持相对仓库根的相对路径（缺省 `scripts/tests`，工厂原样透传），按 ESLint 运行目录解析——**前提约束：ESLint 运行目录必须在仓库根**（工厂与手动注册同此要求）。不支持绝对路径，传入即抛（fail-loud）：运行目录漂移（monorepo 子包、IDE 的 `eslint.workingDirectories`）属配置错误，直接暴露而非静默失效。
- **requireItemNumberInTest**（工厂参数，缺省 `false`）— 要求每个测试用例的紧邻注释包含格式有效的 REQ-/BUG- 单号。使用看板的项目可传 `createConfig({ requireItemNumberInTest: true })`；工厂自动映射到 `no-missing-test-comment` 的 `requireItemNumber` 选项，无需追加规则覆盖块。仅检查格式，不核验条目是否存在；非布尔值明确报错。单独启用该规则时，仍使用规则选项 `requireItemNumber`。
- **referencesDir**（工厂参数，缺省 `'agent-team-board/runtime/skills/references'`，相对项目根）— 七条由参考文档衍生的规则（no-missing-test-comment、no-fixed-sleep-in-test、no-invalid-test-assertions、no-wrong-access-level、no-out-of-level-access、no-undeclared-entry-in-test、no-missing-bin-tests）报错文案末尾引用参考文档的目录：文案按「见 <referencesDir>/<文档名>.md › <章节名>」注明出处，Agent 读到报错即可按路径查阅写法依据。规则不做文件存在性检查，只按配置拼路径写进文案；非字符串或空字符串明确报错（fail-loud），规则脱离工厂独立注册、未传该选项时按同一默认值拼装。
- **fixedSleepAllowedFiles**（缺省 `[]`，相对项目根的文件路径清单）— `no-fixed-sleep-in-test` 收紧后（测试目录出现真实定时器调用即报）的文件级豁免：清单内文件不检查真实定时器调用，固定等待与裸定时 Promise 照常检查。典型用途是必须演示原生定时器行为的参考用例；传空清单（缺省）时保持裸 `error` 形态。非字符串数组的取值明确报错。
- **deniedModules** — 统一规则在固定环境组上追加的模块黑名单，支持普通包名和子路径。传空数组或自定义清单都不能关闭固定环境约束。固定环境组除原生模块外还包含 `playwright`：浏览器直接驱动没有 lite 门面可绕，属规则内部固定禁令、不可经配置关闭，唯一例外是 litenvi-node 内置浏览器门面 `scripts/lite-browser.mjs`（随 litenvi 例外登记放行）。工厂缺省清单只有五个原生模块（`node:fs`、`node:http`、`node:https`、`node:child_process`、`node:process`），不含 `playwright`——升级前传了自定义 `deniedModules`（不含 playwright）的项目，升级后会开始报 `playwright` 违规，请把浏览器驱动改走 `litenvi-node/lite-browser.mjs`。
- **packageJsonPath**（缺省 `'package.json'`，相对包根）— 清单文件路径：package.json 面规则的文件目标，也是配置测试守护（no-missing-config-tests）的守护对象之一——基础守护对象为固定双配置（根配置 `eslint.config.mjs` 内置常量 + packageJsonPath 清单），另追加 hooksDir 下发现的 JSON，不设守护清单入参。守护测试按统一命名（以 `.test.mjs` 结尾、后缀段可省：`<配置主干>.test.mjs` 或 `<配置主干>-<后缀段>.test.mjs`，如 `package-fields.test.mjs`）在 testDir 树内递归定位，须静态可解地真实读取该配置（import 说明符 / `new URL(字面量, import.meta.url)` / `path.join(字面量…)`，支持常量绑定追踪）并断言关键字段（node:assert 绑定归因，实际比较值来自对应配置，验证关键字段：清单 → name/exports、根配置 → rules/plugins）。
- **hooksDir**（缺省 `''`，关闭；相对 root）— AI Agent hook JSON 目录，递归提取 process 型 `command/args` 与 command 型命令字符串中的本地脚本，作为 bin 分区入口；每份 JSON 自动加入配置守护。目录与脚本必须在项目内，无法解析的变量、损坏配置、缺失脚本与 shell 复合命令明确报错，不执行命令。
- **skillsDir**（缺省 `''`，关闭；相对项目根）— 交付给 Agent 的技能目录（只看一级子目录下的 SKILL.md）：启用后 no-undeclared-entry-in-test 的 config 分区登记与 no-missing-config-tests 的命名校验都把技能目录名计入已登记配置名，按技能目录名命名的守护测试（如 skills/atb-req/SKILL.md → config/atb-req.test.mjs 或 config/atb-req-<后缀>.test.mjs）可放行；技能只参与守护锚定，不强制每个技能都有守护测试。目录必须是项目内相对目录（绝对路径、项目根或越界明确报错），不执行技能内容。
- **uiTest**（缺省 `null`，关闭）— UI 测试启动与首页约定；启用时传入 `{ startup, index?, enabled? }`，`enabled: false` 也表示关闭。工厂将 `hooksDir`、`uiTest` 等参数直接传给相应规则，默认空值继续表示关闭。
- **browserDir**（缺省 `''`，关闭；相对项目根）— 浏览器环境代码目录：该目录下的受管 JS 声明浏览器内置全局（`window`、`document`、`fetch` 等）+ 语言内置；其余受管 JS 声明 Node 内置全局（`process`、`Buffer` 等）+ 语言内置。浏览器目录文件不混入 Node 全局，`process` 照样报未定义。该目录同时豁免 `atb/no-blacklist-module-imports` 的全局定时器直接调用检查（页面定时器由 page.clock 控制）；未配置时该规则不豁免任何目录。
- **browserGlobalEntries**（默认 `[]`）用于登记 `atb/no-unregistered-browser-global-export` 检查的页面全局入口。配置 `browserDir` 后，为允许的入口填写 `{ file, property, description }`，分别对应项目相对路径、精确属性名和用途。例如，可为 `src/browser/app.mjs` 登记测试专用入口 `t_readState`。普通业务调用应改用模块导入，避免把业务接口挂到页面全局。
- **envEntries**（默认 `null`，不接线）用于登记 `atb/no-unregistered-env-values` 检查的环境变量。传数组即在整个受管面（JS 与 TS 家族，生产与测试统一）以 error 接线本规则，每项填写 `{ name, description }`——`name` 是变量名（必填非空字符串），`description` 是用途说明（必填非空字符串）；缺字段或重复登记同一变量名会在装配时明确报错。空数组同样接线，语义为「本项目不使用环境变量」。已登记变量任一文件可读（项目级生效，精确匹配区分大小写）；确需整体读取 `process.env` 的位置用 `// eslint-disable-next-line atb/no-unregistered-env-values -- 理由` 行内豁免。
- **eslintDisableEntries**（默认 `[]`）用于登记 `atb/no-unregistered-eslint-disable` 允许的行内禁用豁免：每项 `{ file, ruleId, line, description }` 分别对应项目相对路径、被禁用的单个规则 ID、去除首尾空白后的完整目标源码行与用途说明，四个字段都必填（`file` 不接受绝对路径，`ruleId` 不能是本规则自身——审查者不可被豁免）。一条登记只放行一次，源码行或规则 ID 变动后登记过期即报错，按诊断更新或移除。集中登记示例（真实案例：idiom-defense 预览页曾在 setPointerCapture 的 catch 上豁免 `atb/no-silent-catch`）：

  ```js
  createConfig({
    eslintDisableEntries: [
      {
        file: 'src/preview/stage.mjs',
        ruleId: 'atb/no-silent-catch',
        line: '} catch (error) { /* 预期内失败：控件尚未捕获指针时释放会抛错 */ }',
        description: 'setPointerCapture 的预期释放：控件尚未捕获指针时释放会抛错，按预期吞错',
      },
    ],
  });
  ```
- **buildToolDir**（缺省不启用）— 构建工具目录：构建期/开发期辅助支撑代码的角色目录——依赖 devDependencies 的多为构建期工具，生产期用的工具不在其列；同名桥接进依赖三级链规则。开发路径代码 = 三源并集：`testDir` 测试代码（同名桥接）、`buildToolDir` 构建工具、根配置 `eslint.config.mjs`（规则内置识别，不经参数，未声明依赖照抓）；第三级判定（devDependencies）仅对开发路径代码放行。

## 未定义名字检查（no-undef）

**禁止什么**：引用一个在哪里都没有定义的名字。**为什么**：靠「碰巧存在的全局」工作的代码（页面顶层变量、其他脚本挂到 window 上的对象）与页面实现绑定，改名或拆文件就直接断，而且测试里这类名字往往说明测试越过了公开入口、直接绑定了页面内部实现。**该怎么写**：先导入再使用；页面回调里只用浏览器内置能力、回调自己的参数和局部变量，页面数据经回调参数传入；确实需要浏览器全局的名字由工厂按环境声明。

工厂默认以 error 启用 `no-undef`。受管 JS 默认声明 Node 和语言内置全局，`browserDir` 内改为浏览器和语言内置全局。UI 入口配置不影响全局声明。跨环境文件可以在项目的 `eslint.config.mjs` 展开工厂配置后，追加类似 `{ files: ["scripts/tests/ui/example.test.mjs"], languageOptions: { globals: { document: "readonly" } } }` 的配置块。ESLint 会合并匹配块的全局声明，其他文件仍沿用原有环境。

## 接入示例

本包提供全部规则与公共配置工厂 `createConfig`（经 `atb-eslint-plugin/config.mjs` 导入）：工厂按「仓库布局契约」组合规则——项目内全部 js/mjs/cjs 与 ts/tsx 受管，两个文件家族以独立解析面覆盖同一批规则（JS 家族保持 Espree，TS 家族接 typescript-eslint 解析器），角色目录划分身份（测试 `testDir`、依赖 `depsDir`，其余默认生产），全局忽略八层内置（依赖目录、点号隐藏目录、temp/tmp、coverage/output、\*.min.js、image、agent-team-board 数据目录）不接受调用方追加；布局事实全部有默认值，最佳模板形态无需传入 root。工厂通过运行时依赖 `eslint-plugin-package-json` 固定提供 JSON parser，通过运行时依赖 `typescript-eslint` 接线 TS 解析器（`typescript` 作为其伴生运行时依赖一并声明），并默认启用三条 atb 清单规则，另以 `['error', { rangeType: 'pin' }]` 接线第三方范围政策规则 `package-json/restrict-dependency-ranges`（`^`/`~` 等浮动范围照报）；第三方插件注册局限在清单块，不继承其 recommended 的其余规则，也不再接收 packageJson 入参。

```js
import { createConfig } from 'atb-eslint-plugin/config.mjs';

export default createConfig({
  // 布局目录全部走默认（testDir='scripts/tests'、libDir='scripts/lib'、depsDir='node_modules'、
  // buildToolDir 缺省不启用、packageJsonPath='package.json'），自定义布局时逐项覆盖：
  // testDir: 'tests', depsDir: 'vendor', buildToolDir: 'tools', packageJsonPath: 'package.json',
  hooksDir: '',                        // Agent 插件可填写 'hooks'，自动发现 hook 命令与 JSON 配置
  uiTest: null,                         // 有页面测试时填写 { startup: 'src/cli.mjs serve', index: '/' }
  browserDir: '',                       // 浏览器环境代码目录，如 'scripts/web'；其余代码按 Node 环境声明全局，该目录豁免全局定时器调用检查
  browserGlobalEntries: [],             // 页面全局入口登记（随 browserDir 生效）：[{ file, property, description }]
  envEntries: null,                     // 环境变量登记清单（传数组即启用检查）：[{ name, description }]
  eslintDisableEntries: [],             // 行内禁用豁免登记（默认生效）：[{ file, ruleId, line, description }]
  requireItemNumberInTest: false,       // 使用看板编号的项目设为 true，要求测试用例注释带单号
  deniedModules: [],                    // 可追加禁止模块；固定环境组（原生模块与 playwright）不受此数组清空影响
});
```

配置工厂不接收 `root` 参数；各规则沿既有实现使用 ESLint 的 `context.cwd`，或从受检文件向上查找最近的 `package.json`。删除参数不改变路径解析，使用依赖 cwd 的规则时仍须在项目根启动 ESLint，API 测试则显式设置 ESLint 实例的 cwd。

不经工厂手动注册同样受支持：各项目在自己的 `eslint.config.mjs` 中注册插件，按源码、测试等文件范围组合规则与参数。规则选项中的路径（如 `no-wrong-access-level` 的 `testDir`）一律为相对仓库根的相对路径（相对 ESLint 运行目录解析），**前提约束：ESLint 运行目录必须在仓库根**——不支持绝对路径，传入即抛。

```js
import atbRules from 'atb-eslint-plugin';
export default [
  {
    files: ['**/*.mjs'],
    plugins: { atb: atbRules },
    rules: {
      'atb/no-out-of-level-access': 'error', // 项目根自锚定；测试目录缺省 scripts/tests，自定义传 { testDir }
      // …按需启用其余规则
    },
  },
];
```

单条规则具名导入：`import { outOfLevelAccess } from 'atb-eslint-plugin';`

访问边界只解释当前项目的接口。相对路径和包名自引用按项目实际路径归属，`node_modules`、项目外目标和越界软链不纳入前缀检查。第三方包的 `f_`/`i_` 名称当前项目不替它判断权限（由其所属项目自查）；`t_` 名称例外——测试专用接口不得在生产文件中引用或调用，来源是依赖包或 node: 也不例外（名字即声明，不读依赖源码）；依赖声明等其他规则仍正常执行。项目内的模块对象继续受检；普通函数返回值一律视为数据、不继承模块接口身份——级别随名字走：测试专用接口以 `t_` 命名，直接导入与模块对象访问即被拦，工厂返回值无须登记。模块对象的属性名可静态确定时检查权限，包括点访问、固定字符串和可解析常量键；属性名无法确定时只跳过当前成员的权限判断，不因未知属性报错。成员读取、调用和可选链采用相同原则，同一文件内其他可确认的越级访问仍正常报告。返回数据的正常数组下标不会被当成接口访问。

动态加载与越级访问分开判断。`import(url.href)`、`require(target)` 或加载器别名的目标无法静态确定时，规则停止追踪来源，不因目标未知报错；带 `mtime` 查询参数的配置 URL 无须例外登记。固定路径或可解析常量加载的本项目模块仍继续检查 `f_ / i_ / t_` 权限。是否禁止动态加载不属于本规则职责。

### TypeScript 项目接入

TS 项目接入 atb 与 JS 项目完全一致：装好依赖、调用工厂即可，无需额外配置项。三步：

1. 安装依赖（工厂运行时会解析 typescript-eslint 与 typescript，须以运行时依赖随项目声明）：

   ```bash
   npm install --save-dev typescript-eslint typescript
   ```

2. `eslint.config.mjs` 照常调用工厂：`export default createConfig();`。`.ts` 与 `.tsx` 自此进入受管范围：全部 atb 规则与内置基线（`no-undef`、通配符导入禁令等）对它们生效，判定口径与 JS 相同。
3. 布局约定对 TS 同样成立：`testDir` 下的 `.ts`/`.tsx` 测试文件受测试纪律规则管辖（`.test.ts` 与 `.test.js` 同一分区与入口纪律），`browserDir` 下的 TS 文件声明浏览器内置全局，`depsDir` 与八层忽略层同样豁免 TS 文件。

解析面说明：`.ts` 与 `.tsx` 由 typescript-eslint 解析器接管，类型注解、`import type`、枚举、非空断言、类字段访问修饰符、旧式装饰器（`@ccclass`/`@property` 形态）与 `resolveJsonModule` 式 JSON 导入均可解析；`.tsx` 的 JSX 按文件名自动启用，`.ts` 不开放 JSX；js/mjs/cjs 保持既有 Espree 解析面，检查结果不受本次接线影响。

## 测试

`scripts/tests/` 中的规则行为测试通过真实 `RuleTester` 或 `Linter.verify()` 执行本包规则；需要项目文件时，使用 `lite-fs` 内存夹具，每例独立路径并在结束时复位。被测规则与 JSON parser 均保持真实实现。`config-core.test.mjs` 保留真实 ESLint 类，通过 `overrideConfigFile: true` 和 `overrideConfig` 注入实际工厂产物，验证忽略路径、规则接线与内存项目清单。本仓测试无需原生环境模块的导入黑名单例外。

用例覆盖项目范围、导出面分工、越级访问矩阵、依赖三级链、测试纪律、插件集成与装配纪律。`npm test` 的 pretest 先跑自检 lint，本包源码同样受规则管辖。

### export 中如何判断子进程调用

先看启动目标：启动当前包 `bin` 声明的文件或命令名，属于命令业务，放入 `bin/` 或 `ui/`。本包公开子进程 API 的自测可以留在 `export/`，例如 litenvi-node 调用自己导出的 `spawn()` 验证返回值、输出和退出事件。模块身份按所属包清单与真实文件核对，相对路径、包自引用和具名别名采用相同口径；其他项目导入 litenvi-node 时不能借用它的 API 自测身份。

原生 `node:child_process`（含裸名）仅在具有 litenvi-node 包身份及公开入口结构的 export 分区原生对照文件内用于对照——按前缀 `native-reference` 识别（统一命名覆盖测试与旧守护名 `native-reference.test.mjs` 都算，REQ-20261222-001）。普通项目采用同名前缀文件不获权限，其他 litenvi 测试也不获原生进程权限；对照文件仍须导入本包公开入口，本包 bin 启动和面外导入仍报告。

### bin 中如何识别经宿主工具发起的调用

模拟 Agent 的测试装配常常不直接 `spawn` 入口，而是把调用交给宿主：经 `litenvi-node/lite-ai-agent.mjs` 的 `initAdapter(...)` 取得宿主实例，再调用实例上的工具——终端工具 ZCode 的 `Bash`（命令串在入参 `command`）或 Codex 的 `exec_command`（命令串在入参 `cmd`，工作目录可由 `workdir` 给出），以及文件与补丁工具 `Write` / `Read` / `Edit` / `apply_patch`。

```js
let host;
function f_host() { host ??= initAdapter({ protocol: 'zcode' }); return host; }
export async function t_run(args) {
  return f_host().Bash({ command: `git commit -m "${args.join(' ')}"` }); // 命令串是被测输入，不要求是 bin 命令
}
```

bin 分区里，同一用例的调用链见过 `initAdapter(...)`、并调用了宿主实例的上述任一工具，就计入入口，不要求命令串是 bin 声明的命令。原因是这类用例测的往往是「宿主钩子对任意工具调用的拦截与放行」（例如拦截裸 `git commit`、放行只读的 `cat`），命令串本身就是被测输入，入口是「宿主工具调用 → 钩子」这条路径；命令有没有真的执行、钩子有没有真的拦住，由测试运行时的断言证明。规则不去读 hooks 配置，也不要求配置 `hooksDir`。调用链里没有 `initAdapter` 时，同名方法不能证明出自宿主实例，不计入入口；来源不是 lite-ai-agent 的同名方法同样不计入。ui 分区仍按 `uiTest.startup` 匹配命令串。

### helper 分析的预算如何复用

规则对每个测试文件的静态分析有步数预算（20 万步），超出时报「静态调用分析超过预算」。helper 模块顶层声明的函数，其闭包环境就是该模块自己的顶层环境，与调用方当时处在哪个函数、带什么参数无关；规则据此为它们使用固定的环境对象，所以同一个无参函数哪怕被几百处调用也只分析一次。带参数的函数仍按不同的参数分别分析。若仍遇到超出预算，优先检查 helper 里是否有函数体很长、又在每个用例里被带不同参数反复调用的链条。

这些是静态分类约定，不能证明每条断言是否有效，也不会执行 `node -e` 等字符串载荷来推断其中的业务。

### config 分区

纯配置守护放在 `scripts/tests/config/`，使用统一命名 `<配置名去掉扩展名>[-<后缀段>].test.mjs`（后缀段可省，如 `package-fields.test.mjs`、`eslint.config-rules.test.mjs`）。配置范围来自 packageJsonPath、根 ESLint 配置和 hooksDir JSON；只有实际 import 或已绑定 fs API 读取配置，并用 node:assert 对其读取结果验证关键字段时才通过。无需添加无关命令或包导入。入口规则与配置守护共用同一证据分析，拒绝仅提及路径、同名假读取对象、局部假配置、未调用函数或只在说明文本中出现的字段。静态检查不执行测试，也不证明所有断言和业务分支的覆盖完整性。config 分区内旧命名形态的测试文件（-test. 与 -tests. 连字符形态遗留文件）不计入守护，并按相对路径逐个点名。

### bin 命令的测试覆盖守护

`atb/no-missing-bin-tests` 与入口规则互补：入口规则从用例出发核对驱动目标，本规则从 package.json 的 `bin` 字段出发逐命令核对有没有用例真正调用它（对象形态逐键枚举，字符串形态按包名短名认定单命令），新增命令后没有用例调用也会被点名。候选用例放在 testDir 的 `bin/` 分区内，文件名统一为 `<命令名>[-<后缀段>].test.mjs`（后缀段可省，前缀取清单 bin 的命令名，不再跟随入口文件名），例如清单写 `"atb": "scripts/cli.mjs"` 时用例命名 `atb.test.mjs` 或 `atb-help.test.mjs`（后缀段可省），同一命令可按不同后缀拆多个文件；旧连字符形态 `atb-help-test.mjs` 与 `atb-help-tests.mjs` 判错名。bin 分区内旧命名形态的测试文件（-test. 与 -tests. 连字符形态）不计入覆盖，并按相对路径逐个点名；清单未声明 bin 时，分区内遗留的测试文件同样判错名。覆盖按命令认定：命名匹配的用例经静态调用图实际驱动该入口（直接调用、经用例实际调用的 helper 驱动或按声明命令名启动）即算；多个命令共用同一入口文件时，这批用例同时覆盖共用它的全部命令。只读取清单、在字符串或注释里提到命令名、驱动其他命令的入口、`npm pack` / `npm install` 交付类调用与无法解析目标的宿主工具调用都不能归因到具体入口，不算覆盖。bin 指向的入口文件在仓库中不存在时不设要求；候选用例无法静态分析（解析失败、超出预算）明确报错且不计入覆盖。静态分析不执行受检命令、测试或 helper。

三个分区的覆盖/守护测试统一命名 `<前缀>[-<后缀段>].test.mjs`（后缀段可省；bin 前缀取命令名、export 前缀取入口文件名去扩展名、config 前缀取配置名去扩展名；扩展名可用 `.mjs` 与 TS 系 `.ts/.mts/.cts` 变体）；旧的连字符单数 `-test.mjs` 与连字符复数 `-tests.mjs` 形态在分区命名校验中判错名，不再作为覆盖/守护候选（BUG-20261224-002 翻转，点分形态合规且后缀段可省）。入口纪律规则（`no-undeclared-entry-in-test`）与测试互导禁令的测试文件身份仍按 `.test.` 与 `-tests.` 两类认定，`-test.` 单数旧形态暂不被逐例入口检查。接入方按统一命名放置测试时，需把 `*.test.mjs` 纳入自己的 npm 测试发现（例如 test 脚本 glob）；本仓自身没有 bin 命令，`npm test` 匹配 `scripts/tests/**/*.test.mjs`。

### Agent hook 的入口与配置守护

在工厂或两条规则的选项中设置 `hooksDir: 'hooks'`。目录内的 `hooks.json`、`codex.json` 等 JSON 会分别要求 `hooks-<后缀>.test.mjs`、`codex-<后缀>.test.mjs` 形式的守护测试：真实读取对应配置，并在 `node:assert` 断言中验证 `hooks` 字段。它们声明的命令脚本归入 bin 测试入口，不需要额外发布成 npm bin。只读取配置或创建未调用的宿主 helper，不能代替实际命令调用。

支持引号、Node 常用启动选项、直接脚本以及简单的 bash/sh/zsh/python/python3 脚本命令。`$PLUGIN_ROOT`、`${PLUGIN_ROOT}` 及 ZCODE/CLAUDE/CODEX 前缀形式按项目根解析。只认可项目内的文件；第三方裸命令不成为本包入口，内联脚本与 shell 复合语句不作为 hook 文件声明。临时脚本副本须有可追踪的 `copyFileSync` 来源，不按同名文件猜测身份。

### 公开方法覆盖守护（no-missing-exports-tests）

**禁止什么**：包的公开入口新增导出路径或公开方法后，即使没有任何用例使用它，现有从用例出发的检查仍会通过。本规则反向核对——每个公开入口的对外方法都要有「实际调用过它」的测试。

**该怎么写**：每个公开入口的测试用例放在 `<testDir>/export/`（默认 `scripts/tests/export/`）下，文件名采用统一命名 `<入口文件名去掉扩展名>[-<后缀段>].test.mjs`（后缀段可省），例如 `./config.mjs` 的工厂用例放在 `config-factory.test.mjs`；同一入口可按不同后缀拆成多个文件（旧命名 `config-factory-test.mjs` 与 `config-factory-tests.mjs` 判错名并按相对路径报告）。例外：包身份为 litenvi-node 的项目（清单 `name`、`type`、`exports` 形状校验与原生模块例外同一套）在 export 分区保留原生对照守护文件不判错名：统一命名 `native-reference.test.mjs` 与 `native-reference-<后缀>.test.mjs`，及过渡期旧形态（旧统一命名 `native-reference-<后缀>-test.mjs` 与旧点分 `native-reference.test.mjs`）同样放行——守护名识别与模块豁免侧同一谓词（BUG-20261224-002）；其他项目分区内的旧连字符形态文件照报。检查只采纳目录和命名均符合该入口约定的用例：可调用成员须实际调用（直接调用，或经用例实际调用的本地/跨文件辅助函数间接调用）；ESM 默认导入入口模块后的「默认导入名.成员」调用与具名导入同等采信，动态导入命名空间（`await import(spec)` 直取，或经装配函数 `return import(spec).catch(...)` 中转）的成员调用与静态 `import * as ns` 同等采信；访问器（`get`）与只读数据属性（字面量、成员引用等只读值）的成员读取即构成证据，对象/数组容器成员不单列证据要求；可调用成员的成员读取、只导入、只在注释提到方法、只断言 package.json 里有该路径都不算。同一实现的多个公开名（如具名导出与 default 指向同一函数）共享证据；不同入口即使实现相同，也各自按自己的约定文件核对。规则识别 node:test 的 `test/it/describe/suite` 与钩子注册（skip/todo 不算执行），按调用实参绑定被调 helper 的形参。

**按访问级别区分成员**：入口成员按 f_/i_/t_/无前缀公开的同一套前缀口径分类（级别判定单一来源见 lib/naming-conventions.mjs 的 `i_accessLevelOf`）。无前缀公开成员与 `t_` 测试专用成员要求覆盖证据（可调用成员实际调用，只读成员读取即算）——`t_` 是给测试用的接口，理应有用例实际用到；`i_` 包内协作成员不要求证据也不报错——访问级别纪律规定测试不得调用生产侧 `i_`，这类成员永远无法合规取证，不该由本规则制造缺口；越级导出的 `f_` 成员不由本规则报告，仍由 `no-wrong-access-level` 等访问级别规则处理。默认导出对象与 CJS 整包对象的成员按各自键名同口径分类。

**静态边界**：从清单静态枚举，不执行受检模块。条件导出取 node/node-addons/import/require/default 各条件的可解析目标并集；通配入口按目标模板逐文件展开成具体子路径。命名函数、默认导出的函数、默认导出对象与公开类中字面键的方法、默认导出对象上的访问器（`get`）与只读数据属性（字面量与成员引用值）可静态识别；`export *` 再导出、对象未知展开与计算键无法枚举成员，规则对这类入口给出可定位提示供维护者核对，不静默放过。无法解析的辅助函数、参数中转与运行时构造的成员不猜测，宁可漏证也不虚证。

**接入**：规则已注册于插件（`atb/no-missing-exports-tests`），使用配置工厂时默认启用（1.4.0 起）——工厂把它与 no-missing-config-tests、no-missing-bin-tests 接在同一根配置块上（锚点为包根 eslint.config.mjs，选项 `{ testDir, packageJsonPath }` 与家族同义，绝对路径传入即抛），消费项目无须额外配置；不经工厂的项目仍在根配置上手动注册，同规则同参不产生重复诊断。采用统一命名时，npm 测试发现须同步覆盖新文件名（如 `node --test "scripts/tests/**/*.test.mjs"`），本仓已按此接入并经 `scripts/tests/export/config-factory.test.mjs` 实际验证 ESLint 与 npm test 均识别统一命名。

## 依赖

运行时依赖 `litenvi-node` 的 `lite-fs`，文件读取走内存世界门面。公共配置工厂（config.mjs）通过运行时依赖 `eslint-plugin-package-json` 提供 JSON parser，消费项目无需直接声明或传入它。`globals` 是运行时依赖：工厂的 no-undef 环境块与页面回调规则都用它声明/判定 Node 与浏览器内置全局；`eslint-plugin-playwright` 用于本包自检和测试，仍为开发依赖。

TS 支持由运行时依赖 `typescript-eslint`（MIT）与 `typescript`（Apache-2.0）提供：工厂的 TS 解析面块经 `typescript-eslint` 统一入口取 parser，`typescript` 是其 peer 伴生依赖（代码内无直接导入，清单自检按伴生认定放行），消费项目应把两者一并列入自身依赖。本地使用 file: 软链接联调时，应在 atb-eslint-plugin 仓库安装其自身依赖；消费项目不再直接安装或传入 JSON parser。

## 静态边界（如实声明）

归因按 AST 绑定，不执行函数或推断任意返回数据类型；包名自引用读取本项目清单的静态 exports 映射，不执行依赖包源码。不分析 eval 级混淆与任意跨模块运行时返回值；同文件直接传参可追踪接口来源，观察只读检查还分析可确认的本地 helper 返回和闭包，但不宣称完整控制流分析。`no-unmocked-litenvi-in-test` 不判调用顺序、只追两层 helper；字符串脚本按已知标记扫描，不宣称解析任意脚本语义。

TS 受管面（TypeScript 项目接入）的静态边界如实声明：死导出消费图与清单依赖扫描已把 `.ts`/`.tsx` 源码计入扫描与相对说明符解析（免扩展名与显式扩展名均可）；依赖循环图对免扩展名的 TS 相对导入（`./game-types`）暂不建边——显式扩展名 `./x.ts` 完整参与循环检测，免扩展名形态由下一个版本补齐（现阶段不误报，只是漏检循环）。`import type` 的引用计数计入类型注解使用，未使用的类型导入照报死导入；TS 的类、枚举、interface、type alias 形态按既有级别口径判定，不构成误报源。解析器伴生依赖（如 `typescript-eslint` 运行时消费的 `typescript`）按安装清单的 peerDependencies 认定为已使用，伴生清单缺失时不猜测、照报死依赖。bin/export/config 三个分区的覆盖与守护测试统一命名 `<前缀>[-<后缀段>].test.mjs`（后缀段可省），并同样接受 TS 系扩展变体（`.ts`/`.mts`/`.cts`）；分区命名校验会把不符合统一命名的测试文件（含旧 `-test.` 与 `-tests.` 连字符形态）按相对路径逐个点名。


### 默认测试质量与黑盒边界

`createConfig` 将测试检查按定义与可读性、断言与等待、隔离与真实交互、清理登记分类，默认以 error 启用表中的 14 条独立规则（含按名字来源检查页面回调的 no-external-reference-in-page-evaluate），范围由 flat config 的 files 与 testDir 决定。原 no-bad-patterns-in-test 和 no-boundary-violations-in-test 已移除，不保留规则 ID、命名导出或旧子路径别名；手动接线须按职责迁移。默认工厂调用无需修改。

`allowedTestOptions` 仅属于 no-invalid-test-definition，`requireItemNumber` 仅属于 no-missing-test-comment；no-missing-test-comment、no-fixed-sleep-in-test、no-invalid-test-assertions、no-wrong-access-level、no-out-of-level-access、no-undeclared-entry-in-test 与 no-missing-bin-tests 七条规则另接受 `referencesDir`（缺省 `'agent-team-board/runtime/skills/references'`，见「配置键」节的 referencesDir），报错文案末尾按该目录引用参考文档出处；原 pageInteraction 的 routeStub、fetchWriteInEvaluate、banDirectHttp、syntheticClick 直接作为 no-fake-page-interactions-in-test 的选项，默认值保持。五条隔离与状态清理规则接受 testDir。各规则不提供 scanPath、文件例外或断言 helper 名称白名单，无关选项由 schema 拒绝。内部库导入库外代码继续由 no-business-imports-in-lib 负责。

异步异常断言、本地 async 操作及已识别的异步页面断言必须等待、直接返回或保留后消费。外层 await 不能替另一个函数里的操作等待；未调用函数、恒假分支、return 后代码及单独 expect() 不能充当有效断言。调用本地 helper 明确执行的回调可计入，不能按函数名称登记“可信断言”。

测试标题和回调方法名分别校验。用例使用 `test('创建成功', async function testCreateSuccessfully(t) { ... })` 形式，回调方法名须在文件内可唯一定位，避免 testcase.md 的 code-ref 引用歧义；箭头、匿名 function 和单独传入函数引用不满足内联具名注册要求。套件、hook 和普通业务回调不受此命名要求。规则识别真实 runner 及其别名，具名回调不代替非空标题、说明或断言。动态生成的用例标题能否被看板精确运行仍取决于看板解析能力，命名检查不执行测试来求运行时标题。

空 catch 和空 Promise.catch 统一由全域的 `no-silent-catch` 检查，测试质量规则不再重复报告。Promise 来源包括未被遮蔽的原生构造器、resolve/reject/all/allSettled/race/any、原生 fetch、可确认的本地 async 函数及其返回链和稳定别名；拒绝回调也支持可确认的本地函数引用。未传拒绝回调会继续传播拒绝，不按空处理报告。未知工厂、跨模块返回类型、反射调用等不做完整推断；非空处理仍放行，不宣称其中的语句一定有效处理了错误。

页面 API 只有来源可确认时才检查 route、force、固定等待和合成点击；普通同名对象不当作浏览器。动态对象与跨模块回调未能归因时不猜测。原生 HTTP 直调是否符合业务入口还需结合分区和环境模块规则。裸定时 Promise 不能用来猜测业务完成；有实际操作参与的超时竞赛、超时保护及手动推进的时钟属于不同契约，不按裸睡眠处理。

架构规则检查明确的写入与清理位置：业务函数替换与可写环境数据区分，观察数据按已登记接口契约统一只读。持续存在的命令钩子需要 finally、node:test after 或实际返回的清理函数复位；进程状态先保存原值再恢复。它证明能够静态确认的登记，不证明所有运行时分支都释放资源。没有声明的业务层级、任意对象的可写性和动态调用，仍需设计与评审；不能凭目录片段或方法名补造架构约束。

### 观察数据只读

`no-observation-data-write-in-test` 按真实模块与导出接口登记观察来源，当前包括 litenvi-node 的 `lite-server` 默认导出 `t_requests()`、`lite-child_process` 默认导出 `t_calls()`、`lite-process` 具名导出 `liteProcess.t_exitCodes()`、`lite-cmd-mgr` 默认导出 `t_defined()`，以及 `lite-browser` 默认导出下的 `t_clipboard.t_calls()`（返回 `{ method, text }[]`，剪贴板写入/读取记录）与 `t_events.t_calls()`（返回 `{ type, defaultPrevented }[]`，到达 window 的事件记录）；页面端 `lite-browser-clipboard` / `lite-browser-events` 模块默认导出提供同名 `t_calls()`，形状一致、同在登记面。即使接口返回独立副本，测试也不能修改这些观察结果。普通同名方法、其他 `t_` 接口、输入参数及环境装配数据保持原有可写性。

规则追踪本文件内可确认的别名、解构、对象包装、辅助函数传参与返回、闭包、数组回调及 for-of 元素。赋值、自增、自减、删除、数组修改方法、Object/Reflect 写入及其可确认的别名、call/apply/bind 调用均受检。`map` 投影出的独立值可修改；展开、slice、filter 等产生的新容器可修改，其中共享的观察记录和嵌套引用仍只读。`structuredClone` 得到的独立数据可以修改。防御性复制测试通过引用不相同及内容断言验证隔离，无需改写观察结果。

这是静态检查：不执行源码，不追踪任意跨模块辅助函数、运行时反射或动态生成的属性和调用关系；无法确认的数据来源不猜测。新增观察接口需要在规则中明确登记契约并补用例，不能仅凭变量名或 `t_` 前缀自动认定。对应行为用例位于 `scripts/tests/export/no-observation-data-write-in-test-readonly.test.mjs` 与 `scripts/tests/export/no-observation-data-write-in-test-litebrowser.test.mjs`。

**观察接口的装配要在用例结束后清空**：`lite-browser` 的内存剪贴板（`t_clipboard.t_mock`）、事件观察（`t_events.t_watch`）和内存时钟（`t_timer.t_mock`）都会改变用例共享的页面环境，`no-uncleanup-injection-in-test` 按登记的配对逐例核对——每个子对象各自配对（`t_clipboard.t_mock → t_clipboard.t_unmock`、`t_events.t_watch → t_events.t_unwatch`、`t_timer.t_mock → t_timer.t_unmock`），只清理其中一个不等于清理了全部；清理必须发生在本例的 finally 或 `t.after`/`afterEach` 等同生命周期清理钩子里，兄弟用例和文件级 after 不能代替本例清理，经 helper 间接装配的沿既有调用链追踪；条件分支里的装配同样承担清理责任，登记了同生命周期清理即放行，漏清照报。行为用例位于 `scripts/tests/export/no-uncleanup-injection-in-test-litebrowser.test.mjs`。

**页面公开的只读诊断出口**：页面有意留给测试的浏览器内存诊断全局（如 agent-team-board 页面的 `window.boardPerf`，页面注释承诺只记耗时、不上报服务端）登记在 `readonly-observations.mjs` 的页面只读诊断全局清单（内置生态约定，当前仅 `boardPerf`）：evaluate 回调里可以读取（含解构、赋给局部变量后读取），测试对其中数据只能读不能改（与观察数据同一口径报 `observationMutation`）。这条通道是给「页面对外承诺的只读诊断数据」用的，**不是给页面内部状态开口子**——登记前要确认该对象确实是页面承诺的只读出口；`state`、`ATBActions` 这类页面内部对象不登记，未登记的 `window.<名字>` 照常报告。对应行为用例位于 `scripts/tests/export/no-observation-data-write-in-test-globals.test.mjs`。

### 页面回调的名字来源（page.evaluate 不得越界）

**禁止什么**：界面测试里传给 `page.evaluate` / `locator.evaluate` / `page.$eval` / `evaluateHandle` 的回调中，出现浏览器页面里不存在的名字——被测页面的内部名字（`state`、`f_renderDrawer` 等，靠页面顶层脚本碰巧存在）、测试文件导入的辅助模块和外层变量（它们不会被序列化进页面，要到运行时才报错）、借 `window` 访问页面挂上去的对象（`window.ATBActions` 这类，防止把 `state.x` 改写成 `window.某对象.x` 绕过），以及 `navigator.clipboard`（读和写都报，防止间接写法漏网）。**为什么**：这些名字在浏览器里并不存在或属于页面内部实现，测试绑上它们就等于绑定实现细节；在静态阶段报出来，可以避免「要到页面跑起来才发现引用了不存在的东西」。**该怎么写**：回调里只用浏览器内置能力（`document`、`getComputedStyle`、`sessionStorage`、`window.getSelection()` 等）、回调自己声明的参数和局部变量、已登记的观察接口；页面数据经 evaluate 的参数传入；剪贴板统一经 `lite-browser` 门面装配与观察。用浏览器公开接口准备前置状态（如 `window.getSelection().addRange(range)`、在回调里建分离 DOM 夹具）不受影响——「被验证的交互必须真实，前置条件可以用浏览器公开接口准备」，所以读计算样式、滚动尺寸、焦点、存储都放行。

本规则只判「名字来源」，不判「行为的性质」：回调里用浏览器公开接口伪造交互（`el.click()`、合成事件）、发请求、改 DOM 内容由 `no-fake-page-interactions-in-test` 负责。两条规则互补后的合法写法只有三类：读浏览器自身状态、用浏览器公开接口准备前置状态、读取已登记的观察接口。字符串形式或无回调的 `evaluate` 不在本规则范围（不解析字符串里的代码）。`window.<名字>` 的判定基准是浏览器全局属性清单（内置浏览器预设 + 语言内置），登记的页面只读诊断出口（见上一节）同样放行读取；`window` 解构、`globalThis` 别名等形态不识别，属静态边界。

页面句柄识别覆盖：playwright 构造链、lite-browser 的 `page` / `t_page` / `t_context()`、夹具对象的 `page` 成员（`f.page`）、`t_open()` 返回对象的 `page` 解构（含改名键），以及 **helper 的页面形参**——调用点实参是页面句柄时（如 `f_seed(t, f.page)`），helper 里同名形参同为页面句柄；只认具名函数声明的形参，匿名箭头 helper 留静态边界。`no-fake-page-interactions-in-test` 与 `no-fixed-sleep-in-test` 共用同一套识别。对应行为用例位于 `scripts/tests/export/no-external-reference-in-page-evaluate-scope.test.mjs` 与 `scripts/tests/export/no-fake-page-interactions-in-test-gaps.test.mjs`。

### 原生环境能力统一入口

公共工厂默认启用 `atb/no-blacklist-module-imports`，覆盖全部受管 JS。固定环境组为 fs、http、https、net、tls、dgram、dns、child_process、worker_threads、os、process、timers、cluster、readline、inspector、sqlite、tty，并连带子路径；浏览器直接驱动包 `playwright` 同属固定环境组——以裸包名参与、子路径连带，任何 `deniedModules` 配置都关不掉，唯一例外是 litenvi-node 内置浏览器门面 `scripts/lite-browser.mjs`；path、url、events、buffer 等计算工具与测试框架不因此被禁止。

业务及测试经 lite 门面访问环境。litenvi-node 例外的授权面分两类：生产文件按精确路径内置（原有的七个原生底层文件，每个文件只允许其必要模块及子路径）；测试文件按「文件角色 + 命名约定」识别，不再写死文件名（REQ-20261222-001）——export 分区内统一命名（`<前缀>[-<后缀段>].test.mjs`，后缀段可省，与覆盖测试命名约定同源）的覆盖测试按前缀授权：前缀 `lite-os` 允许 `node:os`，前缀 `native-reference` 允许原生对照既有五模块集合（node:child_process、node:fs、node:http、node:net、node:os）；原生对照的统一命名 `native-reference.test.mjs` 与 `native-reference-<后缀>.test.mjs` 直接授权，过渡期旧形态（旧统一命名 `native-reference-<后缀>-test.mjs` 与旧点分 `native-reference.test.mjs`）在下游完成改名前保持同一授权（BUG-20261224-002）；lite-os 的旧连字符形态不豁免。判定同时核对包名、ESM 公开入口结构与真实文件归属，同名普通项目、嵌套普通包、其他模块及越界软链接不能继承权限。模块规则和测试入口共用此策略，不再接受 exceptionFilesAllowModules，也不提供替代例外参数。

模块规则不需要 testDir，测试入口仍用 testDir 识别分区。ATB 宿主钩子的真实 ESM 源码夹具通过 lite-fs 在 mock 前准备并在 suite 结束后清理，业务数据继续留在内存卷；第三方依赖内部不递归检查。

检查包括静态 import、export-from、常量字符串及拼接/模板的动态 import、require 别名、createRequire、module.require、process.getBuiltinModule 及其简单别名，包含 call/apply/bind 调用。未知 getBuiltinModule 目标报错，因为目标必然是内置模块；未知普通动态加载目标不猜测。任意反射、跨函数值传播和动态生成源码仍属于静态边界。

本规则限制模块加载，不等同于禁止全部全局 API：浏览器 fetch、process 的现有协议、Date/随机数不在本规则中全面封禁，测试隔离还需门面装配和行为验证。**全局定时器的直接调用例外**——自本版起单独检查，见下一段。测试位于 `scripts/tests/export/no-blacklist-module-imports-core.test.mjs`（模块加载与定时器）与 `scripts/tests/export/no-blacklist-module-imports-exception.test.mjs`（litenvi 测试文件例外的角色识别，REQ-20261222-001）；旧的 no-native-environment-imports 和 no-blacklist-modules-in-test 已移除，不保留兼容别名。

原生 timers 已在黑名单中，覆盖 timers、node:timers 与 node:timers/promises；litenvi-node/lite-timer.mjs 是应使用的门面，不加入黑名单。通用时钟规则另检查测试中的自制实现和时钟接口替换。

**全局定时器的直接调用**：受管 JS 里裸名调用 `setTimeout`、`setInterval`、`setImmediate`、`clearTimeout`、`clearInterval`、`clearImmediate`（该名字没有被本文件的局部变量、参数或导入遮蔽），或经 `globalThis` / `global` 成员调用（含 `globalThis['setTimeout']` 方括号字面量取属性）即报错，消息点名函数并提示改从 `litenvi-node/lite-timer.mjs` 导入同名函数——这样测试才能把时钟切成虚拟时钟、控制定时器。从 lite-timer 导入的同名函数（含本地别名）与本文件同名的局部函数、参数照常放行；`window` 成员、动态取属性与跨函数别名传播等运行时形状属静态边界，不猜测。配置工厂传入了 `browserDir` 时，该目录下的文件不检查定时器调用：页面代码的定时器由测试用页面假时钟（Playwright 的 `page.clock`）控制，页面代码不必改走 lite-timer；未配置时没有任何目录被豁免。模块加载检查的范围不变，仍是全部受管 JS。

### 页面全局导出面（no-unregistered-browser-global-export）

**禁止什么**：浏览器源码（工厂 `browserDir` 目录）向页面全局——`window`、`globalThis`、`self`、`globalThis.window` 及本文件 `const`/`let` 直接以页面全局初始化的静态别名——写入未登记的自定义接口。点访问、静态方括号键、`=` 与复合赋值、`++/--`、`Object.assign(页面全局, 对象字面量)`、`Object.defineProperty(页面全局, 字面量键, 描述)` 逐处检查，开发构建条件分支内同样受检；TS 断言包裹（`(window as any).x`）解包后照常识别。属性名无法静态确定时（`let`/形参等动态键、`Object.assign` 非字面量来源）报 `unstaticGlobalWrite`，指引改为字面量写法或登记精确属性名。**为什么**：向页面全局挂接口是不经模块语法的第二种导出机制——GameController 实例经别名 `w` 挂上 `window`、`__game` 这类历史暗道会绕过全部模块导出面约束，形成游离在 f_/i_/t_ 级别体系之外的发布通道。**该怎么写**：业务接口一律用模块导入替代业务全局（消费方 `import` 声明入口的导出，而不是读页面全局）；确有必要的页面入口按「文件 + 精确属性名」在工厂 `browserGlobalEntries` 登记并说明用途，级别命名与模块面同一套前缀口径——测试专用入口必须以 `t_` 开头（双下划线 `__` 形态不予登记），包内协作以 `i_` 开头，无前缀为公开页面接口，`f_` 文件私有实现任何形态都不得挂上全局。

```js
// 登记示例：只读测试快照按 t_ 前缀登记（测试专用入口必须以 t_ 开头）
export default createConfig({
  browserDir: 'preview',
  browserGlobalEntries: [
    { file: 'preview/observe.mjs', property: 't_idiomObservation', description: '测试只读观察快照：游戏状态快照供测试读取' },
  ],
});
```

登记入口仅在其登记文件内放行，其他文件写同名属性照报。已登记入口同时受模块面同一套级别约束：`f_` 属性名、把 `f_` 实现直挂全局、对象字面量顶层的 `f_` 成员键报 `filePrivateGlobalExport`（违反 atb/no-wrong-access-level 的文件私有界线）；句柄对象字面量顶层与句柄受众不符的 i_/t_ 成员报 `globalHandleLevelExceed`（返回面相干约束，无前缀成员随句柄不核级、PascalCase 键视为框架协议分派名不核级）；双下划线等未声明级别形态报 `unnamedLevelGlobalExport`。生产浏览器源码消费 `t_` 入口——读取页面全局上 `t_` 前缀属性——报 `testOnlyGlobalConsumed`（违反 atb/no-out-of-level-access 的 t_ 生产消费禁令）；测试侧读取经 `page.evaluate` 等测试通道，不在本规则受检面，由测试侧规则体系管辖。

放行场景：浏览器内置属性（`globals.browser` 清单，如 `name`、`onload`、`location`）的写入、页面全局只读访问（含经别名读取）、本文件局部变量/函数参数/import 遮蔽 `window`、`self`、`globalThis` 后的一切操作；`browserDir` 之外的 Node 宿主侧文件不受检。迁移示例：`window.__game = game;` 改为各消费方 `import { game } from './game.mjs'`（用模块导入替代业务全局）；确需留给测试的只读快照改名为 `t_` 前缀并按上面的登记示例在登记文件内写入。

静态边界（如实声明）：`delete window.x`、`Reflect.set`、`Object.defineProperties` 不在检查清单；经函数参数、返回值或跨文件传播的别名、解构初始化的别名不追踪；对象字面量只核顶层成员键，更深层嵌套不递归核级。对应行为用例位于 `scripts/tests/export/no-unregistered-browser-global-export-core.test.mjs`。

### 环境变量登记制（no-unregistered-env-values）

升级时，把原 `package.json` 中的环境变量登记迁到 `eslint.config.mjs` 的 `envEntries`，逐项补上用途说明。

**禁止什么**：读取未登记的环境变量。工厂传 `envEntries` 后，受管 JS 与 TS 源码里一切 `process.env` 的读取都必须先登记——测试代码与生产代码统一检查，不设排除配置；登记清单所在的根配置 `eslint.config.mjs` / `eslint.config.ts` 自身不受检。点访问 `process.env.X`、字符串字面量方括号键 `process.env['X']`、无插值模板键、可选链 `process.env?.X`、从 `process.env` 解构取值（含默认值与重命名）逐名核对，同一变量多处读取逐处报告；未登记读取报 `unregisteredEnvValue`，消息点名变量、给出「未登记，请先加入清单」话术与登记指引。**为什么**：环境变量是进程运行配置的统一入口（监听端口、功能开关、启动预算都经它进入代码），却不经任何函数签名或模块接口，静态上只是一处成员访问——任何代码（包括 AI 生成代码）都能随手新增一个环境变量，分析、评审、合回各环节都不会被拦截。**该怎么写**：新变量先在工厂 `envEntries` 清单按 `{ name, description }` 登记变量名与用途说明再使用；登记项目级生效（任一文件读已登记变量都放行，精确匹配区分大小写）；缺 `name` / 缺 `description` 或重复登记同一变量名，装配时以明确错误拒绝。

```js
// 登记示例：环境变量先登记再读取
export default createConfig({
  envEntries: [
    { name: 'ATB_SERVE_PORT', description: '服务监听端口：缺省 3000' },
    { name: 'ATB_SERVE_BOOT_REAL_BUDGET_MS', description: '启动预算毫秒数：超时保护' },
  ],
});
```

整体读取与展开——整体赋值（`const env = process.env`）、作为实参传递、对象展开（`{ ...process.env }`）、`in` 存在性检查、带剩余成员（`...rest`）的解构——拿不到具体变量名，整条报一次 `wholeEnvRead`，指引改写为按变量名逐个读取并登记；确需整体读取的位置（如把环境透传给子进程）用 ESLint 官方行内豁免：上一行写 `// eslint-disable-next-line atb/no-unregistered-env-values -- 确需整体读取的理由`，豁免逐位置生效，不波及未豁免位置。动态键读取（`let` 变量、函数形参等无法静态确定的方括号键）报 `unstaticEnvRead`，指引改为字面量键读取并登记，与未登记诊断不混淆。

放行场景：本文件局部变量或函数形参遮蔽 `process` 后的一切访问（静态边界，不猜测绑定指向）、普通对象的 `env` 属性成员访问（如 `payload.env.X`）、不含环境变量读取的代码；TS 断言包裹（`(process.env as NodeJS.ProcessEnv).X`）解包后照常核对。具名写入、自增自减与删除也须登记。

### 行内禁用指令登记审查（no-unregistered-eslint-disable）

**禁止什么**：受管源码（含根配置 `eslint.config.mjs` 与测试目录）里的 ESLint 禁用注释。`eslint-disable-line` / `eslint-disable-next-line`（行注释与块注释两种形态）按指令列出的每个规则 ID 逐个核对登记，未登记（无匹配登记、登记已用完、文件不符或目标行文本不符）报 `unregisteredDisable`；`eslint-disable` 与 `eslint-enable`（整文件或范围禁用对，不论是否列规则 ID）一律报 `wholeOrRangeDisable`，登记对块形态无效——不能用登记漂白大范围掩盖；行内禁用不列规则 ID（关闭全部规则）报 `allRulesDisable`；指令规则列表含本规则自身的（行内、整文件、范围任一形态）报 `selfDisable`，统一报在文件级位置（第 1 行第 1 列）以规避按行压制。**为什么**：行内禁用本身是正当工具，但散落在源码里没有集中清单和用途说明，评审看不到豁免依据；源码或规则 ID 改动后禁用注释可能悄悄失效或错位；整文件、范围与全规则禁用掩盖面大；禁用指令还可能指向审查规则自身。**该怎么写**：确需豁免时，在工厂 `eslintDisableEntries` 按「文件 + 规则 ID + 目标行文本」逐条登记并说明用途（登记示例见「配置键」一节，含 idiom-defense 预览页 setPointerCapture 预期释放 catch 豁免 `atb/no-silent-catch` 的真实案例），一条登记只放行一次，多规则指令的每个规则 ID 各自消耗一条登记；指令可带 `-- 说明文字`，说明只随诊断展示、不参与登记匹配。源码行或规则 ID 变动、指令删除或登记重复残留时，未被匹配的登记报 `staleEntry`（文件级位置），按诊断更新或移除。

手动接入（不经工厂）：在自己的 `eslint.config.mjs` 注册插件后按 `atb/no-unregistered-eslint-disable` 启用，登记清单经规则选项 `entries` 传入（与工厂 `eslintDisableEntries` 同一套条目形态）：

```js
import atbRules from 'atb-eslint-plugin';
export default [
  {
    files: ['**/*.mjs'],
    plugins: { atb: atbRules },
    rules: {
      'atb/no-unregistered-eslint-disable': ['error', {
        entries: [
          { file: 'src/preview/stage.mjs', ruleId: 'atb/no-silent-catch', line: '} catch (error) {}', description: 'setPointerCapture 的预期释放 catch' },
        ],
      }],
    },
  },
];
```

同一指令同时命中多项禁令时按 selfDisable > wholeOrRangeDisable > allRulesDisable > unregisteredDisable 只报一条最具体诊断。自禁用诊断受 ESLint 官方指令过滤机制约束：文件首字符起的整文件禁用与第 1 行的 disable-line 禁用本规则两处角落，其报告进入 `suppressedMessages`（官方行为，报告仍存在、可经 `Linter.getSuppressedMessages` 核对），其余位置在常规诊断可见。只分析解析器产出的真实注释；字符串字面量、模板串中的示例文本，以及提及 `eslint-disable` 字样但不是指令开头的普通注释不触发。对应行为用例位于 `scripts/tests/export/no-unregistered-eslint-disable-core.test.mjs`。



```json
{
  "name": "my-project",
  "atb": { "envVars": ["ATB_BODY_LIMIT_BYTES", "ATB_DEBUG_CLEANUP"] }
}
```




### 禁止内部库导入业务代码

公共配置默认关闭此规则。已有的 `createConfig({ libDir })` 调用仍可加载，目录选项请移到规则配置。使用公共配置时，直接追加规则块即可。单独使用时，可从 `atb-eslint-plugin/rules/no-business-imports-in-lib.mjs` 导入规则，或注册完整插件后启用。

```js
import { createConfig } from 'atb-eslint-plugin/config.mjs';

export default [
  ...createConfig(),
  {
    files: ['scripts/lib/**/*.{js,mjs,cjs}'],
    rules: { 'atb/no-business-imports-in-lib': ['error', { libDir: 'scripts/lib' }] },
  },
];
```

`libDir` 默认是 `scripts/lib`，相对项目根解析。加载目标解析后仍在内部库内即允许，因此嵌套目录使用 `../peer.mjs` 不会仅因包含 `..` 被拒绝。相对路径、绝对路径、file URL、包自引用和软链接按同一实际路径边界检查；包自引用的标准 `node` / `import` / `require` / `default` 条件分别选择，不把其他条件的目标混作当前目标。

动态 `import('./peer.mjs')`、Node 内置及已声明运行依赖允许；`import('../business.mjs')` 指向库外时报告。运行时参数 `import(target)` 无法确定目标时报告，要求调用方明确来源；不会执行源码、网络请求或包入口求值。未声明包和只在 devDependencies 中登记的包不能作为内部库的运行依赖。

已识别的加载器包括未被遮蔽的 `require`、`module.require`、标准 `createRequire` 及稳定别名；`createRequire` 保留显式解析基准，不假定相对路径总是从当前文件出发。可解析值限稳定字符串常量、拼接/模板以及来源可确认的标准 path/URL 构造。全相对的 `path.resolve()` 依赖运行时工作目录，按目标未知报告；URL 被别名修改或交给未知函数后，不再沿用初值。任意工厂、跨函数参数传递、动态加载器包装和自定义条件不做完整推断；本规则不宣称能证明所有运行时依赖。

对应测试位于 `scripts/tests/export/no-business-imports-in-lib-core.test.mjs`；`config.test.mjs` 另以真实 ESLint 验证默认关闭、显式启用后的合法动态加载、越界/未知目标及全局通配符禁令。

### 模块加载与接口级别的检查顺序

`no-out-of-level-access` 先检查加载目标，再检查具体接口。相对路径、绝对路径和 file URL 只能加载本包文件；跨包必须使用包名，由 Node 按对方 package.json 的入口解析。即使文件已公开，也不能通过路径跨包直连。包名加载最终落到 node_modules 或软链接目标，不会因此被当成文件路径导入。

生产文件不能加载测试目录内的 helper、初始化脚本或可执行测试，纯副作用导入同样受检；目录外遗留的 .test.js/.mjs/.cjs 文件也按测试处理。跨包路径错误优先报告，通过模块边界后再检查 i_/t_/f_，避免一次导入产生多层重复错误。测试文件互相依赖的检查由 no-test-case-imports-in-test 负责；生产依赖测试的检查移至访问规则，不再双报。

检查覆盖静态 import、再导出、常量动态 import、require、module.require、标准 createRequire 及可确认的别名和 call/apply/bind 调用。支持稳定字符串、拼接/模板和来源明确的 path/URL 构造；createRequire 保留其实际解析基准。未知运行时目标仍沿既有静态边界停止归因，不宣称能够阻止所有动态加载，也不执行受检模块。包名入口的静态读取仅用于包/测试身份归因，不代替 Node 报告入口不存在、条件不匹配等加载错误。

行为用例位于 scripts/tests/export/no-out-of-level-access-module.test.mjs，使用真实 Linter 与 lite-fs 内存包覆盖同包/跨包、软链接、条件入口、加载器、生产/测试边界及错误优先级。

### 公开方法的定义位置

`no-wrong-access-level` 使用所属包的 `package.json` 判断门面：有 `exports` 时解析子路径、条件和通配目标，没有时回退到 `main`。根 `eslint.config.mjs` 沿用宿主入口身份。此检测默认启用，不增加工厂参数。

规则从公开导出出发，跟踪函数返回对象、`Object.freeze/seal`、同包静态导入、工厂调用、常量别名、解构、条件分支和对象展开。若一个公开函数成员实际定义于非门面文件，会在公开入口的相关表达式上报告 `publicMethodOffFace`，并显示定义文件。普通数据、没有流入公开面的协议对象和回调不会仅因没有前缀而报错。

例如，内部工厂返回 `{ Bash() {} }`，门面直接 `return { ...i_createTools() }` 会报错。应改为内部提供 `i_bash`，门面显式定义 `Bash(input) { return execution.i_bash(input); }`。内部方法只是被公开方法调用时，其自身不会因此变成公开接口。

这是静态检查，当前支持 ESM 及顶层 CommonJS 的静态 require/exports 赋值，不执行源码。跨包实现、动态路径、可变绑定的内容、运行时属性写入、原型/类实例、数组返回面及无法解析的依赖不推断；未知展开可能覆盖已有键时也不猜测。模块导出位置、跨包访问和加载错误仍由既有规则分别检查。

### 用例级证据与生命周期

测试文件的 bin/export/ui/config 分区仍由文件路径声明，但入口证据按每个 `test/it/t.test` 分别核验。UI 启动和首页导航必须属于同例或该例实际继承的初始化 hook；配置用例必须自己对真实配置读取结果验证关键字段。包含子用例的容器允许由子用例分别承担入口责任，每个子用例仍独立检查。

mock 装配、进程状态恢复、命令钩子复位和持续注入清理共用按用例建立的静态调用图。只进入实际调用的本地/同包测试 helper，保留导入别名、参数、返回句柄及清理回调的归属；不会因某个 helper 无法按名称匹配而扫描整个文件。`beforeEach/afterEach` 只覆盖所属套件及后代；用例的 `t.after` 和 `finally` 只负责当前用例。模块级 `before/after` 可成对负责模块级装配。对于用例实际调用的共享 fixture，规则保留装配调用途经的模块及收尾 hook 的注册位置，认可该 fixture 的文件级 after 负责懒初始化资源的卸载；收尾可委托其他 helper 执行，但不能借无关模块或兄弟套件的 after 补证。逐用例检查并不要求每例都关闭共享资源；共享 after 仍不能兜底本例 process 状态修改，也不豁免故障、钩子和数据隔离责任。恢复与清理还会沿当前用例的实际调用链检查 helper；独立扫描 helper 时保留原有本地清理契约检查，但它不能给其他用例补证。

持续注入仅保存移除函数不算完成：必须能确认该函数被调用，或由同生命周期的 lite-fs/http/server 卸载清空注入状态。不能用其他注入的移除函数顶替。静态分析不执行源码，也不证明所有运行时分支均完成清理；动态回调、动态目标与无法解析的第三方实现仍需运行验证。无法加载 helper 或分析超过预算会明确报错，不静默计作合规。

调用图按声明、赋值和数组保存/遍历的实际顺序关联移除句柄，不把最后一次赋值借给较早的注册。直接作为 throws/rejects 目标、预期注册失败的操作不推断为成功分配；但同一回调中先成功注册再由其他语句抛错，仍须清理此前注册。

原有断言、注释和测试定义规则已经逐例核验；固定睡眠、跳过执行、强制页面操作等禁令继续逐调用检查。文件分区、模块依赖与配置守护文件的存在性仍保持文件或项目级职责。
