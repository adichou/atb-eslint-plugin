# 测试用例 — REQ-20261218-001 no-business-imports-in-lib：动态加载目标落在 lib 目录内时不报 unresolvedTarget

> TDD 流程：本单为规则行为修订，先在这里登记红灯用例并跑红，再由开发实现跑绿。

## 用例统计

- 登记红灯用例：4 例（SC-01～SC-04），全部对应 SPEC-01 的放行行为；在当前实现下这四种形态都误报 `unresolvedTarget`，用例断言为「无诊断」，因此现状跑红，实现后转绿。
- 护栏用例（不登记、不要求红灯）：SPEC-02～SPEC-05 都是「维持现状」或「回归保持」约束，现状已满足，对应护栏为绿灯用例——既有用例承担大部分（见下），本单另在 `scripts/tests/export/no-business-imports-in-lib.test.mjs` 的 `f_CASES` 数组末尾新增 3 条护栏条目：「库外基准的未知目标不因前缀放行」（SPEC-02）、「拼接前缀越出库边界维持报告」（SPEC-03）、「imports 别名运行时目标不放宽」（SPEC-04）。
- 涉及文件与方法（登记用例）：`scripts/tests/export/no-business-imports-in-lib.test.mjs`
  - SC-01 → `test_templatePrefixWithinLibAllowsDynamicRequire`
  - SC-02 → `test_createRequireAliasConcatPrefixWithinLibAllowed`
  - SC-03 → `test_dynamicImportTemplatePrefixWithinLibAllowed`
  - SC-04 → `test_createRequireBaseWithInLibPrefixAllowed`
- 执行命令（本单关联用例）：`node --test scripts/tests/export/no-business-imports-in-lib.test.mjs`；静态检查：`npm run lint`。
- 用例影响：

| 用例编号与名称 | 实际文件/方法 | 对应规格变化 | 受影响输入、预期 | 修订动作及原因 | 本轮执行命令 |
| --- | --- | --- | --- | --- | --- |
| SC-01 库内基准模板前缀的动态 require 放行 | 同文件 `test_templatePrefixWithinLibAllowsDynamicRequire` | SPEC-01 新增 | 输入：`` require(`./stacks/${lang}.mjs`) ``；预期由 `['unresolvedTarget']` 变为 `[]` | 新增（红灯） | `node --test scripts/tests/export/no-business-imports-in-lib.test.mjs` |
| SC-02 库内基准拼接前缀的别名加载器放行 | 同文件 `test_createRequireAliasConcatPrefixWithinLibAllowed` | SPEC-01 新增 | 输入：`load('./stacks/' + name)`；预期 `[]` | 新增（红灯） | 同上 |
| SC-03 库内基准模板前缀的动态 import 放行 | 同文件 `test_dynamicImportTemplatePrefixWithinLibAllowed` | SPEC-01 新增 | 输入：`` import(`./langs/${lang}.mjs`) ``；预期 `[]` | 新增（红灯） | 同上 |
| SC-04 库内静态前缀拼接基准的加载器放行 | 同文件 `test_createRequireBaseWithInLibPrefixAllowed` | SPEC-01 新增 | 输入：`createRequire(path.join(import.meta.dirname, section))` + `` load(`./registry-${name}.mjs`) ``；预期 `[]` | 新增（红灯） | 同上 |
| 既有 f_CASES 数组用例与 4 个独立用例 | 同文件既有用例 | SPEC-05 保持项，行为不变 | 无变化 | 保留不动，作回归护栏 | 同上 |
| 新增护栏 3 条（库外基准不因前缀放行 / 拼接前缀越出库边界 / imports 别名运行时目标） | 同文件 `f_CASES` 数组条目 | SPEC-02 / SPEC-03 / SPEC-04 维持报告 | 预期 `['unresolvedTarget']`，现状已满足 | 新增（护栏，绿灯，不登记） | 同上 |

无删除、无迁移的既有用例。

## 具体用例

### SPEC-01 正常流程：库内基准 + 库内拼接前缀的动态加载不报诊断

完整规格：动态加载目标无法完整静态求值，但（1）解析基准可确定为 `libDir` 之内（完全可静态求值的库内路径，或「库内静态前缀 + 运行时片段」拼接的路径），（2）目标表达式含非空、相对路径形态（`./` 或 `../` 开头）的静态拼接前缀，且该前缀相对解析基准所在目录解析后仍在 `libDir` 内——两条件同时满足时不报任何诊断。

#### 正常流程

##### SC-01 文件自身基准 + 模板前缀的动态 require 放行

- 对应规格：SPEC-01 条件（1）「当前文件自身基准」+ 条件（2）「模板字符串静态前缀」。
- 输入：`src/lib/entry.mjs`（`libDir` 为 `src/lib`）内 `function loadStack(lang) { return require(\`./stacks/${lang}.mjs\`); }`，`lang` 为运行时参数。
- 预期：基准（文件自身，在 `src/lib` 内）与前缀 `./stacks/`（解析后 `src/lib/stacks`）均在库内，不报任何诊断。
- 现状（红灯原因）：目标模板含运行时片段，规则直接报 `unresolvedTarget`，断言「无诊断」失败。

```code-ref-js
{
  "path": "scripts/tests/export/no-business-imports-in-lib.test.mjs",
  "method": "test_templatePrefixWithinLibAllowsDynamicRequire"
}
```

##### SC-02 createRequire 静态库内基准 + 字符串拼接前缀放行

- 对应规格：SPEC-01 条件（1）「完全可静态求值的库内基准（`createRequire(import.meta.url)`）」+ 条件（2）「字符串拼接的静态首操作数前缀」。
- 输入：`import { createRequire } from 'node:module'; const load = createRequire(import.meta.url); load('./stacks/' + name);`
- 预期：基准为当前文件（库内），前缀 `./stacks/` 在库内，不报任何诊断。
- 现状（红灯原因）：拼接结果不可静态求值，误报 `unresolvedTarget`。

```code-ref-js
{
  "path": "scripts/tests/export/no-business-imports-in-lib.test.mjs",
  "method": "test_createRequireAliasConcatPrefixWithinLibAllowed"
}
```

##### SC-03 动态 import() 模板前缀放行

- 对应规格：SPEC-01 应用于 `import()` 通道（基准为当前文件自身）。
- 输入：`` import(`./langs/${lang}.mjs`); ``
- 预期：基准与库内前缀 `./langs/` 满足两条件，不报任何诊断。
- 现状（红灯原因）：误报 `unresolvedTarget`。

```code-ref-js
{
  "path": "scripts/tests/export/no-business-imports-in-lib.test.mjs",
  "method": "test_dynamicImportTemplatePrefixWithinLibAllowed"
}
```

##### SC-04 库内静态前缀拼接基准的加载器放行

- 对应规格：SPEC-01 条件（1）「库内静态前缀 + 运行时片段拼接的基准」+ 条件（2）模板前缀。
- 输入：`import path from 'node:path'; import { createRequire } from 'node:module'; const load = createRequire(path.join(import.meta.dirname, section)); load(\`./registry-${name}.mjs\`);`
- 预期：基准静态前缀 `import.meta.dirname` 解析后在 `src/lib` 内，目标前缀 `./registry-` 亦在库内，不报任何诊断。
- 现状（红灯原因）：基准与目标均不可完整静态求值，误报 `unresolvedTarget`。

```code-ref-js
{
  "path": "scripts/tests/export/no-business-imports-in-lib.test.mjs",
  "method": "test_createRequireBaseWithInLibPrefixAllowed"
}
```

### SPEC-02 异常流程：解析基准在库外时维持报告

完整规格：解析基准可静态确定为 `libDir` 之外（含以库外静态前缀拼接的基准），且目标无法完整静态求值时，维持现状报 `unresolvedTarget`——即使目标静态拼接前缀相对该基准解析后落在 `libDir` 内也不放行；基准与目标都完整可静态求值时行为不变。

豁免专用用例：该规格是「维持现状」约束，现状已报 `unresolvedTarget`（绿灯），不满足红灯登记口径；护栏由本单在 `f_CASES` 新增条目「库外基准的未知目标不因前缀放行」（库外基准 + `../../src/lib/` 前缀——前缀相对库外基准解析后恰在库内，防止实现只查前缀不查基准）承担，护栏/绿灯用例按登记口径不登记。

### SPEC-03 异常流程：拼接前缀越出库边界时维持报告

完整规格：解析基准在 `libDir` 内，但目标的静态拼接前缀相对基准目录解析后落在 `libDir` 之外（如 `../` 开头的前缀）时，视为条件不成立，维持现状报 `unresolvedTarget`。

豁免专用用例：现状已报 `unresolvedTarget`（绿灯），不满足红灯登记口径；护栏由本单在 `f_CASES` 新增条目「拼接前缀越出库边界维持报告」（`` require(`../business-${name}.mjs`) ``）承担。

### SPEC-04 异常流程：基准或前缀无法确定时维持现状报告

完整规格：基准无法静态确定、目标无任何静态拼接前缀、或前缀为非路径形态（`#` 包 imports 别名 / 裸包名 / 非 file 协议 URL）时，均维持现状报 `unresolvedTarget`。

豁免专用用例：以上各形态现状均报 `unresolvedTarget`（绿灯），不满足红灯登记口径；既有用例「运行时目标」「可变绑定目标」「未知 createRequire 基准」「非文件 URL」与本单新增护栏条目「imports 别名运行时目标不放宽」（`` require(`#${name}`) ``）共同承担。

### SPEC-05 保持项：既有静态判定与配置面不变

完整规格：静态导入、再导出、可解析常量目标的判定与诊断完全不变；规则可配项仍只有 `libDir`，不新增豁免清单、选项或注释协议。

豁免专用用例：纯回归保持项，由既有全量用例回归保障——`scripts/tests/export/no-business-imports-in-lib.test.mjs` 既有 54 条数组用例与 4 个独立用例（含「拒绝绝对目录和项目外目录配置」的 schema 断言）以及 `scripts/tests/config/` 配置守护用例，本单不新增专用用例。

## 未覆盖范围

- 运行时值注入 `..` 逃逸：`` require(`./${name}.mjs`) `` 运行时传入 `../business.mjs` 时目标可能逃出 `libDir`。静态分析不执行代码、无法识别运行时值内容，README「边界与残留风险」已明确接受——规则只保证静态已知部分落在库内。
- 绝对路径形态的静态拼接前缀目标（如 `require('/abs/in/lib/x' + name)`）：本单不放行（维持 `unresolvedTarget`），如后续真实消费方需要再另行登记。
- TS 文件家族与该规则的组合：规则实现与文件扩展名无关，本单用例以 `.mjs` 验证；TS 家族复用同一规则实现，不单独造用例。
