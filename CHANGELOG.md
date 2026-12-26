# 更新日志

[中文](./CHANGELOG.md) | [English](./CHANGELOG_en.md)

本文件记录 atb-eslint-plugin 每个版本对使用方可见的变化。规则的完整说明见 [README](./README.md)，功能分类总览见 [FEATURES](./FEATURES.md)，第一次接入请看 [上手教程](./GUIDE.md)。

## 1.4.0

### 新增

- **三个分区统一测试文件命名并新增递归命名校验 (REQ-20261214-003)**：`no-missing-bin-tests`、`no-missing-config-tests`、`no-missing-exports-tests` 三条规则的覆盖/守护测试统一命名「以 `.test.(mjs|ts|mts|cts)` 结尾、后缀段可省」（BUG-20261224-002 定形）——bin 前缀改取清单 bin 的命令名（如命令 `atb` 对应 `atb.test.mjs` 或 `atb-help.test.mjs`，入口文件路径变化不再影响命名），export 前缀取入口文件名去扩展名，config 前缀取配置名去扩展名（如 `package-fields.test.mjs`）。**破坏性变化**：旧的连字符单数 `-test.mjs` 与连字符复数 `-tests.mjs` 形态在这些分区里判错名——不再计入覆盖/守护，且三条规则会对分区内（含任意深度子目录）的旧连字符形态测试文件逐个报告命名诊断（附相对仓库根的 POSIX 路径）；错名文件不影响覆盖报告的独立性（命中的命令/入口/配置仍按缺用例或缺证据报告）。升级指引：把分区内旧连字符形态测试文件改为 `.test.mjs` 结尾（后缀段可省；不带后缀段时前缀须等于命令/入口/配置主干才计为覆盖/守护），`npm test` 一类测试发现的 glob 同步改为 `*.test.mjs`；本仓自身测试已随本版整体迁移。入口纪律规则 `no-undeclared-entry-in-test` 与测试互导禁令的测试文件身份维持 `.test.` 与 `-tests.` 两类不变，`-test.` 单数旧形态暂不被逐例入口检查。
- **统一环境变量登记（REQ-20261217-002）**：移除旧规则 `atb/no-undeclared-env-vars`。请把 `package.json` 的登记迁到 ESLint 配置的 `envEntries`，补充每个变量的用途。`atb/no-unregistered-env-values` 统一检查读写和删除。
- **`playwright` 移入 `atb/no-blacklist-module-imports` 规则内部的固定环境组 (REQ-20261216-002)**：浏览器驱动包 `playwright` 与原生环境模块同级，成为规则内部固定禁令——任何项目、任何 `deniedModules` 配置（含空数组）下，直接加载该包或其子路径（如 `playwright/chromium`）都报错；静态 import、再导出、动态 import、require/createRequire 与 `process.getBuiltinModule` 各加载通道同样命中。唯一例外是 litenvi-node 内置浏览器门面 `scripts/lite-browser.mjs`（随 litenvi 例外登记放行）。同时配置工厂 `createConfig()` 的缺省 `deniedModules` 回归五个原生模块（`node:fs`、`node:http`、`node:https`、`node:child_process`、`node:process`），不再追加 `playwright`。升级指引：升级前传了自定义 `deniedModules`（不含 playwright）的项目，升级后会开始报 `playwright` 违规——请把浏览器驱动改走 `litenvi-node/lite-browser.mjs`；确需自管的项目没有配置豁免口。
- **新增规则 `atb/no-unregistered-eslint-disable`：行内禁用指令集中登记审查 (REQ-20261215-002)**：行内禁用注释（`eslint-disable-line` / `eslint-disable-next-line`）必须先登记才放行——未登记指令按指令列出的每个规则 ID 逐条报 `unregisteredDisable`；整文件禁用与范围禁用对（`eslint-disable` / `eslint-enable`）、未指定规则 ID 的全禁、试图禁用本规则的指令一律报错（`wholeOrRangeDisable` / `allRulesDisable` / `selfDisable`）。豁免唯一入口是配置工厂 `eslintDisableEntries`（规则选项 `entries`），按「文件 + 规则 ID + 目标行文本」三元组精确匹配，一条登记只放行一次；源码行或规则 ID 变动、指令已删除、登记重复残留报 `staleEntry` 提醒更新。走工厂的项目无须额外配置（缺省登记清单为空），升级前已存在的行内禁用升级后会逐条报错，请逐条登记或移除；手动接入与登记示例见 [README 的行内禁用指令登记审查](./README.md#行内禁用指令登记审查no-unregistered-eslint-disable)。
- **新增规则 `atb/no-unasserted-page-click-in-test`：页面用例点击后必须有结果断言 (REQ-20261217-003，文档口径经 REQ-20261221-002 更正)**：测试文件里经真实页面句柄发出的点击类页面操作（`click`、`dblclick`、`tap`、`check`、`uncheck`、`setChecked`、`fill`、`selectOption` 八种），同一用例回调内点击之后必须有实际断言（node:assert 系方法或 expect 链）核对点击带来的结果——点击之前的断言不算覆盖，中间点击由其后的断言一并覆盖；helper 函数体内的点击沿本文件实际调用点归属用例（被多个用例调用时逐个判定），未被调用的 helper 不检查；钩子里的点击、`page.evaluate` 回调内的 DOM 合成点击、非页面句柄上的同名方法与 hover 等清单外操作不检查。使用配置工厂时默认以 `error` 启用；点击的真假归 `no-fake-page-interactions-in-test`，断言质量归 `no-invalid-test-assertions`。升级后点击后无断言的存量用例会新增报错，按诊断补断言即可。
- **配置工厂默认接线 `atb/no-missing-exports-tests` (REQ-20261216-001)**：`createConfig()` 产出的根配置块（锚定 `eslint.config.mjs` / `eslint.config.ts`）现在与 `atb/no-missing-config-tests`、`atb/no-missing-bin-tests` 同块接线公开方法覆盖守护，级别 `error`，工厂入参 `testDir` 与 `packageJsonPath` 同名透传给规则选项——走工厂的使用方无须任何配置，`exports` 声明的公开方法没有实际调用证据时 lint 会直接报出。升级影响：此前手动注册过该规则的项目，手动配置与工厂接线同规则同参，flat config 下不产生重复诊断，现有手动配置可保留或删除；此前未接线的走工厂项目会新增诊断，按报错补齐 export 分区约定命名的覆盖用例即可。
- **默认配置拦截宽松依赖版本范围（REQ-20261215-001）**：`createConfig` 在 package.json 清单块以 `['error', { rangeType: 'pin' }]` 接线第三方规则 `package-json/restrict-dependency-ranges`——registry 依赖写 `^1.1.0`、`~1.1.0` 这类浮动范围即报错（诊断文案指明只接受精确版本），dependencies 与 devDependencies 同受管辖；精确版本（含 `v` 前缀、预发布与构建元数据）与本地 `file:`/`link:` 来源照常放行，`latest` 等 dist-tag 仍由 `atb/no-loose-dependency-specs` 报告、不重复报。该第三方插件此前只提供 JSON parser，本次起在清单块额外注册这一条规则（不继承其 recommended 的其余规则）。接入项目升级后，清单里的浮动范围会新增报错，请先改成精确版本再升级。

### 修正

- **守护测试统一命名保留 `.test.mjs` 结尾 (BUG-20261224-002)**：`no-missing-config-tests` 的守护测试命名约定此前（REQ-20261214-003 分析稿）定为 `<配置主干>-<非空后缀>-test.mjs` 连字符形态，并把点分 `.test.mjs` 判错名——与 Node 生态和 `node --test` 的默认识别（`*.test.mjs`）相反，测试文件必须靠手写 glob 才能被测试发现，忘改 glob 就静默漏跑全部用例。经人工确认后本版把统一命名翻转为「以 `.test.(mjs|ts|mts|cts)` 结尾、后缀段可省」：`<主干>.test.mjs` 与 `<主干>-<后缀段>.test.mjs` 都是合规守护/覆盖名；三条分区规则的命名校验只判旧连字符形态（`-test.`、`-tests.`）错名，不再核前缀与空后缀段；入口规则 `no-undeclared-entry-in-test` 的 config 分区守护名识别扩到新名族；litenvi-node 身份的 native-reference 守护名豁免扩到新形态，旧形态在过渡期继续放行。本仓 99 个存量测试文件已随本版整体改名为 `.test.mjs` 结尾（升级指引见上文 REQ-20261214-003 条目）。
- **启用 skillsDir 后按技能目录名命名的配置守护测试不再判错名 (BUG-20261224-001)**：`atb/no-missing-config-tests` 的守护定位此前只按包清单、根配置与 hooksDir 的登记清单认定 config 分区守护文件名，登记时漏传 skillsDir——启用技能目录的项目按技能目录名命名的守护测试（如 skills/atb-req/SKILL.md → config/atb-req-<后缀>.test.mjs）不被认作守护，且规则选项 schema 未声明 skillsDir，直接给规则传该选项会被 ESLint 选项校验拒绝，配置工厂也未透传；同一文件却被 no-undeclared-entry-in-test 认作合法技能守护，两条规则口径互相矛盾，lint 无法归零。现规则选项新增可选字符串 skillsDir 并把它传入登记清单——技能目录名计入守护锚定的已登记配置名；技能条目保持不强制守护的既有语义（不为技能报缺守护测试）；配置工厂与 hooksDir 同形透传（缺省始终携带空字符串，与入口检查块的接线形态一致）。未启用 skillsDir 的项目登记清单与诊断逐项不变；skillsDir 非法值（绝对路径、越界、项目根）沿配置登记既有 fail-loud 校验明确报错。升级影响：此前启用 skillsDir 的项目升级后按技能目录名命名的守护测试诊断消失，其余报告不变。
- **`atb/no-missing-exports-tests` 采信更多常规测试形态 (REQ-20261222-002)**：修三处证据口径缺口——(1) ESM 默认导入入口模块后的「默认导入名.成员」调用与具名导入同等采信（此前默认导出对象以简写引用顶层函数/类时引用链不解析，下游门面用例明明调用了仍被报缺证据），动态导入命名空间（`await import(spec)` 直取或经装配函数 `return import(spec).catch(...)` 中转）的成员调用与静态 `import * as ns` 同等采信；(2) 访问器（`get`）与只读数据属性（字面量、成员引用等只读值）的用例读取即构成证据，不要求调用形态，对象/数组容器成员维持不单列要求，可调用成员仍要求实际调用（成员读取不算）；(3) export 分区命名校验对包身份为 litenvi-node（清单 `name`/`type`/`exports` 形状与原生模块例外同一套校验）的项目放行原生对照守护文件——`native-reference.test.mjs` 与 `native-reference-<后缀>.test.mjs` 都不判错名（识别谓词与模块豁免侧共用，不开放项目例外配置），其他项目分区内的旧连字符形态文件照报。升级影响：此前经默认导入/只读成员取证失败的项目升级后相应诊断消失；litenvi-node 的原生对照守护文件不再报错名；其余报告不变。
- **litenvi-node 测试文件的模块豁免不再写死文件名 (REQ-20261222-001)**：`atb/no-blacklist-module-imports`（及共用同一识别的入口纪律与生命周期检查）此前把 litenvi-node 的两个测试文件写死为 `scripts/tests/export/lite-os.test.mjs` 与 `native-reference.test.mjs`，下游测试文件一改名（含按统一命名改名）豁免即失效。现改为按「文件角色 + 命名约定」识别：export 分区内统一命名 `<前缀>[-<后缀段>].test.mjs`（后缀段可省）的覆盖测试按前缀授权——前缀 `lite-os` 允许 `node:os`（带或不带后缀段均有效），前缀 `native-reference` 允许原生对照既有五模块集合（node:child_process、node:fs、node:http、node:net、node:os）；旧连字符形态（`-test.`、`-tests.`）不豁免，过渡期旧统一命名 `native-reference-<后缀>-test.mjs` 在下游完成改名前保持授权（BUG-20261224-002）。生产文件的精确路径豁免与包身份校验（`name`、`type`、`exports` 形状）不变，仍不开放项目例外配置。升级指引：litenvi-node 仓按统一命名改名测试文件后豁免自动保持；非 litenvi-node 项目不受影响。
- **`atb/no-missing-exports-tests` 按访问级别区分入口成员 (REQ-20261222-001)**：识别入口成员时按 f_/i_/t_/无前缀公开的前缀口径分类——`i_` 包内协作成员不再要求测试证据也不报错（访问级别纪律规定测试不得调用生产侧 `i_`，此前这类成员被列入须取证清单、永远无法合规）；越级导出的 `f_` 成员不再由本规则报告（归 `no-wrong-access-level` 等访问级别规则）；无前缀公开成员与 `t_` 测试专用成员仍要求实际调用证据，证据口径不变（直接调用或经实际调用的辅助函数）。升级影响：此前因 `i_` 导出被本规则报缺证据的项目升级后相应诊断消失，其余报告不变。
- **原生对照文件的入口纪律识别随豁免同步 (REQ-20261222-001)**：`atb/no-undeclared-entry-in-test` 识别「原生对照文件」（export 分区内允许对照外部命令）改为与模块规则同一识别——统一命名前缀 `native-reference` 的覆盖测试与旧守护名 `native-reference.test.mjs` 都被认作原生对照，不再只认旧名。
- **文档更正：「写请求代替用户操作」的真实检查范围 (REQ-20261221-002)**：更正 README 与 FEATURES 里 `atb/no-fake-page-interactions-in-test`「不用写请求代替用户操作」这一不成立的说法。该规则对写请求的默认检查只覆盖 `page.evaluate` 回调内的 fetch 写请求；「直接调 HTTP」归 directHttp 检查，只识别全局 `fetch` 与 `XMLHttpRequest`，且需显式开启 `banDirectHttp` 选项——配置工厂默认不开，经测试环境句柄（如 `f.environment.http.request('POST', …)`）发出的写请求它看不到。绕过页面发写请求的界面用例由 REQ-20261221-001 登记的规则承接拦截，该规则不在本版交付。两条相关规则（`atb/no-fake-page-interactions-in-test` 与 `atb/no-unasserted-page-click-in-test`）的实现与规则测试均不变；同批更正需求 REQ-20261217-003 条目文档的同款表述，其验收标准中未经任何用例验证的「修复前红灯」一条改为：本单不交付该用例，SC-TR-03 的修正由 agent-team-board REQ-20261221-014 承接。
- **`atb/no-missing-test-comment` 紧邻注释按四要素逐项检查 (REQ-20261215-005)**：用例紧邻注释从「有注释即可」升级为逐项核对「场景：」「输入：」「预期：」三个内容要素标记（注释文本含标记即视为具备），缺任一项报 `missingElements` 并点名缺失项，完全没有紧邻注释视同三项全缺；「单号」沿用 `requireItemNumber` 选项报 `missingItemNumber`。`no-missing-test-comment`、`no-fixed-sleep-in-test`、`no-invalid-test-assertions`、`no-missing-bin-tests`、`no-out-of-level-access`、`no-undeclared-entry-in-test` 与 `no-wrong-access-level` 七条规则的报错文案自带写法要求并引用参考文档出处，参考文档目录可经新选项 `referencesDir` 配置（缺省 `agent-team-board/runtime/skills/references`）。升级后注释未按四要素标注的存量用例会新增报错，按诊断补标注即可。
- **`atb/no-business-imports-in-lib` 放行库内动态加载 (REQ-20261218-001)**：动态加载目标可静态确定落在 `libDir`（缺省 `scripts/lib`）之内时——当前文件在库内，或完全静态的相对基准目录解析后仍在库内——不再报 `unresolvedTarget`，库内模块互载不再误报；其余无法静态确定的目标与库外加载维持报告，判定口径不变。
- **`atb/no-missing-exports-tests` 入口无合规覆盖文件时不再崩溃 (BUG-20261222-001)**：入口在 export 分区内没有任何合规命名覆盖文件时，规则内部统计对象缺少 `readNames` 字段，读取 `covered.readNames` 抛 `TypeError` 中断 lint；现缺失形态返回与有文件时同形的空统计，规则按「缺少测试证据」正常报告该入口，不再崩溃。
- **npm 包单一化许可证文件 (BUG-20261220-001、BUG-20261221-001)**：按 agent-team-board REQ-20261220-007 的口径，仓库根与发布包只保留无扩展名 `LICENSE`——`LICENSE.md` 与 `LICENSE_en.md` 已删除并从 npm `files` 白名单移除（两份变体曾随已发布的 1.3.0 分发），发布文档互链不再指向两个变体，包内文档相对链接可达性有守护用例；`package.json` 的 `license` 字段与 `LICENSE` 正文保持 MIT 不变。

## 1.3.0

- 默认模块黑名单新增 `playwright`，直接加载该包或其子路径会触发 ESLint 报错。

### 移除

- 移除 `atb/no-unmanaged-js` 及其具名导出 `unmanagedJs`。曾手动启用的项目须删除对应规则配置。

### 新增

- **`atb/no-blacklist-module-imports` 检出全局定时器的直接调用 (REQ-20261211-001)**：受管代码里裸名调用 `setTimeout` / `setInterval` / `setImmediate` / `clearTimeout` / `clearInterval` / `clearImmediate`（名字没有被本文件的局部变量、参数或导入遮蔽），或经 `globalThis` / `global` 成员调用（含方括号取属性）时报错，提示改从 `litenvi-node/lite-timer.mjs` 导入同名函数——这样测试才能冻结时钟、控制定时器。从该门面导入的同名函数（含本地别名）与本文件同名局部实现照常放行。配置工厂传入 `browserDir` 时，该目录下的文件不检查定时器调用（页面定时器由 page.clock 控制）；未配置时没有任何目录被豁免。模块加载检查的范围不变。接入项目升级后 Node 一侧未迁移的裸名调用会新增报错，请先完成迁移再升级插件。
- **新增规则 `atb/no-unregistered-browser-global-export` (REQ-20261217-001)**：浏览器源码（工厂 `browserDir` 目录）向页面全局（`window`、`globalThis`、`self`、`globalThis.window` 及静态别名）写入未登记的自定义接口即报错——点访问、静态方括号键、复合赋值、`++/--`、`Object.assign` 字面量与 `Object.defineProperty` 字面量键逐处检查，动态键等无法静态确定的写入给出可操作指引。合法入口经工厂新选项 `browserGlobalEntries` 按「文件 + 精确属性名 + 用途说明」登记（缺 `browserDir` 不接线），登记仅在登记文件内放行；级别沿用 f_/i_/t_/无前缀公开同一套前缀口径：`f_` 与双下划线形态不得进入页面全局导出面，句柄对象字面量的越级 i_/t_ 成员与生产消费 `t_` 入口分别点名 no-wrong-access-level / no-out-of-level-access。判定口径与登记示例见 [README 的页面全局导出面](./README.md#页面全局导出面no-unregistered-browser-global-export)。

- **配置工厂接入 TypeScript（REQ-20261215-003）**：`createConfig` 把 `**/*.ts` 与 `**/*.tsx` 纳入受管范围——全部 atb 规则块与内置基线规则（`no-undef`、通配符导入禁令等）对 TS 文件生效，判定口径与 JS 相同。TS 家族以独立解析面块覆盖同一批规则（块级 `languageOptions` 隔离），js/mjs/cjs 保持既有 Espree 解析面与三扩展名，检查结果不变。`.ts`/`.tsx` 经运行时依赖 `typescript-eslint` 接线解析器，类型注解、`import type`、枚举、非空断言、类字段访问修饰符、旧式装饰器（`@ccclass`/`@property` 形态）与 `resolveJsonModule` 式 JSON 导入均可解析；`.tsx` 的 JSX 按文件名自动启用。接入步骤与边界说明见 [README 的 TypeScript 项目接入](./README.md#typescript-项目接入)。
- **布局约定对 TS 文件生效（REQ-20261215-004）**：`testDir` 下的 `.ts`/`.tsx` 测试文件受测试纪律规则管辖（`.test.ts` 与 `.test.js` 同一分区与入口纪律）；`browserDir` 下的 TS 文件声明浏览器内置全局，目录外 TS 文件保持 Node 全局；`depsDir` 与八层内置忽略层同样豁免 TS 文件。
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
