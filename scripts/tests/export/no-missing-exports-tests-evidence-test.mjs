// no-missing-exports-tests 证据采信用例（REQ-20261222-002）：ESM 默认导入入口模块后的成员
// 调用与具名导入同等采信（对象简写引用顶层函数/类的默认导出对象，SPEC-01）；访问器（get）
// 与只读数据属性的读取计为证据，可调用成员仍要求实际调用（SPEC-02）。夹具全部落入 lite-fs
// 内存卷，经真实 Linter.verify 执行，每例独立路径并在 finally 复位；静态分析不执行受检模块。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'litenvi-node/lite-fs.mjs';
import path from 'node:path';
import { Linter } from 'eslint';
import { i_createFixture } from '../lint-fixture.mjs';
import missingExportsTests from 'atb-eslint-plugin/rules/no-missing-exports-tests.mjs';

// 驱动真实 ESLint：受检目标是包根 eslint.config.mjs（内容任意，规则不解析其内容）。
function f_lint(dir, options = {}, filePath = 'eslint.config.mjs') {
  const linter = new Linter({ cwd: dir });
  const config = [{
    files: ['**/*.mjs'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    plugins: { atb: { rules: { 'no-missing-exports-tests': missingExportsTests } } },
    rules: { 'atb/no-missing-exports-tests': ['error', options] },
  }];
  return linter.verify('export default [];\n', config, { filename: path.resolve(dir, filePath) });
}

const f_manifest = (exports, name = 'fixture') => JSON.stringify({ name, type: 'module', exports });

// 提取缺失方法报告的（子路径, 方法名）对，供数量与点名断言。
function f_missing(messages) {
  return messages.filter((message) => message.messageId === 'missingExportsMethod')
    .map((message) => [message.message.match(/'([^']+)' 的公开方法 '([^']+)'/)?.[1], message.message.match(/公开方法 '([^']+)' 缺少/)?.[1]]);
}

/** 场景：入口默认导出对象以简写引用顶层函数（create 公开、i_helper 包内），用例经 ESM 默认导入调用 create——与具名导入同等采信，create 不报缺证据。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：默认导入简写引用成员调用采信', function testDefaultImportShorthandCallCovered() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export function create() {\n  return 1;\n}\n\nfunction i_helper() {\n  return 0;\n}\n\nexport default { create, i_helper };\n',
    'scripts/tests/export/entry-core-test.mjs': "import { test } from 'node:test';\nimport m from '../../../lib/entry.mjs';\n\ntest('create 经默认导入被调用', function testCallsCreateViaDefaultImport() {\n  m.create();\n});\n",
  });
  try {
    assert.deepEqual(f_lint(dir), [], '默认导入的成员调用应计为证据，create 不报缺证据');
  } finally { fs.t_unmock(); }
});

/** 场景：下游门面形状——顶层导出函数经 const 对象简写聚合后整体默认导出，用例默认导入调用 t_mock——默认导出对象成员经标识符引用链解析仍采信。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：默认导入经 const 门面引用采信', function testDefaultImportViaConstFacadeCovered() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export function t_mock(options) {\n  return options;\n}\n\nexport function t_unmock() {\n  return null;\n}\n\nconst facade = { t_mock, t_unmock };\n\nexport default facade;\n',
    'scripts/tests/export/entry-core-test.mjs': "import { test } from 'node:test';\nimport m from '../../../lib/entry.mjs';\n\ntest('t_mock 经默认导入被调用', function testCallsTMockViaFacade() {\n  m.t_mock({ now: 0 });\n  m.t_unmock();\n});\n",
  });
  try {
    assert.deepEqual(f_lint(dir), [], 'const 门面聚合的默认导出对象成员调用应采信');
  } finally { fs.t_unmock(); }
});

/** 场景：默认导入后仅做存在性读取、不实际调用——仅导入不算证据的现状不变，方法照报。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：默认导入仅存在性读取不算', function testDefaultImportWithoutCallStillReported() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export default {\n  build() {\n    return 2;\n  },\n};\n',
    'scripts/tests/export/entry-core-test.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport m from '../../../lib/entry.mjs';\n\ntest('仅确认门面在位', function testImportPresenceOnly() {\n  assert.ok(m !== undefined, '门面在位');\n});\n",
  });
  try {
    assert.deepEqual(f_missing(f_lint(dir)), [['.', 'build']], '仅导入未调用应照报 build 缺证据');
  } finally { fs.t_unmock(); }
});

/** 场景：归属判定按被导入模块——用例默认导入非入口模块并调用同名方法，入口的成员不被误采信。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：非入口模块默认导入不采信', function testNonEntryDefaultImportNotAttributed() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export default {\n  run() {\n    return 1;\n  },\n};\n',
    'lib/helper.mjs': 'export default {\n  run() {\n    return 2;\n  },\n};\n',
    'scripts/tests/export/entry-core-test.mjs': "import { test } from 'node:test';\nimport m from '../../../lib/helper.mjs';\n\ntest('同名方法在非入口模块被调用', function testCallsSameNameOnNonEntry() {\n  m.run();\n});\n",
  });
  try {
    assert.deepEqual(f_missing(f_lint(dir)), [['.', 'run']], '非入口模块的同名调用不应采信，入口 run 照报');
  } finally { fs.t_unmock(); }
});

/** 场景：访问器（get）成员用例读取并断言即构成证据；同入口可调用方法未被调用照报（SPEC-02 验收形态）。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：getter 读取算证据方法未调用照报', function testGetterReadCountsAsEvidence() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export default {\n  get pid() {\n    return 1;\n  },\n  create() {\n    return 2;\n  },\n};\n',
    'scripts/tests/export/entry-core-test.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport m from '../../../lib/entry.mjs';\n\ntest('读取 pid', function testReadsPidAccessor() {\n  assert.equal(m.pid, 1, 'pid 应为 1');\n});\n",
  });
  try {
    assert.deepEqual(f_missing(f_lint(dir)), [['.', 'create']], 'getter 读取应计为证据，只报未调用的 create');
  } finally { fs.t_unmock(); }
});

/** 场景：只读数据属性（字面量值）用例读取并断言即构成证据。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：字面量数据属性读取采信', function testScalarPropertyReadCounts() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export default {\n  version: "1.0",\n};\n',
    'scripts/tests/export/entry-core-test.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport m from '../../../lib/entry.mjs';\n\ntest('读取 version 常量', function testReadsVersionConstant() {\n  assert.equal(m.version, '1.0', 'version 应为 1.0');\n});\n",
  });
  try {
    assert.deepEqual(f_lint(dir), [], '只读数据属性读取应计为证据');
  } finally { fs.t_unmock(); }
});

/** 场景：只读数据属性（字面量值）从未被读取——读取是唯一证据形态，照报缺失。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：字面量数据属性未读取照报', function testScalarPropertyWithoutReadReported() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export default {\n  version: "1.0",\n  used() {\n    return 1;\n  },\n};\n',
    'scripts/tests/export/entry-core-test.mjs': "import { test } from 'node:test';\nimport m from '../../../lib/entry.mjs';\n\ntest('只调用 used', function testCallsUsedOnly() {\n  m.used();\n});\n",
  });
  try {
    assert.deepEqual(f_missing(f_lint(dir)), [['.', 'version']], '未被读取的数据属性应照报 version 缺证据');
  } finally { fs.t_unmock(); }
});

/** 场景：对象字面量容器成员（meta）不单列覆盖要求——容器内部读取面不可静态穷举，规则只要求可调用成员。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：容器成员不单列要求', function testContainerPropertyNotRequired() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export default {\n  meta: {\n    type: "problem",\n  },\n  create() {\n    return {};\n  },\n};\n',
    'scripts/tests/export/entry-core-test.mjs': "import { test } from 'node:test';\nimport m from '../../../lib/entry.mjs';\n\ntest('只调用 create', function testCallsCreateOnly() {\n  m.create();\n});\n",
  });
  try {
    assert.deepEqual(f_lint(dir), [], '容器成员 meta 不单列要求（未读取也不报），已调用的 create 不报');
  } finally { fs.t_unmock(); }
});

/** 场景：SPEC-01 与 SPEC-02 组合——const 门面简写引用方法 + getter 访问器，用例调用方法并读取访问器，两者都采信。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：简写方法与 getter 组合采信', function testShorthandMethodAndGetterCombined() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export function create() {\n  return 2;\n}\n\nconst facade = {\n  create,\n  get pid() {\n    return 1;\n  },\n};\n\nexport default facade;\n',
    'scripts/tests/export/entry-core-test.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport m from '../../../lib/entry.mjs';\n\ntest('调用 create 并读取 pid', function testCallsCreateAndReadsPid() {\n  m.create();\n  assert.equal(m.pid, 1, 'pid 应为 1');\n});\n",
  });
  try {
    assert.deepEqual(f_lint(dir), [], '简写方法调用与 getter 读取都应采信');
  } finally { fs.t_unmock(); }
});

/** 场景：可调用成员只做成员读取（typeof 检查）不实际调用——读取不算调用证据，照报缺失。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：可调用成员只读不调用照报', function testCallableMemberReadNotEvidence() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export default {\n  create() {\n    return 1;\n  },\n};\n',
    'scripts/tests/export/entry-core-test.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport m from '../../../lib/entry.mjs';\n\ntest('typeof 检查不调用', function testTypeofWithoutCall() {\n  assert.equal(typeof m.create, 'function', 'create 应为函数');\n});\n",
  });
  try {
    assert.deepEqual(f_missing(f_lint(dir)), [['.', 'create']], '可调用成员读取不应算调用证据，create 照报');
  } finally { fs.t_unmock(); }
});

/** 场景：动态导入命名空间（await import 后以「命名空间.成员」调用）——与静态命名空间导入同等采信。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：动态导入命名空间成员调用采信', function testDynamicImportNamespaceCallCovered() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export function t_install(options) {\n  return options;\n}\n\nexport function t_reset() {\n  return null;\n}\n\nexport default {};\n',
    'scripts/tests/export/entry-core-test.mjs': "import { test } from 'node:test';\n\ntest('动态导入后调用成员', async function testCallsViaDynamicImport() {\n  const ns = await import('../../../lib/entry.mjs');\n  ns.t_install({ id: 1 });\n  ns.t_reset();\n});\n",
  });
  try {
    assert.deepEqual(f_lint(dir), [], '动态导入命名空间的成员调用应计为证据');
  } finally { fs.t_unmock(); }
});

/** 场景：动态导入经本地装配函数中转（函数体 return import(spec).catch(...)），用例 await 后以命名空间成员调用——返回值链解析到入口命名空间仍采信。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：装配函数中转的动态导入采信', function testLoaderMediatedDynamicImportCovered() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export function t_install(options) {\n  return options;\n}\n\nexport default {};\n',
    'scripts/tests/export/entry-core-test.mjs': "import { test } from 'node:test';\n\nasync function f_loadEntry() {\n  return import('../../../lib/entry.mjs').catch(() => null);\n}\n\ntest('经装配函数动态导入后调用成员', async function testCallsViaLoaderDynamicImport() {\n  const ns = await f_loadEntry();\n  ns.t_install({ id: 1 });\n});\n",
  });
  try {
    assert.deepEqual(f_lint(dir), [], '装配函数中转的动态导入命名空间成员调用应计为证据');
  } finally { fs.t_unmock(); }
});

/** 场景：同一实现的多个公开名共享证据——default 与具名导出指向同一函数，用例按具名调用即同时为两个公开名取证。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：同一实现多公开名共享证据', function testSharedImplementationEvidence() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export function createConfig(options) {\n  return options;\n}\n\nexport default createConfig;\n',
    'scripts/tests/export/entry-core-test.mjs': "import { test } from 'node:test';\nimport { createConfig } from '../../../lib/entry.mjs';\n\ntest('具名调用为 default 共享取证', function testCallsNamedFormSharesEvidence() {\n  createConfig({ id: 1 });\n});\n",
  });
  try {
    assert.deepEqual(f_lint(dir), [], '具名调用应同时满足 default 与具名导出的证据要求');
  } finally { fs.t_unmock(); }
});
