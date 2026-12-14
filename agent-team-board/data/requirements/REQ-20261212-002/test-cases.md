# 测试用例 — REQ-20261212-002 检查 npm 包的每个 bin 命令是否有测试用例

> TDD 流程：先在这里列出用例并跑红，再实现代码跑绿。

## 用例统计

**总用例 18 例，全部为本单开发新增的规则行为用例**，集中在 `scripts/tests/export/no-missing-bin-tests.test.mjs`：夹具项目（清单 bin、入口文件、bin 分区候选测试）全部装配进 lite-fs 内存卷，经真实 `Linter.verify` 执行规则，每例独立项目路径并复位内存卷；不执行任何受检命令。

| 对应规格 | 用例 | 数量 |
| --- | --- | --- |
| 规格 1（新增规则，从真实清单 bin 枚举命令） | SC-05、SC-06 | 2 |
| 规格 2（bin 分区按约定命名查找、实际调用才算） | SC-01、SC-02、SC-03、SC-04、SC-08、SC-10、SC-11、SC-12、SC-13 | 9 |
| 规格 3（诊断指出命令名与入口文件，静态不执行） | SC-09、SC-14、SC-15 | 3 |
| 规格 4 与尾注（统一命名格式；ESLint 识别新文件名） | SC-07、SC-16、SC-17、SC-18 | 4 |

共用入口的覆盖口径（README 规格 4 留给分析阶段明确的事项）在 [design.md](./design.md) 明确：覆盖按入口文件认定，命名匹配且实际驱动该入口的用例同时覆盖共用入口的全部命令（SC-03 验证）。

## 执行记录

- **2026-12-13 第 1 轮（规则未实现）**：`node --test scripts/tests/export/no-missing-bin-tests.test.mjs` 整文件加载失败（`ERR_MODULE_NOT_FOUND: scripts/rules/no-missing-bin-tests.mjs`），18 例不可运行。这是规则尚未实现的环境红灯，不作为业务红灯证据。
- **2026-12-13 第 2 轮（规则实现、识别正则未落地）**：15 绿 3 红。红灯为 SC-16、SC-18（`-tests.mjs` 新命名尚未被入口规则与互导规则识别——真实业务红灯）和 SC-04（夹具笔误：统一命名键于入口文件名，字符串 bin 形态的命令名是包名短名但命名仍按入口文件，修正夹具命名，不改断言标准）。
- **2026-12-13 第 3 轮（全量本单用例）**：18 例全部通过（0 失败、0 跳过）。

```bash
node --test scripts/tests/export/no-missing-bin-tests.test.mjs
```

- **静态扫描**：`npm run lint`（= `eslint . --max-warnings 0`）通过，0 错误 0 警告。过程中 lint 抓出真问题并修正实现：`-tests.mjs` 禁导令最初按文件后缀全局生效，误伤生产侧规则模块（`no-missing-config-tests.mjs`、`no-missing-bin-tests.mjs` 以 `-tests.mjs` 结尾），已改为只对 testDir 内目标生效——未改动任何 lint 配置、规则开关或忽略项。
- **受改动影响的既有用例回归**（入口规则识别正则、互导规则目标判定与工厂接线均为本单改动面）：`no-undeclared-entry-in-test.test.mjs`、`config.test.mjs`、`config-partition.test.mjs`、`per-case-test-policies.test.mjs`（156 例）与 `module-access.test.mjs`、`test-boundaries.test.mjs`、`required-test-entry.test.mjs`（158 例）全部通过。

## 具体用例

以下用例均在 `scripts/tests/export/no-missing-bin-tests.test.mjs`，回调具名，夹具经 `i_createFixture` 落入 lite-fs 内存卷并在 `finally` 中 `t_unmock` 复位。

### 规格 1 — 新增规则，从真实 package.json 的 bin 字段枚举命令

##### SC-05 清单未声明 bin 时不设覆盖要求

对象 bin 缺失（清单只有 name）时命令枚举为空，规则不报。锚点是包根 `eslint.config.mjs`（与 no-missing-config-tests 同锚），断言零诊断。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests.test.mjs",
  "method": "test_valid_未声明_bin_的清单不报"
}
```

##### SC-06 入口文件缺失的命令不设要求

bin 指向 `scripts/gone.mjs` 但仓库无该文件：存在才要求（与配置守护同口径），断言零诊断；入口缺失属清单错误，不由本规则报。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests.test.mjs",
  "method": "test_valid_入口文件缺失的命令不设要求"
}
```

### 规格 2 — bin 分区按约定命名查找用例，实际调用入口才算覆盖

##### SC-01 每个 bin 命令都有实际调用用例时通过

两个命令（cli、deploy）各有命名匹配（`cli-run-tests.mjs` / `deploy-run-tests.mjs`）且 `spawnSync('node', [...])` 实际驱动各自入口的用例，断言零诊断。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests.test.mjs",
  "method": "test_valid_每个_bin_命令都有实际调用用例放行"
}
```

##### SC-02 经实际调用的 helper 驱动入口与直接调用等价

用例调用 `./helpers/run-entry.mjs` 的 `runEntry('scripts/cli.mjs', ['--help'])`，helper 内 spawnSync 驱动入口——静态调用图沿实际调用链取证，断言零诊断。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests.test.mjs",
  "method": "test_valid_经实际调用的_helper_驱动入口放行"
}
```

##### SC-03 多个命令共用同一入口文件由同一批用例覆盖

`atb` 与 `atb-dev` 共用 `scripts/atb.mjs`，一份 `atb-run-tests.mjs` 实际驱动该入口即同时覆盖两个命令（覆盖按入口文件认定的共用入口口径），断言零诊断。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests.test.mjs",
  "method": "test_valid_多个命令共用同一入口由同一批用例覆盖"
}
```

##### SC-04 字符串 bin 形态按入口文件命名认定覆盖

`"bin": "scripts/cli.mjs"` 字符串形态：命令名按包名短名（fixture-pkg）认定，覆盖仍按入口文件命名（`cli-run-tests.mjs` 实际驱动入口）认定，断言零诊断。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests.test.mjs",
  "method": "test_valid_string_bin_形态按包名认定命令"
}
```

##### SC-08 testDir 定制时候选目录随定制定位

`tests/bin/cli-help-tests.mjs` 实际驱动入口：传 `{ testDir: 'tests' }` 断言零诊断；缺省 `scripts/tests` 下找不到候选时断言报 `missingBinTestFile`——双向证明选项真实生效。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests.test.mjs",
  "method": "test_valid_testDir_定制候选目录"
}
```

##### SC-10 只读清单或提到命令名不算覆盖

命名匹配的 `cli-check-tests.mjs` 只读取 package.json 并在断言里提到 cli，没有进程驱动：断言报 `binTestNoDrive`，消息含命令名与入口文件。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests.test.mjs",
  "method": "test_invalid_只读清单或提到命令名不算覆盖"
}
```

##### SC-11 调用其他命令的入口不算被命名命令的覆盖

`cli-run-tests.mjs`（命名匹配 cli）实际驱动 deploy 的入口：cli 断言报 `binTestNoDrive`，deploy 无命名文件断言报 `missingBinTestFile`，共两条、messageId 齐全。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests.test.mjs",
  "method": "test_invalid_调用其他命令不算覆盖"
}
```

##### SC-12 文件名不匹配入口的用例不计入覆盖

`entry-checks-tests.mjs` 实际驱动 cli 入口但命名不以 `cli-` 开头：断言报 `missingBinTestFile`，消息给出约定命名格式 `cli-<后缀>-tests.mjs`。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests.test.mjs",
  "method": "test_invalid_文件名不匹配入口不计入覆盖"
}
```

##### SC-13 命名缺后缀段不计入覆盖

`cli-tests.mjs`（缺 `<后缀>` 段）实际驱动入口：不符合统一命名格式，断言报 `missingBinTestFile`。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests.test.mjs",
  "method": "test_invalid_命名缺后缀段不计入覆盖"
}
```

### 规格 3 — 诊断指出命令名及其入口文件，检查只静态分析

##### SC-09 多个命令仅部分有用例时点名缺少用例的命令

cli 有覆盖、deploy 没有：断言恰好一条 `missingBinTestFile`，消息含命令名 `deploy` 与入口 `scripts/deploy.mjs`。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests.test.mjs",
  "method": "test_invalid_缺少用例的命令被点名"
}
```

##### SC-14 候选用例静态分析失败时明确报错且不计入覆盖

命名匹配的候选文件语法错误（无法解析）：断言恰好一条 `binTestAnalysisFailed`，消息指出该用例文件；全部候选分析失败时不叠加缺覆盖报告。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests.test.mjs",
  "method": "test_invalid_候选静态分析失败明确报错"
}
```

##### SC-15 绝对路径 testDir 传入即抛（fail-loud）

`{ testDir: '/absolute/tests' }` 断言规则抛出「相对仓库根的相对路径」错误——配置错误直接暴露，不静默失效。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests.test.mjs",
  "method": "test_invalid_绝对路径_testDir_抛错"
}
```

### 规格 4 与尾注 — 统一命名格式；ESLint 与 npm 测试发现识别新文件名

##### SC-07 锚点外文件不受检

对夹具 `src/flow.mjs` 执行规则：非包根 `eslint.config.mjs` 不受检，断言零诊断。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests.test.mjs",
  "method": "test_valid_锚点外文件不受检"
}
```

##### SC-16 新命名 bin 测试被入口规则逐例检出

`scripts/tests/bin/cli-help-tests.mjs`（`-tests.mjs` 命名、无入口驱动）经 `atb/no-undeclared-entry-in-test` 检查：断言报 `missingBinEntry`——ESLint 把新命名文件识别为 bin 分区测试并逐例核对入口。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests.test.mjs",
  "method": "test_invalid_新命名_bin_测试无入口被逐例检出"
}
```

##### SC-17 非约定命名文件不受逐例检查（识别对照）

同内容放到 `cli-help.spec.mjs`（既非 `.test.[cm]?js` 也非 `-tests.mjs`）：断言零诊断——逐例检查依赖命名约定，对照出 SC-16 的识别来自新命名扩展。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests.test.mjs",
  "method": "test_valid_非约定命名文件不受逐例检查"
}
```

##### SC-18 测试之间互导新命名测试文件被禁

`scripts/tests/bin/one-tests.mjs` 导入同分区 `other-tests.mjs`：经 `atb/no-test-case-imports-in-test` 检查断言报 `testFileDependency`——`-tests.mjs` 在 testDir 内与 `.test.*` 同属测试文件（禁导只对 testDir 内目标生效，生产侧同名后缀文件如规则模块不受限）。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-bin-tests.test.mjs",
  "method": "test_invalid_测试互导新命名测试文件被禁"
}
```

## 未覆盖范围

- 交付类（`npm pack` / `npm install`）与宿主工具调用不算覆盖的判定复用入口规则既有证据模型，未在本单新增专项用例（入口规则用例已覆盖这两类驱动的识别形态；本单只在覆盖认定处排除它们）。
- npm 测试发现对新命名的收录属接入方自身配置（本仓无 bin 命令、无 `-tests.mjs` 文件，glob 无需改动），无法在本仓用自动化证明。
