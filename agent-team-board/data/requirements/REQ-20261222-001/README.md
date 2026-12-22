# REQ-20261222-001 原生模块豁免表去硬编码，exports 守护按访问级别区分 i_/t_/只读成员

- 状态：submitted（待人工接受）
- 创建：2026-12-22T00:32:47.739Z

## 描述

两处规则与 litenvi-node 的仓库约定对不上：(1) test-module-exceptions.mjs 把 litenvi-node 可直接加载原生模块的测试文件名写死为旧命名，下游文件改名后豁免失效，且与 REQ-20261214-003 的统一命名互相矛盾；(2) no-missing-exports-tests 把入口导出的每个成员（含包内协作 i_、测试专用 t_ 与只读访问器）都列为须有测试调用证据，而下游 AGENTS 规定测试不得调用生产侧 i_，这类成员无法合规满足。来源：litenvi-node REQ-20261216-002 待人工决策 q2。

## 背景

本仓（atb-eslint-plugin）有两条规则内置了「litenvi-node 例外」，例外的写法决定了下游 litenvi-node 仓能否全绿。下游 REQ-20261216-002（让 litenvi-node 继承插件的 bin 与 exports 测试覆盖检查）因此停放，实测数据取自 2026-12-22：下游停放工作区 `1c7ddab` 对本仓源码 `4021925` 跑 lint，共 494 例，其中与本单相关的如下。

- `atb/no-missing-exports-tests` 缺证据 97 例：无前缀公开成员 34、`t_` 50、`i_` 13。
- `atb/no-blacklist-module-imports` 1 例：下游测试文件加载 `node:os` 被判违规。

两处规则的现状：

1. **豁免表按文件名写死。** `scripts/lib/test-module-exceptions.mjs` 的 `f_LITENVI` 表列出了 litenvi-node 里可以直接加载原生模块的文件，测试文件那两行写的是 `scripts/tests/export/lite-os.test.mjs` 和 `scripts/tests/export/native-reference.test.mjs`。下游把覆盖测试改名为 `lite-os-core-tests.mjs` 后不在表内，`node:os` 立即报错。
2. **豁免表与本仓自己的新命名矛盾。** REQ-20261214-003 把覆盖测试统一命名为 `<入口名>-<后缀>-test.mjs`，并把 `.test.` 判为错名。按新命名下游应改成 `lite-os-<后缀>-test.mjs`，同样不在表内。也就是说，下游无论用旧名还是新名都过不了这条规则。
3. **exports 守护不区分访问级别。** `scripts/lib/exports-test-analysis.mjs` 识别成员时不看名字前缀，入口文件 `export` 出来的函数一律当作「公开方法」要求调用证据。litenvi-node 的 `scripts/lite-browser-clipboard.mjs` 同时导出 `writeText`、`readText`（公开）和 `t_mock`、`t_calls` 等（测试专用），全部被同样对待。本仓已有访问级别判定 `i_accessLevelOf`（`naming-conventions.mjs`），这条规则没有用它。

## 痛点

1. **下游改名就断。** 豁免表写的是 litenvi-node 某一时点的文件名，下游测试文件一改名、或本仓命名约定一变，豁免就失效。而这条规则明确不开放项目例外配置，下游没有任何自救手段。
2. **有些成员永远无法合规。** litenvi-node 的 AGENTS 规定：`i_` 是同包同侧协作接口，测试不得调用生产代码的 `i_`。但 exports 守护要求入口导出的 `i_` 成员也要有测试调用证据。下游只有两个选择：违反自己的 AGENTS 去调用 `i_`，或者让 lint 永远红着。
3. **只读访问器被当成方法。** 部分 `t_` 成员是只读访问器（读取调用记录、挂起计数等），不是用来「调用并观察结果」的方法。按「实际调用」要求证据与它的使用方式不符（此点为下游停放报告的描述，本轮未逐个核实）。

## 规格

（每条附可观察的验收条件。原标注「待确认」的三处方案取舍已于 2026-12-22 人工定案，结论写在各条末尾。）

### SPEC-01 原生模块例外不再依赖测试文件的精确文件名

litenvi-node 例外表里测试文件那两行，改为按「文件角色 + 命名约定」识别，不再写死文件名：

- export 分区里前缀等于入口名 `lite-os` 的覆盖测试（即 `lite-os-<后缀>-test.<ext>`，与 `naming-conventions.mjs` 的统一命名同源），允许加载 `node:os`；
- 原生对照测试（前缀 `native-reference`）允许加载现有的原生模块集合；
- 生产文件那几行（`scripts/lite-fs.mjs` 等）保持精确路径不变；
- 包身份校验（`name`、`type`、`exports` 形状）保持不变，防止别的项目借同名文件借用权限。

验收：夹具项目的 export 分区里放 `lite-os-core-test.mjs`，加载 `node:os` 不报错；改名为 `lite-os-other-test.mjs` 仍不报错；前缀不是 `lite-os` 的文件加载 `node:os` 照报。

- 已定案（2026-12-22 人工）：接受「按入口名前缀识别」，按本规格实施。另一种做法是开放项目级例外配置，但与本规则「不开放项目例外配置」的现有承诺冲突，不采用。

### SPEC-02 exports 守护按访问级别区分成员

`no-missing-exports-tests` 识别入口成员时调用 `i_accessLevelOf` 按前缀分类：

- 无前缀成员：要求测试调用证据（现状不变）；
- `i_` 成员：不要求证据，也不报错——按访问级别纪律，测试本来就不能调用生产侧的 `i_`；
- `t_` 成员：要求证据（已定案，见本节末）；
- `f_` 成员被导出：不属于本条规则的范围，仍由 `no-wrong-access-level` 等规则处理，本规则不重复报告。

验收：夹具入口同时导出 `create`（无覆盖）、`i_helper`（无覆盖）、`t_mock`（有覆盖），只报 `create` 缺证据一条。

- 已定案（2026-12-22 人工）：`t_` 成员仍要求证据。`t_` 是测试专用接口，理应有用例实际用到；下游实测的 50 例 `t_` 缺证据据分析是文件错名导致覆盖不被计入（未验证），改名后应自然消除，到时再看是否有真实缺口。

### SPEC-03 只读访问器的证据口径（已移除，2026-12-22 开发核实）

原规格：成员为 `get` 访问器时，「读取该属性」即构成证据，不要求是函数调用形态。

已定案（2026-12-22 人工）：开发时先核实下游报出的 `t_` 缺证据里确实存在访问器形态；存在则按本规格实施，若不存在，本条从本单移除，并把核实结果写进 design.md。

核实结论（2026-12-22 开发，本条移除）：下游停放工作区 `1c7ddab`（本单背景 494 例数据的来源）中，报 `t_` 缺证据的成员全部为可调用形态（具名导出函数或对象字面量方法简写），下游 scripts 全树检索也没有任何 `t_`/`i_` 成员是 `get` 访问器——全树仅 `lite-process.mjs` 的六个无前缀公开成员（`argv`/`env`/`pid`/`platform`/`version`/`execPath`）为访问器，仍按 SPEC-02「无前缀成员要求证据」的现行口径处理。核实过程与检索命令见 design.md「SPEC-03 核实结论」。原验收（`get t_calls()` 只读取即计证据）随本条移除，不实施。

### SPEC-04 文档与变更记录同步

README「公开方法覆盖守护」节、FEATURES 规则表、CHANGELOG 未发布节写明：访问级别的区分口径，以及 litenvi-node 例外的识别方式。

## 未覆盖范围

- 不改 REQ-20261214-003 的命名约定本身。
- 不处理下游 litenvi-node 的文件改名、测试 glob 与 AGENTS 约定调整，这些归下游 REQ-20261216-002 重启收口时处理。
- 下游另有 372 例与本单无关的 lint 错误（用例注释四项 361、点击后无断言 8、依赖版本未钉死 3），不在本单范围。

## 验收标准

- [ ] **AC-01（SPEC-01）**：litenvi-node 例外对测试文件的识别不再依赖精确文件名，三种命名场景（新命名、改后缀、非 lite-os 前缀）结果符合规格。
- [ ] **AC-02（SPEC-02）**：导出 `i_` 成员不再要求调用证据；无前缀成员与 `t_` 成员仍要求；同一入口只报真实缺口。
- [x] **AC-03（SPEC-03）**：已核实并移除——下游报出的 `t_` 缺证据成员均为可调用形态、无 `get` 访问器，按定案口径本条不实施（核实过程见 design.md）。
- [ ] **AC-04（SPEC-04）**：README / FEATURES / CHANGELOG 中英文口径与实际行为一致。
- [ ] **AC-05（下游验证）**：下游 litenvi-node 停放工作区按新命名改名后，`no-blacklist-module-imports` 0 例，`no-missing-exports-tests` 无 `i_` 相关诊断。
