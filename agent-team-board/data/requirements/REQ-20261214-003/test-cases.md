# 测试用例 — REQ-20261214-003 统一 bin、config 和 export 分区的测试文件命名与递归校验

> v2 分析模式：本单全部用例为「统一命名与递归命名校验」新行为的红灯用例（实现未落地，断言真实失败）；实现合入后应全部转绿。护栏用例不登记。

## 用例统计

**总数 40 例，全部为本单新增/修订后的红灯用例**，无占位、无未实现跳过。分布：

| 规格 | 用例 | 数量 | 所在文件 |
| --- | --- | --- | --- |
| SPEC-01 统一命名形态与三类前缀来源 | SC-01～SC-12 | 12 | 三个既有规则测试文件 |
| SPEC-02 递归命名校验与错名逐文件报告 | SC-13～SC-16 | 4 | 三个新建命名校验文件 |
| SPEC-03 错误前缀、空后缀、旧命名判错名 | SC-17～SC-21 | 5 | 新建文件 3 例 + 既有文件 2 例 |
| SPEC-04 bin 前缀取清单命令名 | SC-22～SC-24 | 3 | 新建 bin 文件 1 例 + 既有 bin 文件 2 例 |
| SPEC-05 命名与行为证据分立 | SC-25～SC-39 | 15 | 三个既有规则测试文件 |
| SPEC-06 前缀须对应已识别目标 | SC-40 | 1 | 新建 bin 文件 |

- 测试文件（6 份，均在 export 分区，入口为清单 `./rules/*.mjs` 自引用导入，helper 仅 `scripts/tests/lint-fixture.mjs` 的 `i_createFixture`——lite-fs 内存卷装配，`finally` 中 `t_unmock` 复位）：
  - `scripts/tests/export/no-missing-bin-tests-core-test.mjs`（修订 11 例红 + 7 例不受检绿）
  - `scripts/tests/export/no-missing-config-tests-core-test.mjs`（修订 8 例红 + 3 例不受检绿）
  - `scripts/tests/export/no-missing-exports-tests-core-test.mjs`（修订 12 例红 + 3 例修订后仍双向绿 + 5 例不受检绿）
  - `scripts/tests/export/no-missing-bin-tests-naming-test.mjs`（新增 5 例）
  - `scripts/tests/export/no-missing-config-tests-naming-test.mjs`（新增 2 例）
  - `scripts/tests/export/no-missing-exports-tests-naming-test.mjs`（新增 2 例）
- 夹具均为测试文件内的字符串（写入内存卷的"被检项目"文件），命名校验针对内存卷文件名，不受本仓 lint 的测试文件身份规则影响。

### 用例影响（规格变化 → 修订动作）

规格把三分区命名统一为 `<前缀>-<非空后缀>-test.mjs`（bin 前缀改取清单命令名），并新增"错名文件逐个报告相对路径"，影响三个既有规则测试文件中所有以旧命名（`-tests.` / `.test.`）作合规夹具、或断言错名文件不产生独立诊断的用例：

| 用例（文件） | 修订动作与原因 | 本轮结果 |
| --- | --- | --- |
| bin 文件 11 例（valid 4 例、testDir 定制、缺用例点名、只读清单、调用其他命令、文件名不匹配、缺后缀段、静态分析失败） | 夹具改统一命名（bin 前缀改命令名）；文件名不匹配/缺后缀段两例预期改为「命名诊断 + 缺用例」双报告 | 全部红灯，登记为 SC-01～SC-03、SC-20、SC-23～SC-29 |
| config 文件 8 例（双配置守护齐、深层递归、packageJsonPath 定制、目录外同名不算、缺守护报告、无真实读取、有读取无断言、断言不含关键字段） | 守护夹具改 `<配置名>-<后缀>-test.mjs`；packageJsonPath 定制例补 `package.json` 作包根锚（原夹具无 package.json 时规则锚定失败、断言空转）；目录外同名例的分区外文件改用统一命名 | 全部红灯，登记为 SC-04/05/06/30/31/32/33/34 |
| export 文件 12 例红（显式入口、通配逐文件、部分方法、通配新增、helper 间接、重导出 CJS、公开类、拆分、深层定位、文件名未按入口、缺后缀、未知展开） | 覆盖夹具改统一命名；文件名未按入口/缺后缀两例预期改为「命名诊断 + 缺失方法」双报告 | 全部红灯，登记为 SC-07～SC-12、SC-21、SC-35～SC-39 |
| export 文件 3 例修订后仍双向绿（仅导入未调用、读成员与提及、放错分区不算） | 仅夹具改统一命名；断言只核对 messageId/计数/方法名，新旧口径下均成立，不登记（登记只收红灯） | 绿，随实现保持绿 |
| 三文件其余 15 例不受检（bin 7、config 3、export 5） | 未改：核查依据——无分区内测试文件（未声明 bin、入口缺失、入口目标缺失、export 星号）、非锚点不检（锚点外×3）、选项校验先于扫描（绝对路径×4）、被测规则不在本单（新命名 bin 逐例检出、非约定命名不受逐例检查、测试互导，分别测 no-undeclared-entry-in-test 与 no-test-case-imports-in-test） | 绿，保持 |

### 执行记录（2026-12-22，实现未合入）

```bash
node --test scripts/tests/export/no-missing-bin-tests-unified-naming-tests.mjs scripts/tests/export/no-missing-config-tests-unified-naming-tests.mjs scripts/tests/export/no-missing-exports-tests-unified-naming-tests.mjs
# 9/9 红（断言失败：expected/actual 不符，无加载错误）
node --test scripts/tests/export/no-missing-bin-tests.test.mjs scripts/tests/export/no-missing-config-tests.test.mjs scripts/tests/export/no-missing-exports-tests.test.mjs
# 49 例中 31 红（断言失败）、18 绿（不受检用例）
npm run lint   # 0 错 0 警
npm test       # 1505 例：1465 绿、40 红——失败全部为本单登记用例，无其他文件受影响
```

### 执行记录（2026-12-22，实现轮转绿与交回复核）

```bash
npm run lint   # 0 错 0 警（exit 0）
node --test scripts/tests/export/no-missing-bin-tests-core-test.mjs scripts/tests/export/no-missing-config-tests-core-test.mjs scripts/tests/export/no-missing-exports-tests-core-test.mjs scripts/tests/export/no-missing-bin-tests-naming-test.mjs scripts/tests/export/no-missing-config-tests-naming-test.mjs scripts/tests/export/no-missing-exports-tests-naming-test.mjs
# tests 58 / pass 58 / fail 0——登记的 40 例（SC-01～SC-40）实现后全部转绿
```

- 实现轮（dev run-20261222-041）完成规格实现并把本仓 94 份测试文件统一改名为 `<前缀>-<非空后缀>-test.mjs`（改名映射与验证证据见 test-report.md）；上报曾被已确认用例保护检查拦下——保护按认领时快照的文件路径比对，改名被判「删除」。开发已同步本单与 19 个历史条目 test-cases.md 里指向改名文件的 code-ref path（bash 执行记录块为历史留痕，保持原样），随后交回分析复核。
- 交回分析复核（本轮）：24 份条目文档共 295 处 code-ref 引用全部能解析到唯一具名用例，本单 40 例与领取清单逐字一致（免红灯核验）；登记路径同步无缺口、无用例实质修订。开发重新认领后即可直接上报。另发现 16 处 stale 引用（REQ-20261213-001 15 处、REQ-20261216-001 1 处）指向 `no-undeclared-env-vars*` 旧文件——那是 REQ-20261217-002 已合并重构（规则改为 no-unregistered-env-values、用例重写）留下的历史遗留，不在本单改名清单与用例保护拦截范围内，两单均已合并，本轮未改动。

## 场景登记

- SCEN-01 使用方按统一命名在三分区放置合规文件并提供行为证据，规则放行（对应：SPEC-01 SC-01～SC-12）。
- SCEN-02 分区根与任意深度子目录出现错名测试文件，每文件一条含相对路径的命名诊断，改名后消失（对应：SPEC-02 SC-13～SC-16）。
- SCEN-03 错误前缀、空后缀、旧命名三类形态判错名（对应：SPEC-03 SC-17～SC-21）。
- SCEN-04 bin 前缀随清单命令名而非入口文件名（对应：SPEC-04 SC-22～SC-24）。
- SCEN-05 命名与行为证据分立：错名不承担覆盖、合规缺证据仍报、其他分区不算（对应：SPEC-05 SC-25～SC-39）。
- SCEN-06 分区无目标时前缀核对仍然生效（对应：SPEC-06 SC-40）。

## 具体用例

### SPEC-01 统一命名形态与三类前缀来源

统一命名形态与三类前缀来源：三个分区的测试文件统一命名形态 `<前缀>-<非空后缀>-test.mjs`。bin 前缀取清单 bin 的命令名（字符串形态按包名短名认定命令，沿既有判定不变），config 前缀取配置文件名去掉扩展名（hook JSON 按 basename 去扩展名，技能 SKILL.md 按技能目录名），export 前缀取导出入口文件名去掉扩展名。TS 系扩展变体（.ts/.mts/.cts）沿用家族既有扩展集合，本单不改变扩展集合。

##### SC-01 bin 合规统一命名且直接驱动入口——放行

夹具：清单 bin（cli、deploy），bin 分区各放 `<命令名>-<后缀>-test.mjs` 并 spawnSync 驱动各自入口。预期：零诊断。当前红因：统一命名未被识别，报 missingBinTestFile。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests-core-test.mjs",
  "method": "test_valid_每个_bin_命令都有实际调用用例放行"
}
```

##### SC-02 bin 合规命名经实际调用的 helper 驱动入口——放行（分区 helper 非测试形态，不参与命名校验）

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests-core-test.mjs",
  "method": "test_valid_经实际调用的_helper_驱动入口放行"
}
```

##### SC-03 testDir 定制——定制目录 bin 分区的统一命名文件可定位，默认目录缺用例照报

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests-core-test.mjs",
  "method": "test_valid_testDir_定制候选目录"
}
```

##### SC-04 config 双配置统一命名守护齐（URL 读取 + import 读取两种形态）——放行

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-config-tests-core-test.mjs",
  "method": "test_valid_双配置守护齐放行"
}
```

##### SC-05 config 统一命名守护文件在分区内深层子目录递归定位——放行

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-config-tests-core-test.mjs",
  "method": "test_valid_约定名在_config_分区内深层递归定位"
}
```

##### SC-06 config packageJsonPath 定制——守护名随清单路径变化（manifest.json → manifest-fields-test.mjs；package.json 仅作包根锚定）

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-config-tests-core-test.mjs",
  "method": "test_valid_packageJsonPath_定制守护名"
}
```

##### SC-07 export 显式入口全方法（命名函数 + 默认导出对象方法）统一命名覆盖——放行

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests-core-test.mjs",
  "method": "test_valid_显式入口全部公开方法有用例放行"
}
```

##### SC-08 export 通配入口逐文件枚举、各自统一命名覆盖——放行

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests-core-test.mjs",
  "method": "test_valid_通配入口逐文件覆盖放行"
}
```

##### SC-09 export 同一入口按不同后缀拆分多个统一命名文件联合覆盖——放行

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests-core-test.mjs",
  "method": "test_valid_同一入口按后缀拆分联合覆盖放行"
}
```

##### SC-10 export 经实际调用的辅助函数（本地与跨文件）间接调用——放行

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests-core-test.mjs",
  "method": "test_valid_经实际调用的辅助函数间接调用放行"
}
```

##### SC-11 export 重导出、条件导出与 CJS 入口识别成员并采纳统一命名用例——放行

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests-core-test.mjs",
  "method": "test_valid_重导出与条件导出与_CJS_入口放行"
}
```

##### SC-12 export 深层子目录统一命名文件递归定位——放行

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests-core-test.mjs",
  "method": "test_valid_export_分区内深层定位放行"
}
```

### SPEC-02 递归命名校验与错名文件逐个报告

递归命名校验与错名文件逐个报告：三条规则递归校验各自分区（含任意深度子目录，跳过 node_modules 与点号目录）里的测试文件，凡属测试文件形态（`.test.`、`-tests.`、`-test.` 三类）而命名不符合 SPEC-01 的文件，逐个独立报告命名诊断，诊断包含该文件相对仓库根的 POSIX 相对路径；即使分区里已有合规用例满足覆盖要求，错名文件的命名诊断也不省略。非测试形态的文件（分区内共享 helper 等）不参与命名校验；命名校验按文件名判定，不解析文件内容。子目录错名文件改为合规名称后，该文件的命名诊断消失。

##### SC-13 bin 分区根目录与子目录错名文件逐个报告（合规覆盖在位，恰好两条命名诊断，各含相对路径）

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests-naming-test.mjs",
  "method": "test_invalid_根分区与子目录错名文件逐个报告"
}
```

##### SC-14 config 分区旧点分命名（package.test.mjs）与深层旧命名逐个报告（统一命名守护齐备）

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-config-tests-naming-test.mjs",
  "method": "test_invalid_根分区与子目录错名文件逐个报告"
}
```

##### SC-15 export 分区根目录与子目录错名文件逐个报告（统一命名覆盖在位）

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests-naming-test.mjs",
  "method": "test_invalid_根分区与子目录错名文件逐个报告"
}
```

##### SC-16 bin 子目录错名文件改合规名后命名诊断消失，仅剩根分区错名一条，且不叠加缺用例报告

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests-naming-test.mjs",
  "method": "test_invalid_子目录文件改合规名后命名诊断消失"
}
```

### SPEC-03 三类错名形态判错名

三类错名形态判错名：前缀不对应分区内任何目标（错误前缀）、`<前缀>-test.mjs` 缺后缀段或 `-test.mjs` 前一段为空（空后缀）、旧命名（`-tests.` 连字符复数与 `.test.` 点分形态）都判错名并按相对路径报告。

##### SC-17 bin 三类错名（错误前缀 deploy-help-test.mjs、空后缀 cli-test.mjs、旧命名 cli-check-tests.mjs）各一条命名诊断

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests-naming-test.mjs",
  "method": "test_invalid_错误前缀与空后缀与旧命名判错名"
}
```

##### SC-18 config 错误前缀（manifest-fields-test.mjs，manifest 未登记）与空后缀（package-test.mjs）判错名；旧点分命名见 SC-14

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-config-tests-naming-test.mjs",
  "method": "test_invalid_错误前缀与空后缀判错名"
}
```

##### SC-19 export 三类错名（错误前缀 unknown-helper-test.mjs、空后缀 entry-test.mjs、旧命名 entry-core-tests.mjs）各一条命名诊断

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests-naming-test.mjs",
  "method": "test_invalid_错误前缀与空后缀与旧命名判错名"
}
```

##### SC-20 bin 缺后缀段旧命名（cli-tests.mjs）判错名：命名诊断附相对路径，cli 仍按缺用例报告

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests-core-test.mjs",
  "method": "test_invalid_命名缺后缀段不计入覆盖"
}
```

##### SC-21 export 缺后缀段旧命名（entry-tests.mjs）判错名：命名诊断附相对路径，create 仍按缺失报告

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests-core-test.mjs",
  "method": "test_invalid_缺后缀命名不算"
}
```

### SPEC-04 bin 前缀取命令名

bin 前缀取命令名：清单写 `"atb": "./bin/cli.mjs"` 时，`atb-help-test.mjs` 是合规命名，`cli-help-test.mjs` 判错误前缀；入口文件路径变化不影响前缀。按声明的命令名启动入口（如 `spawnSync('atb', …)`）计入覆盖，行为证据口径（直接驱动入口、经实际调用的辅助函数驱动、按命令名启动；只读清单、提到命令名、调用其他命令、清理阶段调用不算）保持不变。

##### SC-22 命令名前缀被接受且按声明命令名启动计入覆盖，入口名前缀（cli-help-test.mjs）判错误前缀

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests-naming-test.mjs",
  "method": "test_invalid_按命令名接受并拒绝入口名前缀"
}
```

##### SC-23 string bin 形态命令名按包名短名认定，覆盖文件按命令名命名（fixture-pkg-<后缀>-test.mjs）——放行

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests-core-test.mjs",
  "method": "test_valid_string_bin_形态按包名认定命令"
}
```

##### SC-24 多个命令共用同一入口，按命令名命名的同一批用例（atb-<后缀>-test.mjs）同时覆盖全部命令

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests-core-test.mjs",
  "method": "test_valid_多个命令共用同一入口由同一批用例覆盖"
}
```

### SPEC-05 命名与行为证据分立

命名检查与行为证据检查分别执行：错名文件不计入覆盖，其对应的命令 / 入口 / 配置仍按缺用例或缺证据报告；合规命名的文件缺实际调用、缺真实读取或缺关键字段断言时，仍报告对应的覆盖问题；其他分区的文件不计入覆盖（既有口径保持）。

##### SC-25 bin 旧命名文件即使实际驱动入口也不计入覆盖：命名诊断 + 缺用例双报告

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests-core-test.mjs",
  "method": "test_invalid_文件名不匹配入口不计入覆盖"
}
```

##### SC-26 bin 合规命名用例只读清单、提到命令名——仍报 binTestNoDrive

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests-core-test.mjs",
  "method": "test_invalid_只读清单或提到命令名不算覆盖"
}
```

##### SC-27 bin 合规命名用例调用其他命令入口——对被命名命令不算覆盖，另一命令缺用例并报

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests-core-test.mjs",
  "method": "test_invalid_调用其他命令不算覆盖"
}
```

##### SC-28 bin 部分命令有用例——诊断点名缺少用例的命令名与入口文件（合规命令不误报）

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests-core-test.mjs",
  "method": "test_invalid_缺少用例的命令被点名"
}
```

##### SC-29 bin 合规命名用例静态分析失败（解析失败）——明确报错且不计入覆盖

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests-core-test.mjs",
  "method": "test_invalid_候选静态分析失败明确报错"
}
```

##### SC-30 config 分区外的统一命名文件不算守护（内容齐全放在 bin 分区仍报缺守护）

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-config-tests-core-test.mjs",
  "method": "test_invalid_config_目录之外的同名守护文件不算"
}
```

##### SC-31 config 根配置统一命名守护在位、清单守护缺失——按约定名报告缺守护

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-config-tests-core-test.mjs",
  "method": "test_invalid_缺守护测试文件报告"
}
```

##### SC-32 config 统一命名守护文件无真实读取——报 configTestNoRead

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-config-tests-core-test.mjs",
  "method": "test_invalid_无真实读取报告"
}
```

##### SC-33 config 有真实读取无断言——报 configTestNoFieldAssertion

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-config-tests-core-test.mjs",
  "method": "test_invalid_有读取无断言报告"
}
```

##### SC-34 config 断言不含关键字段——报 configTestNoFieldAssertion 并列关键字段清单

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-config-tests-core-test.mjs",
  "method": "test_invalid_断言不含关键字段报告"
}
```

##### SC-35 export 旧命名文件即使实际调用方法也不计入覆盖：命名诊断 + 缺失方法双报告

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests-core-test.mjs",
  "method": "test_invalid_文件名未按入口命名不算"
}
```

##### SC-36 export 同一入口只测一个方法——另一方法按子路径 + 方法名单独指出

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests-core-test.mjs",
  "method": "test_invalid_部分方法有用例报告其余方法"
}
```

##### SC-37 export 通配入口具体文件新增公开方法——按具体子路径指出缺失

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests-core-test.mjs",
  "method": "test_invalid_通配入口新增方法缺用例报告"
}
```

##### SC-38 export 公开类静态方法缺用例——单独指出

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests-core-test.mjs",
  "method": "test_invalid_公开类方法部分覆盖报告"
}
```

##### SC-39 export 默认导出对象含未知展开——给可定位提示，已识别成员仍照常要求

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests-core-test.mjs",
  "method": "test_invalid_未知展开成员提示"
}
```

### SPEC-06 前缀须对应已识别目标

前缀须对应已识别目标：每个测试文件的前缀须对应该分区当前识别的至少一个目标（bin 命令名 / config 守护配置名 / export 入口名）；分区当前没有目标时（如清单未声明 bin），分区内任何测试文件都判错名。

##### SC-40 清单未声明 bin——bin 分区遗留测试文件（stale-tests.mjs）仍判错名并报告相对路径（config/export 同口径由同一实现路径承担，以本例代证）

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests-naming-test.mjs",
  "method": "test_invalid_清单无_bin_时分区内测试文件判错名"
}
```
