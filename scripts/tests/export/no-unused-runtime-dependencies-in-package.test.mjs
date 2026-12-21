// 未使用依赖规则用例：跑在 package.json 上（JSON parser 接线），扫描 lite-fs 内存源文件。
// 经真实 Linter.verify 执行，每例独立项目路径（扫描结果进程级缓存以
// 包根为键，目录隔离）。覆盖：死运行时依赖报告、全消费放行、devDependencies 如实留白、
// 子路径导入归并包名、node_modules 排除面、optionalDependencies 同报、
// TS 源码导入消费（REQ-20261215-003 SPEC-03）与解析器伴生 peer 依赖认定。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'litenvi-node/lite-fs.mjs';
import path from 'node:path';
import { Linter } from 'eslint';
import { i_createFixture } from '../lint-fixture.mjs';
import packageJsonPlugin from 'eslint-plugin-package-json';
import unusedRuntimeDependenciesInPackage from 'atb-eslint-plugin/rules/no-unused-runtime-dependencies-in-package.mjs';

// 真实 ESLint 执行：JSON parser 接线，lint 夹具 package.json，返回消息数组。
async function f_lint(dir) {
  const linter = new Linter({ cwd: dir });
  const config = [{
    files: ['package.json'],
    languageOptions: { parser: packageJsonPlugin.configs.recommended.languageOptions.parser },
    plugins: { atb: { rules: { 'no-unused-runtime-dependencies-in-package': unusedRuntimeDependenciesInPackage } } },
    rules: { 'atb/no-unused-runtime-dependencies-in-package': 'error' },
  }];
  const messages = linter.verify(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'), config, { filename: path.resolve(dir, 'package.json') });
  return messages;
}

/** 场景：dependencies 声明但包内无导入的死依赖报告；被导入的不报。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：死运行时依赖报告', async function test_invalid_死运行时依赖报告() {
  const dir = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', dependencies: { 'used-pkg': '1.0.0', 'dead-pkg': '1.0.0' } }),
    'src/a.mjs': "import 'used-pkg';\n",
  });
  try {
    const messages = await f_lint(dir);
    assert.equal(messages.length, 1, '死依赖应报一条');
    assert.match(messages[0].message, /dead-pkg/, '应报告 dead-pkg');
    assert.equal(messages[0].ruleId, 'atb/no-unused-runtime-dependencies-in-package', "invalid：死运行时依赖报告：messages[0].ruleId");
  } finally { fs.t_unmock(); }
});

/** 场景：全消费放行；devDependencies 未导入不报（scripts/CLI 消费面，如实留白）。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：全消费与 devDependencies 留白', async function test_valid_全消费与_devDependencies_留白() {
  const dir = i_createFixture({
    'package.json': JSON.stringify({
      name: 'fixture',
      dependencies: { 'used-pkg': '1.0.0' },
      devDependencies: { 'dev-only': '1.0.0' },
    }),
    'src/a.mjs': "import 'used-pkg';\n",
  });
  try {
    assert.deepEqual(await f_lint(dir), [], '被导入的运行时依赖与未导入的 dev 依赖均不报');
  } finally { fs.t_unmock(); }
});

/** 场景：子路径导入归并到包名（used-pkg/sub.js 算 used-pkg 使用）。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：子路径导入归并包名', async function test_valid_子路径导入归并包名() {
  const dir = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', dependencies: { 'used-pkg': '1.0.0' } }),
    'src/a.mjs': "import { x } from 'used-pkg/sub.js';\n",
  });
  try {
    assert.deepEqual(await f_lint(dir), [], '子路径导入应算包使用');
  } finally { fs.t_unmock(); }
});

/** 场景：node_modules 排除面——依赖包内部的导入不算本包使用。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：node_modules 内导入不算使用', async function test_invalid_node_modules_内导入不算使用() {
  const dir = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', dependencies: { 'dead-pkg': '1.0.0' } }),
    'node_modules/other/index.js': "import 'dead-pkg';\n",
  });
  try {
    const messages = await f_lint(dir);
    assert.equal(messages.length, 1, 'node_modules 内导入不应让 dead-pkg 免报');
    assert.match(messages[0].message, /dead-pkg/, "invalid：node_modules 内导入不算使用：messages[0].message");
  } finally { fs.t_unmock(); }
});

/** 场景：optionalDependencies 与 dependencies 同口径报告死声明。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：optionalDependencies 死声明报告', async function test_invalid_optionalDependencies_死声明报告() {
  const dir = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', optionalDependencies: { 'dead-optional': '1.0.0' } }),
    'src/a.mjs': 'export const x = 1;\n',
  });
  try {
    const messages = await f_lint(dir);
    assert.equal(messages.length, 1, 'optional 死依赖应报一条');
    assert.match(messages[0].message, /dead-optional/, "invalid：optionalDependencies 死声明报告：messages[0].message");
    assert.match(messages[0].message, /optionalDependencies/, '报告应标明分组');
  } finally { fs.t_unmock(); }
});

/** 场景：TS 源码的裸导入与 JS 同口径计入使用——依赖只被 .ts 文件导入时不得误报死依赖
 * （REQ-20261215-003 SPEC-03：TS 项目依赖扫描同口径）。
 * 输入：dependencies 声明 used-pkg 与 dead-pkg，used-pkg 仅由 src/main.ts 经 import type
 * 之外的真实导入消费。
 * 预期：仅 dead-pkg 报一条；used-pkg 经 .ts 导入放行。 */
test('invalid：TS 源码导入计入使用且死依赖照报', async function test_invalid_TS_源码导入计入使用且死依赖照报() {
  const dir = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', dependencies: { 'used-pkg': '1.0.0', 'dead-pkg': '1.0.0' } }),
    'src/main.ts': "import { parse } from 'used-pkg';\nexport const out: string = parse('x');\n",
  });
  try {
    const messages = await f_lint(dir);
    assert.equal(messages.length, 1, '仅死依赖应报一条');
    assert.match(messages[0].message, /dead-pkg/, '死依赖应报告');
    assert.doesNotMatch(messages[0].message, /used-pkg/, '.ts 导入的消费应放行');
  } finally { fs.t_unmock(); }
});

/** 场景：解析器伴生 peer 依赖认定——typescript-eslint 被源码导入且其安装清单把 typescript
 * 声明为 peerDependencies 时，宿主声明的 typescript 视为已使用（REQ-20261215-003 SPEC-05）。
 * 输入：dependencies 声明 typescript 与 typescript-eslint，源码仅导入 typescript-eslint；
 * node_modules/typescript-eslint/package.json 带 peerDependencies.typescript。
 * 预期：无诊断——伴生 peer 放行。 */
test('valid：解析器伴生 peer 依赖放行', async function test_valid_解析器伴生_peer_依赖放行() {
  const dir = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', dependencies: { 'typescript': '5.9.3', 'typescript-eslint': '8.55.0' } }),
    'src/lint.ts': "import tsEslint from 'typescript-eslint';\nexport const parser = tsEslint.parser;\n",
    'node_modules/typescript-eslint/package.json': JSON.stringify({
      name: 'typescript-eslint', version: '8.55.0', peerDependencies: { eslint: '^9.0.0', typescript: '>=4.8.4 <6.0.0' },
    }),
  });
  try {
    assert.deepEqual(await f_lint(dir), [], '被导入的 typescript-eslint 与伴生 peer typescript 均应放行');
  } finally { fs.t_unmock(); }
});

/** 场景：伴生认定不猜测——peer 依赖未随 node_modules 安装（读不到伴生清单）时，
 * 声明但无导入的 typescript 仍按死依赖报告。
 * 输入：同上形态但 node_modules 无 typescript-eslint 清单。
 * 预期：typescript 报一条死依赖。 */
test('invalid：伴生清单缺失时 peer 死依赖照报', async function test_invalid_伴生清单缺失时_peer_死依赖照报() {
  const dir = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', dependencies: { 'typescript': '5.9.3', 'typescript-eslint': '8.55.0' } }),
    'src/lint.ts': "import tsEslint from 'typescript-eslint';\nexport const parser = tsEslint.parser;\n",
  });
  try {
    const messages = await f_lint(dir);
    assert.equal(messages.length, 1, '无法证明伴生时应报死依赖');
    assert.match(messages[0].message, /依赖 typescript 声明在/, '应报告 typescript（伴生清单缺失不猜测）');
  } finally { fs.t_unmock(); }
});
