# 测试用例 — REQ-20261215-001 默认配置拦截宽松依赖版本范围并补齐回归测试

## 用例统计

- 总数：本单新增用例 4 条，其中登记红灯用例 3 条（SC-01、SC-02、SC-03），护栏用例 1 条（绿，不登记）；既有用例 51 条全部保留、零修改。
- 规格维度与映射：SPEC-01 → SC-01（caret 报错）+ 正常流程豁免（既有用例承接放行面）；SPEC-02 → SC-02（tilde 报错、ruleId 与 pin 文案、dev 组管辖）；SPEC-03 → SC-03（接线形态结构断言）。
- 涉及文件与方法：`scripts/tests/export/config.test.mjs` 的 `test_invalid_清单_caret_范围命中范围政策`（SC-01）、`test_invalid_清单_tilde_范围命中范围政策`（SC-02）、`test_invalid_清单范围政策接线形态`（SC-03）登记；`test_valid_清单本地来源范围政策放行` 为护栏。
- 当前红绿（接线前基线）：`node --test scripts/tests/export/config.test.mjs` → 55 例，52 绿 / 3 红；红灯均为待接线行为的有效断言失败——SC-01/SC-02 失败原因「0 !== 1，范围政策未接线（或空选项静默）时为零条」，SC-03 失败原因「范围政策规则应在工厂产出的清单块接线」，非加载错误、非环境阻塞。
- 执行命令：关联用例 `node --test scripts/tests/export/config.test.mjs`；静态检查 `npm run lint`（当前 0 错 0 警）。
- 环境装配：夹具经 `scripts/tests/lint-fixture.mjs` 内存卷（lite-fs t_mock，beforeEach/afterEach 复位）；lintText 走真实 `ESLint` 类 + 公开工厂产出（`overrideConfig` 注入），清单数据为真实 npm 清单形状（name/version/type/exports/dependencies/devDependencies），被测依赖是夹具源码真实导入或 dev 组声明，除被测版本写法外全部精确版本，保证诊断计数精确到 1。

### 用例影响清单（按被接线入口反查）

改动入口：`createConfig()` 清单块（`files: [packageJsonPath]` 规则块）新增第三方规则接线。按调用痕迹反查全部相关测试文件，逐项核查：

| 用例编号与名称 | 实际文件/方法 | 对应规格变化 | 受影响输入、预期或副作用 | 修订动作及原因 |
| --- | --- | --- | --- | --- |
| valid：清单面默认使用内置 parser | config.test.mjs `test_valid_清单面默认使用内置_parser` | SPEC-01 放行面 | 基线清单全精确版本，接线后预期仍零诊断；断言的三条 atb 清单规则接线不受新注册影响 | 保留不改——本规格的精确版本放行回归正由该例承接 |
| invalid：默认清单检查真实生效 | config.test.mjs `test_invalid_默认清单检查真实生效` | SPEC-01 latest 保留 | 三场景（无用依赖 `1.0.0` 精确、bin、`latest`）在 pin 语义下预期不变：范围规则不报精确版本与 dist-tag（0.91.2 实测） | 保留不改——latest 既有断言原样保留（SPEC-01 要求） |
| valid：最佳模板默认包含清单检查 | config.test.mjs `test_valid_最佳模板默认包含清单检查` | SPEC-03 接线形态 | 块间 files 交集检查：新规则仅在清单块，不产生新交集；`config[1].plugins` deepEqual 锁全局插件块，新插件注册在清单块不冲突 | 保留不改 |
| valid：配置工厂声明的所有规则均为 error | config.test.mjs `test_valid_配置工厂声明的所有规则均为_error` | SPEC-03 接线形态 | 新规则须以 error 级别接线，本例自动覆盖新接线（与 SC-03 互为补充，不删改） | 保留不改 |
| invalid：拒绝已删除的 plugins 入参 | config.test.mjs `test_invalid_拒绝已删除的_plugins_入参` | SPEC-03 接线形态 | `createConfig()[1].plugins` deepEqual `{ atb: atbRules }`——插件注册必须避开全局注册块（设计已按此约束） | 保留不改 |
| config 工厂系列其余用例（config-item-number / config-environments / config-typescript-tests / config-partition / hooks-entry / no-missing-config-tests） | scripts/tests/export/ 各文件 | SPEC-02 | 夹具清单全部精确版本、lintText 目标为 js/ts 源文件而非清单（grep 无 `^`/`~`/`latest` 声明，唯一 `^9.0.0` 样本位于 node_modules 伴生清单夹具，属全局忽略层） | 保留不改——核查依据：夹具版本写法全精确 + 不经清单块 |
| config/eslint.config.test.mjs、config/package.test.mjs | scripts/tests/config/ 两文件 | SPEC-02 | 结构断言为 `some()` 包含式或清单关键字段读取，不做清单 lint | 保留不改 |
| no-unused-runtime-dependencies-in-package.test.mjs、no-wrong-exports-in-package.test.mjs | scripts/tests/export/ 两文件 | SPEC-02 | 直连注册单条 atb 规则（自建 config），不经工厂清单块 | 保留不改——核查依据：文件头装配注释 |
| atb/no-loose-dependency-specs 规则实现 | scripts/rules/no-loose-dependency-specs.mjs | SPEC-01 | 规则职责保持 dist-tag 禁令，`^`/`~` 继续由第三方规则承接（接线后该分工注释首次成真） | 保留不改 |

## 具体用例

### SPEC-01 精确版本与既有政策维持（正常流程放行面 + 异常流程 caret 拦截面）

SPEC-01 精确版本与既有政策维持（正常流程放行面）：用默认的 `createConfig()` 产出、经真实 ESLint 检查 package.json 时，精确版本 `1.1.0`（含 `v` 前缀、预发布与构建元数据变体）不产生任何清单诊断；dist-tag 浮动标签（`latest` 等）继续由 `atb/no-loose-dependency-specs` 报错，既有断言原样保留；本地来源 `file:` / `link:` 继续不检（开发分支联调形态），git/URL 来源维持现状不表态。

#### 正常流程（放行面）

豁免专用用例：放行面均为既有行为——精确版本放行由既有用例 `test_valid_清单面默认使用内置_parser`（基线精确清单零诊断）承接，`latest` 保留由 `test_invalid_默认清单检查真实生效` 第三场景承接，两例保留不改、接线后必须保持绿；本地来源放行另交付护栏用例 `test_valid_清单本地来源范围政策放行`（绿，无红灯，按护栏不登记口径随用例文件交付，另经第三方规则 0.91.2 实测 `file:`/`link:`/git/URL 均放行）。

#### 异常流程（拦截面）

##### SC-01 dependencies 的 caret 范围由范围政策规则报错

- 对应规格：SPEC-01 异常流程（`^1.1.0` 必须报错）；关联 SPEC-02（真实 ESLint 回归与 ruleId 断言）。
- 前置数据：内存项目清单（真实 npm 形状），dependencies 的 `litenvi-node` 写成 `^1.1.0`（该包被夹具源码真实导入，不触发无用依赖诊断），其余依赖精确版本。
- 真实入口操作：公开工厂 `createConfig()` 无参产出 → 真实 `ESLint.lintText` 检查清单文本（filePath package.json）。
- 预期：恰好一条诊断，ruleId 为 `package-json/restrict-dependency-ranges`，文案指明只接受 pin；总诊断数锁定为 1，同时证明 `atb/no-loose-dependency-specs` 不重复报告（caret 非裸词标签）。
- 独立观测：`result.messages` 数组的长度与 ruleId（真实 ESLint 执行结果，非工厂结构断言）。
- 实际文件/方法：`scripts/tests/export/config.test.mjs` → `test_invalid_清单_caret_范围命中范围政策`。
- 当前状态：红（0 !== 1，待接线）。

```code-ref-js
{
  "path": "scripts/tests/export/config.test.mjs",
  "method": "test_invalid_清单_caret_范围命中范围政策"
}
```

### SPEC-02 宽松版本范围必须报错（tilde + dev 组管辖 + 诊断归属）

SPEC-02 宽松版本范围必须报错（异常流程拦截面）：用默认的 `createConfig()` 产出、经真实 ESLint 检查 package.json 时，registry 依赖写 `^1.1.0` 或 `~1.1.0` 必须各产生恰好一条由 `package-json/restrict-dependency-ranges` 报出的 error 诊断（文案指明只接受 pin），`atb/no-loose-dependency-specs` 不重复报告。dependencies 与 devDependencies 两组同受管辖；接线不带依赖组过滤，optional/peer 随规则默认覆盖，不逐组登记用例。

##### SC-02 devDependencies 的 tilde 范围由范围政策规则报错

- 对应规格：SPEC-02（`~1.1.0` 必须报错、ruleId 与 pin 文案、dev 组管辖）；关联 SPEC-01 异常流程（`~1.1.0` 属其规格文字列举的拦截面写法）。
- 前置数据：内存项目清单，devDependencies 的 `eslint` 写成 `~1.1.0`（dev 组不检使用，无其他诊断噪声），其余依赖精确版本。
- 真实入口操作：公开工厂 `createConfig()` 无参产出 → 真实 `ESLint.lintText` 检查清单文本。
- 预期：恰好一条诊断，ruleId 为 `package-json/restrict-dependency-ranges`，文案指明只接受 pin——证明接线作用到 devDependencies 组且诊断归属第三方规则。
- 独立观测：`result.messages` 数组的长度与 ruleId。
- 实际文件/方法：`scripts/tests/export/config.test.mjs` → `test_invalid_清单_tilde_范围命中范围政策`。
- 当前状态：红（0 !== 1，待接线）。
- 未覆盖说明：caret 已由 SC-01 登记（跨规格关联）；optional/peer 组随规则默认覆盖（接线不带 `forDependencyTypes` 过滤），不逐组登记用例。

```code-ref-js
{
  "path": "scripts/tests/export/config.test.mjs",
  "method": "test_invalid_清单_tilde_范围命中范围政策"
}
```

### SPEC-03 接线形态与回归测试

SPEC-03 接线形态与回归测试：工厂在清单块（`files: [packageJsonPath]` 的规则块）以 `['error', { rangeType: 'pin' }]` 启用第三方规则 `package-json/restrict-dependency-ranges`，插件注册局限于清单块——不注册进全局插件注册块，不继承第三方 recommended 的其余规则，清单块既有三条 atb 规则与 parser 接线不变；按仓库约定在 `scripts/tests/export/config.test.mjs` 补真实 ESLint 回归用例，新增 caret/tilde 报错断言、范围政策接线形态断言与本地来源放行护栏，保留 `latest` 的现有断言，既有用例全部保持原样。

##### SC-03 范围政策在工厂产出的接线形态

- 对应规格：SPEC-03 接线形态（规则在清单块接线、锚定清单目标、error 级别）。
- 前置数据：无（纯工厂产出断言，沿用文件既有双口径中的结构面）。
- 真实入口操作：公开工厂 `createConfig()` 无参产出 → 按规则 ID 定位规则块。
- 预期：`package-json/restrict-dependency-ranges` 存在于工厂产出且 files 恰为 `['package.json']`，严重级别为 error；选项载荷（`rangeType: 'pin'`）由 SC-01/SC-02 行为断言锁定（pin 文案 + 精确版本零诊断），此处不重复钉死实现形态。
- 独立观测：工厂产出配置数组中的块定位结果与规则设置值。
- 实际文件/方法：`scripts/tests/export/config.test.mjs` → `test_invalid_清单范围政策接线形态`。
- 当前状态：红（规则未接线，块定位为 undefined）。
- 配套说明：插件注册局限在清单块（不进全局注册块）由既有用例 `test_invalid_拒绝已删除的_plugins_入参` 的 `config[1].plugins` deepEqual 锁定；仓库自检（本单验收命令 `npm run lint` / `npm test` 在本仓真实清单上执行）属验收口径，非新增行为，不设用例。

```code-ref-js
{
  "path": "scripts/tests/export/config.test.mjs",
  "method": "test_invalid_清单范围政策接线形态"
}
```
