# 用例 — BUG-20261224-001 no-missing-config-tests 递归命名校验漏掉 skillsDir

## 用例统计

- 总数：登记红灯用例 4（SC-01～SC-04，均有效断言红灯）；护栏用例 3 不登记（见文末护栏说明）；修订受影响既有用例 2 处（SC-03、SC-04 所在用例，见下表）。
- 预期行为与用例对应：EXPECT-01 → SC-01；EXPECT-02 → SC-01；EXPECT-03 → SC-02；EXPECT-04 → SC-03、SC-04。
- 涉及测试文件与方法：
  - `scripts/tests/export/no-missing-config-tests-skills-test.mjs`：test_valid_启用_skillsDir_后技能守护文件不再判错名（SC-01）、test_valid_技能条目不强制守护测试（SC-02）；
  - `scripts/tests/export/config-hooks-test.mjs`：test_skillsDir_经工厂传给入口检查与配置守护（SC-03）；
  - `scripts/tests/export/config-core-test.mjs`：test_valid_最佳模板默认包含清单检查（SC-04，断言位于该方法内清单参数处）。
- 验证环境：规则测试经真实 ESLint Linter 驱动（锚点为夹具项目包根 eslint.config.mjs），夹具复用 `scripts/tests/lint-fixture.mjs` 内存卷并在 finally 复位；工厂断言经公开入口 `createConfig` 驱动。
- 本轮执行命令与红绿结果（分析基线，2026-12-24，工作区 /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/BUG-20261224-001）：
  - `node --test scripts/tests/export/no-missing-config-tests-skills-test.mjs` → 5 例 4 红 1 绿（SC-01、SC-02 红：schema 拒收 skillsDir 选项抛错；护栏「未启用仍判错名」绿）；
  - `node --test scripts/tests/export/config-hooks-test.mjs` → 33 例 32 绿 1 红（红即 SC-03）；
  - `node --test scripts/tests/export/config-core-test.mjs` → 61 例 60 绿 1 红（红即 SC-04）；
  - `npx eslint scripts/tests/export/no-missing-config-tests-skills-test.mjs scripts/tests/export/config-hooks-test.mjs scripts/tests/export/config-core-test.mjs --max-warnings 0` → 0 错误 0 警告。
  - 开发只需跑 lint 与本单关联用例（v2），收口前按仓库规则交付 `npm test`。
- 场景登记：
  - SCEN-01 手动注册规则的消费项目启用 skillsDir，config 分区放按技能目录名命名的守护文件（对应：EXPECT-01 SC-01）；
  - SCEN-02 经工厂 createConfig 启用 skillsDir 的消费项目（对应：EXPECT-04 SC-03、SC-04）；
  - SCEN-03 未启用 skillsDir 的存量项目，登记清单与诊断保持现状（对应：EXPECT-02 SC-01；缺省口径另由护栏用例守护）；
  - SCEN-04 技能守护文件缺失时不新增守护要求（对应：EXPECT-03 SC-02）。

### 用例影响（修订既有用例清单）

| 用例编号与名称 | 实际文件/方法 | 对应预期行为变化 | 受影响输入、预期或副作用 | 修订动作及原因 | 本轮执行命令 |
| --- | --- | --- | --- | --- | --- |
| SC-03（原「skillsDir 只经工厂传给入口检查」） | scripts/tests/export/config-hooks-test.mjs › test_skillsDir_经工厂传给入口检查与配置守护 | EXPECT-04 新增工厂透传契约 | 原断言 `Object.hasOwn(guard, 'skillsDir') === false` 与新契约相反；入口检查侧断言不变 | 方法改名并把守护规则断言翻转为 `guard.skillsDir === 'skills'`；原因：本单要求工厂把 skillsDir 与 hooksDir 同形透传给 no-missing-config-tests | `node --test scripts/tests/export/config-hooks-test.mjs`（当前红，开发接线后绿） |
| SC-04（「最佳模板默认包含清单检查」内守护参数断言） | scripts/tests/export/config-core-test.mjs › test_valid_最佳模板默认包含清单检查 | EXPECT-04 缺省形态 | deepEqual 期望对象缺新键 `skillsDir: ''` | 期望对象补 `skillsDir: ''`；原因：工厂缺省接线将始终携带该键（与入口检查块同形态） | `node --test scripts/tests/export/config-core-test.mjs`（当前红，开发接线后绿） |

不受影响的用例及核查依据：

- `no-missing-config-tests-core-test.mjs`、`no-missing-config-tests-naming-test.mjs`、`no-missing-config-tests-create-test.mjs`、`plugin-ts-test.mjs`：直连规则且只传既有选项（无 skillsDir），缺省登记清单不变，行为逐例一致（本轮基线全绿核对）。
- `no-undeclared-entry-in-test` 系列用例（含 config 分区技能守护三例）：本单不改该规则、其接线与 lib 分析逻辑。
- 本仓 config 分区守护测试（`scripts/tests/config/eslint.config-rules-test.mjs`、`package-fields-test.mjs`）：本仓 eslint.config.mjs 未启用 skillsDir，不受影响。

## 具体用例

### EXPECT-01 启用 skillsDir 后按技能目录名命名的守护测试不再判错名

#### 正常流程

##### SC-01 启用 skillsDir 后技能守护文件不再判错名

对应 EXPECT-01、EXPECT-02。前置：夹具项目含包清单与根配置的齐备守护（真实读取 + 关键字段断言）、两个技能目录（skills/atb-req、skills/atb-dev）及按技能目录名命名的守护文件（atb-req-skill-test.mjs、atb-dev-skill-test.mjs）。操作：经真实 Linter 以选项 `{ skillsDir: 'skills' }` 对包根 eslint.config.mjs 执行规则。预期：技能守护文件不计错名，整体零诊断（输入与逐项预期见用例注释与断言）。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-config-tests-skills-test.mjs",
  "method": "test_valid_启用_skillsDir_后技能守护文件不再判错名"
}
```

### EXPECT-02 规则接受 skillsDir 可选入参且缺省行为不变

#### 正常流程

##### SC-01 同上（skillsDir 传参生效即证明 schema 接受该入参）

对应 EXPECT-02。SC-01 通过即同时证明：规则 schema 接受 skillsDir 字符串入参、规则 ID 与既有选项不变（同一次调用照常完成守护与命名校验）。缺省（不传 skillsDir）口径由护栏用例守护，非法值 fail-loud 亦为护栏（见文末护栏说明），不另设登记用例。

（豁免专用用例：EXPECT-02 的可观察行为与 EXPECT-01 同属 SC-01 的一次真实调用，不再重复登记第二条用例。）

### EXPECT-03 技能条目不产生守护要求

#### 正常流程

##### SC-02 技能条目不强制守护测试

对应 EXPECT-03。前置：夹具项目含齐备的双配置守护与两个技能目录，config 分区没有任何技能守护文件。操作：以选项 `{ skillsDir: 'skills' }` 执行规则。预期：零诊断——不为技能报 missingConfigTestFile，包清单与根配置的守护要求照常满足；启用 skillsDir 不放宽其余命名校验由护栏用例另行证明。

```code-ref-js
{
  "path": "scripts/tests/export/no-missing-config-tests-skills-test.mjs",
  "method": "test_valid_技能条目不强制守护测试"
}
```

### EXPECT-04 工厂把 skillsDir 透传给配置守护

#### 正常流程

##### SC-03 经工厂启用时两规则同收 skillsDir

对应 EXPECT-04。前置：公开工厂 createConfig。操作：`createConfig({ skillsDir: 'skills' })` 后读取两个规则块的选项。预期：no-undeclared-entry-in-test 照旧收到 skillsDir:'skills'，no-missing-config-tests 也收到同一值。

```code-ref-js
{
  "path": "scripts/tests/export/config-hooks-test.mjs",
  "method": "test_skillsDir_经工厂传给入口检查与配置守护"
}
```

##### SC-04 工厂缺省接线携带空 skillsDir

对应 EXPECT-04（缺省形态）。前置：公开工厂 createConfig 缺省无参调用。操作：读取 no-missing-config-tests 块选项并整体 deepEqual。预期：选项为 `{ testDir: 'scripts/tests', packageJsonPath: 'package.json', hooksDir: '', skillsDir: '' }`——缺省始终携带空 skillsDir，与入口检查块形态一致。

```code-ref-js
{
  "path": "scripts/tests/export/config-core-test.mjs",
  "method": "test_valid_最佳模板默认包含清单检查"
}
```

## 护栏说明（不登记）

以下用例已写入 `scripts/tests/export/no-missing-config-tests-skills-test.mjs`，属既有行为守护或继承校验，不作为本单红灯用例登记：

- test_invalid_未启用_skillsDir_时技能守护文件仍判错名——未启用 skillsDir 的存量项目口径不变（当前绿，修复后须保持绿）；
- test_invalid_启用_skillsDir_后未知前缀仍判错名——启用 skillsDir 不放宽其余命名校验（当前红，开发修复后须绿）；
- test_invalid_非法_skillsDir_抛错——非法 skillsDir 沿配置登记既有 fail-loud 校验抛错，与 hooksDir 同口径（当前红，开发修复后须绿）。
