# 测试用例 — REQ-20261212-001 检查 npm 包的每个公开方法是否有测试用例

> 本单用例验证新规则 `atb/no-missing-exports-tests` 的行为：从清单 exports 枚举公开入口与对外方法，按 export 分区命名约定核对「实际调用」证据，缺失时按子路径和方法名报告，无法静态解析的入口或成员给出可定位提示。夹具全部落在 lite-fs 内存卷，经真实 `Linter.verify` 执行，每例独立路径并复位；不执行受检模块。

## 用例统计

**总用例 21 例，全部是本单新增用例**：规则行为用例 20 例（`scripts/tests/export/no-missing-exports-tests.test.mjs`）+ 接入样板用例 1 例（`scripts/tests/export/config-factory-tests.mjs`）。没有占位用例。

| 规格维度 | 用例 | 数量 | 测试文件 |
| --- | --- | --- | --- |
| 规格 1 入口枚举与可调用成员识别（含通配/条件/重导出/CJS/类） | SC-1 | 4 | `scripts/tests/export/no-missing-exports-tests.test.mjs` |
| 规格 2 实际调用证据口径（直接/经辅助函数；排除形态） | SC-2 | 3 | 同上 |
| 规格 3 诊断指明子路径与方法、无法静态解析提示 | SC-3 | 4 | 同上 |
| 规格 4 验收场景（部分覆盖/通配新增/仅导入/全通过） | SC-4 | 4 | 同上 |
| 规格 5 命名与分区约定、接入与测试发现（含 fail-loud、锚点） | SC-5 | 6 | 同上 + `scripts/tests/export/config-factory-tests.mjs` |

SC-1 至 SC-5 与 README「规格」编号 1–5 一一对应；同一用例服务多个规格维度时在 SC 块内注明关联规格，统计只计主维度一次（4+3+4+4+6=21）。README「验收标准」为人工验收口径（无编号规格，不做用例映射），其中「ESLint 和 npm 测试发现能识别新文件名」由 SC-5 的样板用例与全量运行留痕承接。

**红绿结果**：

1. 首轮（实现前，2026-12-13，条目工作区）：20 例规则用例全部红灯，失败原因为 `ERR_MODULE_NOT_FOUND: Cannot find module .../scripts/rules/no-missing-exports-tests.mjs`——新规则尚不存在，属预期业务红灯，非环境故障。
2. 实现后同日重跑：`node --test scripts/tests/export/no-missing-exports-tests.test.mjs` 20/20 绿；`node --test scripts/tests/export/config-factory-tests.mjs` 1/1 绿。
3. 接入验证：`npm run lint` 0 错误 0 警告（新文件按测试规则受检）；`npm test`（pretest lint + 全量，含新 glob `scripts/tests/**/*-tests.mjs`）1277/1277 通过，`config-factory-tests.mjs` 的用例在合并运行中实际执行（TAP：`ok 15 - createConfig 缺省调用返回含插件注册的配置数组`）。
4. 关联既有用例：`node --test scripts/tests/export/no-missing-exports-tests.test.mjs scripts/tests/export/config-factory-tests.mjs scripts/tests/config/package.test.mjs scripts/tests/config/eslint.config.test.mjs scripts/tests/export/config.test.mjs` 76/76 通过——清单守护与工厂接线测试不受 package.json test 脚本扩展与 plugin.mjs 新注册影响。

### 测试入口分区与 helper 链（项目启用 `atb/no-undeclared-entry-in-test`）

- 规则用例文件放在 `scripts/tests/export/`（export 分区），每例经 `f_lint` 驱动真实 Linter 并使用本单公开入口 `atb-eslint-plugin/rules/no-missing-exports-tests.mjs`（自引用导入），满足入口证据。
- 实际调用的 helper：`i_createFixture`（`scripts/tests/lint-fixture.mjs`，lite-fs 内存夹具装配），用例 finally 统一 `fs.t_unmock()` 复位；不涉及页面，没有 UI 首跳页面。
- litenvi 装配：文件读取走 `lite-fs`，用例结束统一复位；复用项目已有 `litenvi-node` 依赖，本单没有新增依赖，未发现 litenvi 能力缺口。

### 既有用例核查

本单未修改任何既有用例。核查范围：`scripts/tests/config/`（清单守护断言 name/exports 与工厂 plugins/rules 关键字段，不校验 test 脚本文本）、`scripts/tests/rule-groups.mjs`（固定清单装配数据，非穷举注册面）、`scripts/tests/export/config.test.mjs`（断言工厂既有规则块，工厂未接线新规则，输出不变）。`scripts/tests/export/` 新增 `config-factory-tests.mjs` 不会触发任何「文件清单」类断言（核查无测试枚举该真实目录）。

## 具体用例

### 规格 1 入口枚举与可调用成员识别

完整规格文字（与 README 规格逐字一致）：从 package.json 的 exports 枚举各个公开入口，支持显式子路径与通配符。识别每个入口对外提供的可调用成员，包括命名函数、默认导出的函数，以及默认导出对象和公开类中静态可识别的公开方法。检查应能追踪重导出，不执行受检模块。

##### SC-1 显式与通配入口、重导出、条件导出、CJS 与公开类成员均被识别并逐入口核对

对应规格：规格 1，关联规格 4。验证：显式入口（命名函数 + 默认导出对象方法）、通配模式逐文件展开为具体子路径、`export { x } from` 重导出追踪到真实实现、条件导出（node/default）解析、CJS `exports.<name>` 顶层赋值、公开类的实例与静态方法识别。

- 输入：内存夹具包（manifest + 入口文件 + 约定命名覆盖文件）。
- 操作：真实 Linter 对锚点 eslint.config.mjs 执行规则。
- 预期：全覆盖时无诊断；类方法只覆盖部分时按方法名报告缺失（识别正确性的反向证据）。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_valid_显式入口全部公开方法有用例放行"
}
```

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_valid_通配入口逐文件覆盖放行"
}
```

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_valid_重导出与条件导出与_CJS_入口放行"
}
```

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_invalid_公开类方法部分覆盖报告"
}
```

### 规格 2 实际调用证据口径

完整规格文字（与 README 规格逐字一致）：按公开入口和方法核对测试用例。用例实际调用该方法，或经用例实际调用的辅助函数间接调用，才算有测试证据。只导入、只读取成员、只在注释中提到方法、只断言 package.json 中有该路径，均不算。

##### SC-2 仅实际调用算证据：直接调用与经实际调用的辅助函数（含跨文件）间接调用放行，导入/读成员/提及/清单断言报告缺失

对应规格：规格 2。验证正反两面：同文件 helper 与跨文件 helper（按调用实参绑定形参）的间接调用可作证；仅导入存在性读取、成员读取、注释提及与 package.json 路径断言不构成证据。

- 输入：覆盖文件分别采用「仅导入 + 存在性断言」「读成员 + 清单断言 + 注释提及」「helper 间接调用」三种写法。
- 预期：前两者逐方法报告 `missingExportsMethod`；helper 用例放行。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_invalid_仅导入未调用报告"
}
```

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_invalid_读成员与提及与清单断言不算"
}
```

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_valid_经实际调用的辅助函数间接调用放行"
}
```

### 规格 3 诊断指明子路径与方法、无法静态解析提示

完整规格文字（与 README 规格逐字一致）：缺少用例时，诊断应指出具体的 exports 子路径和方法名。一个入口有多个方法时，测试其中一个不能替代其他方法的测试。对静态无法解析的公开入口或方法，应给出可定位的提示，供维护者核对。

##### SC-3 缺失诊断逐方法携带子路径与方法名；入口目标缺失、未知展开、export * 均给出可定位提示

对应规格：规格 3，关联规格 4。验证：同入口部分方法覆盖时只报缺失方法（`'.'` 与 `'./extra.mjs'` 各自指出）；入口目标文件不存在报 `unresolvableEntry`；默认导出对象未知展开报 `unresolvableMembers`（已识别成员照常要求）；`export *` 再导出无法枚举成员报 `unresolvableMembers`。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_invalid_部分方法有用例报告其余方法"
}
```

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_invalid_入口目标缺失提示"
}
```

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_invalid_未知展开成员提示"
}
```

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_invalid_export_星号再导出提示"
}
```

### 规格 4 验收场景

完整规格文字（与 README 规格逐字一致）：验收至少覆盖同一入口仅部分方法有用例、通配入口新增公开方法后缺用例、仅导入未调用，以及所有公开方法均有用例时通过。

##### SC-4 四个验收场景全部落到真实 Linter 用例

对应规格：规格 4。验证：同一入口仅部分方法有用例→报告其余方法；通配入口具体文件新增公开方法→按具体子路径报 `extra`；仅导入未调用→报告；所有公开方法均有用例（显式入口与通配入口两形态）→放行。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_invalid_通配入口新增方法缺用例报告"
}
```

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_valid_显式入口全部公开方法有用例放行"
}
```

其余三个场景的用例已按主维度登记在规格 2 与规格 3 名下（SC-2 仅导入、SC-3 部分方法），此处不再重复登记。

### 规格 5 命名与分区约定、接入与测试发现

完整规格文字（与 README 规格逐字一致）：每个公开入口的测试用例须放在 `<testDir>/export/`（默认 `scripts/tests/export/`）下，文件名采用 `<入口文件名去掉扩展名>-<后缀>-tests.mjs`。例如，`./config.mjs` 的工厂用例可以放在 `config-factory-tests.mjs`。同一入口可以按不同后缀拆成多个文件。检查公开方法是否有对应测试时，只采纳目录和命名均符合该入口约定的用例。

##### SC-5 只采纳 export 分区内约定命名文件；拆分多文件联合覆盖；fail-loud 与锚点口径；ESLint 与 npm 测试发现识别新文件名

对应规格：规格 5，承接验收标准「ESLint 和 npm 测试发现能识别新文件名」。验证：放错分区（bin）、未按入口命名、缺后缀的文件均不计入覆盖；同入口按不同后缀拆分多文件联合覆盖放行；export 分区内深层子目录递归定位；testDir/packageJsonPath 绝对路径传入即抛；锚点外文件不受检；`config-factory-tests.mjs` 作为 `./config.mjs` 入口的约定命名样板，经真实 ESLint lint 与 npm test 实际发现并执行。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_invalid_用例放错分区不算"
}
```

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_invalid_文件名未按入口命名不算"
}
```

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_invalid_缺后缀命名不算"
}
```

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_valid_同一入口按后缀拆分联合覆盖放行"
}
```

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_valid_export_分区内深层定位放行"
}
```

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_invalid_绝对路径_testDir_抛错"
}
```

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_invalid_绝对路径_packageJsonPath_抛错"
}
```

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-exports-tests.test.mjs",
  "method": "test_valid_锚点外文件不受检"
}
```

```code-ref-js
{
  "path": "scripts/tests/export/config-factory-tests.mjs",
  "method": "testCreateConfigDefaultReturnsArray"
}
```

## 未覆盖范围

- 「三条规则统一采用此命名格式」中另两条规则（bin 守护、config 命名迁移）分属 REQ-20261212-002 与 REQ-20261212-003，不在本单范围。
- 工厂默认启用与否属接入决策：本单已注册规则并完成手动接入路径的验证，默认启用的仓内迁移（既有 `.test.mjs` 文件与 RuleTester 证据形态）按 design.md 的接线决策由兄弟条目承接后统一评估，属人工决策事项。
- 静态检查不执行受检模块，也不证明运行时断言的业务有效性；证据口径见 README「静态边界」与本条目 design.md。
