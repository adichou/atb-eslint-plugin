// no-missing-exports-tests 规则用例：从清单 exports 枚举公开入口（显式子路径与通配符）、识别
// 可调用成员（命名函数、默认导出函数、默认导出对象与公开类的静态可识别方法）、追踪重导出，
// 按 export 分区统一命名约定（<入口名>-<后缀>.test.mjs，REQ-20261214-003；旧 -tests.mjs 形态
// 判错名并逐文件报告相对路径）核对实际调用证据（直接调用或经实际调用的辅助函数）。
// 夹具全部落入 lite-fs 内存卷，经真实 Linter.verify 执行，每例独立路径并复位。
// 覆盖：全覆盖放行、部分方法缺用例、通配入口新增方法、仅导入/只读成员/注释提及/清单断言不算、
// 辅助函数间接调用、重导出与条件导出、CJS 入口、放错分区与命名不符、缺后缀与旧命名、深层定位、
// 入口目标缺失与成员无法静态识别的可定位提示、绝对路径 fail-loud、锚点外不受检。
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

const f_manifest = (exports) => JSON.stringify({ name: 'fixture', type: 'module', exports });

// 入口样本：命名函数 create + 默认导出对象方法 build。
const f_ENTRY = 'export function create() {\n  return 1;\n}\n\nexport default {\n  build() {\n    return 2;\n  },\n};\n';
// 覆盖样本：用例内实际调用 create 与 build（默认导出对象方法）。
const f_COVER = "import { test } from 'node:test';\nimport entry, { create } from '../../../lib/entry.mjs';\n\ntest('create 与 build 均被调用', function testCallsCreateAndBuild() {\n  create();\n  entry.build();\n});\n";

/** 场景：显式入口的两个公开方法（命名函数 + 默认导出对象方法）均有实际调用，放行。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：显式入口全部公开方法有用例放行', function test_valid_显式入口全部公开方法有用例放行() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': f_ENTRY,
    'scripts/tests/export/entry-core.test.mjs': f_COVER,
  });
  try {
    assert.deepEqual(f_lint(dir), [], '全方法覆盖应放行');
  } finally { fs.t_unmock(); }
});

/** 场景：通配入口逐文件枚举，每个具体入口的方法各有约定命名用例，放行。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：通配入口逐文件覆盖放行', function test_valid_通配入口逐文件覆盖放行() {
  const rule = 'export default {\n  meta: {},\n  create() {\n    return {};\n  },\n};\n';
  const cover = (name) => `import { test } from 'node:test';\nimport ${name} from '../../../src/rules/${name}.mjs';\n\ntest('${name} create 被调用', function testCalls${name}Create() {\n  ${name}.create();\n});\n`;
  const dir = i_createFixture({
    'package.json': f_manifest({ './rules/*.mjs': './src/rules/*.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'src/rules/alpha.mjs': rule,
    'src/rules/beta.mjs': rule,
    'scripts/tests/export/alpha-core.test.mjs': cover('alpha'),
    'scripts/tests/export/beta-core.test.mjs': cover('beta'),
  });
  try {
    assert.deepEqual(f_lint(dir), [], '通配入口逐文件覆盖应放行');
  } finally { fs.t_unmock(); }
});

/** 场景：同一入口只测了一个方法——另一个方法的缺失要单独指出（入口子路径 + 方法名）。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：部分方法有用例报告其余方法', function test_invalid_部分方法有用例报告其余方法() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs', './extra.mjs': './lib/extra.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': f_ENTRY,
    'lib/extra.mjs': 'export function make() {\n  return 1;\n}\n\nexport default {\n  run() {\n    return 2;\n  },\n};\n',
    'scripts/tests/export/entry-core.test.mjs': "import { test } from 'node:test';\nimport { create } from '../../../lib/entry.mjs';\n\ntest('只调用 create', function testCallsOnlyCreate() {\n  create();\n});\n",
    'scripts/tests/export/extra-core.test.mjs': "import { test } from 'node:test';\nimport { make } from '../../../lib/extra.mjs';\n\ntest('只调用 make', function testCallsOnlyMake() {\n  make();\n});\n",
  });
  try {
    const messages = f_lint(dir);
    assert.equal(messages.length, 2, '应恰好报告两个缺失方法');
    assert.ok(messages.every((message) => message.messageId === 'missingExportsMethod'), 'messageId 应为 missingExportsMethod');
    assert.ok(messages.some((message) => message.message.includes("'build'") && message.message.includes("入口 '.'")), '应指出根入口的 build');
    assert.ok(messages.some((message) => message.message.includes("'run'") && message.message.includes("'./extra.mjs'")), '应指出 ./extra.mjs 的 run');
  } finally { fs.t_unmock(); }
});

/** 场景：通配入口的具体文件新增公开方法后，未调用的方法要按具体子路径指出。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：通配入口新增方法缺用例报告', function test_invalid_通配入口新增方法缺用例报告() {
  const dir = i_createFixture({
    'package.json': f_manifest({ './rules/*.mjs': './src/rules/*.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'src/rules/gamma.mjs': 'export default {\n  meta: {},\n  create() {\n    return {};\n  },\n  extra() {\n    return 1;\n  },\n};\n',
    'scripts/tests/export/gamma-core.test.mjs': "import { test } from 'node:test';\nimport gamma from '../../../src/rules/gamma.mjs';\n\ntest('只调用 create', function testCallsGammaCreate() {\n  gamma.create();\n});\n",
  });
  try {
    const messages = f_lint(dir);
    assert.equal(messages.length, 1, '应恰好一条报告');
    assert.equal(messages[0].messageId, 'missingExportsMethod', 'messageId 应为 missingExportsMethod');
    assert.match(messages[0].message, /'\.\/rules\/gamma\.mjs'/, '报告应含具体子路径');
    assert.match(messages[0].message, /'extra'/, '报告应含新增方法名');
  } finally { fs.t_unmock(); }
});

/** 场景：仅导入未调用——导入绑定只做存在性读取，不算调用证据。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：仅导入未调用报告', function test_invalid_仅导入未调用报告() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export function create() {\n  return 1;\n}\n',
    'scripts/tests/export/entry-core.test.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { create } from '../../../lib/entry.mjs';\n\ntest('只导入未调用', function testImportWithoutCall() {\n  assert.ok(create !== undefined, 'create 在位');\n});\n",
  });
  try {
    const messages = f_lint(dir);
    assert.equal(messages.length, 1, '应恰好一条报告');
    assert.equal(messages[0].messageId, 'missingExportsMethod', 'messageId 应为 missingExportsMethod');
    assert.match(messages[0].message, /'create'/, '报告应指出 create');
  } finally { fs.t_unmock(); }
});

/** 场景：只读成员、注释提及与清单路径断言都不算调用证据。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：读成员与提及与清单断言不算', function test_invalid_读成员与提及与清单断言不算() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': f_ENTRY,
    'scripts/tests/export/entry-core.test.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport entry, { create } from '../../../lib/entry.mjs';\nimport fs from 'node:fs';\n\ntest('清单与成员在位', function testManifestAndMembers() {\n  const manifest = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));\n  assert.ok(Object.hasOwn(manifest.exports, '.'), '清单登记入口');\n  assert.ok(entry.build !== undefined, 'build 在位');\n  assert.ok(typeof create === 'function', 'create 在位');\n});\n",
  });
  try {
    const messages = f_lint(dir);
    assert.equal(messages.length, 2, '应恰好报告两个缺失方法');
    assert.ok(messages.every((message) => message.messageId === 'missingExportsMethod'), 'messageId 应为 missingExportsMethod');
    assert.ok(messages.some((message) => message.message.includes("'create'")), '应指出 create');
    assert.ok(messages.some((message) => message.message.includes("'build'")), '应指出 build');
  } finally { fs.t_unmock(); }
});

/** 场景：经用例实际调用的辅助函数间接调用方法，算有效证据（同文件与跨文件 helper）。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：经实际调用的辅助函数间接调用放行', function test_valid_经实际调用的辅助函数间接调用放行() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': f_ENTRY,
    'scripts/tests/export/entry-core.test.mjs': "import { test } from 'node:test';\nimport entry, { create } from '../../../lib/entry.mjs';\nimport { i_invoke } from '../helpers/invoker.mjs';\n\nfunction f_exercise() {\n  create();\n  entry.build();\n}\n\ntest('经辅助函数间接调用', function testViaLocalHelper() {\n  f_exercise();\n});\n\ntest('经跨文件辅助函数间接调用', function testViaImportedHelper() {\n  i_invoke(entry);\n});\n",
    'scripts/tests/helpers/invoker.mjs': 'export function i_invoke(entry) {\n  return entry.build();\n}\n',
  });
  try {
    assert.deepEqual(f_lint(dir), [], '实际调用的辅助函数应可作证');
  } finally { fs.t_unmock(); }
});

/** 场景：重导出与条件导出、CJS 入口均能识别成员并采纳约定命名用例。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：重导出与条件导出与 CJS 入口放行', function test_valid_重导出与条件导出与_CJS_入口放行() {
  const dir = i_createFixture({
    'package.json': f_manifest({ './index.mjs': { node: './lib/main.mjs', default: './lib/main.mjs' }, './legacy.cjs': './lib/legacy.cjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/impl.mjs': 'export function make() {\n  return 1;\n}\n',
    'lib/main.mjs': "export { make } from './impl.mjs';\n",
    'lib/legacy.cjs': 'exports.legacyBuild = function legacyBuild() {\n  return 2;\n};\n',
    'scripts/tests/export/index-core.test.mjs': "import { test } from 'node:test';\nimport { make } from '../../../lib/main.mjs';\n\ntest('重导出的 make 被调用', function testCallsReexportedMake() {\n  make();\n});\n",
    'scripts/tests/export/legacy-core.test.mjs': "import { test } from 'node:test';\nimport legacy from '../../../lib/legacy.cjs';\n\ntest('CJS 方法被调用', function testCallsCjsMethod() {\n  legacy.legacyBuild();\n});\n",
  });
  try {
    assert.deepEqual(f_lint(dir), [], '重导出与条件导出与 CJS 入口应放行');
  } finally { fs.t_unmock(); }
});

/** 场景：公开类的静态可识别方法逐一要求覆盖——只测实例方法时报告缺失的静态方法。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：公开类方法部分覆盖报告', function test_invalid_公开类方法部分覆盖报告() {
  const dir = i_createFixture({
    'package.json': f_manifest({ './widget.mjs': './lib/widget.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/widget.mjs': 'export class Widget {\n  ping() {\n    return 1;\n  }\n\n  static make() {\n    return new Widget();\n  }\n}\n',
    'scripts/tests/export/widget-core.test.mjs': "import { test } from 'node:test';\nimport { Widget } from '../../../lib/widget.mjs';\n\ntest('实例方法被调用', function testCallsInstanceMethod() {\n  const widget = new Widget();\n  widget.ping();\n});\n",
  });
  try {
    const messages = f_lint(dir);
    assert.equal(messages.length, 1, '应恰好一条报告');
    assert.equal(messages[0].messageId, 'missingExportsMethod', 'messageId 应为 missingExportsMethod');
    assert.match(messages[0].message, /'make'/, '报告应指出静态方法 make');
  } finally { fs.t_unmock(); }
});

/** 场景：用例放错分区（bin 目录）不算覆盖，仍按缺失报告。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：用例放错分区不算', function test_invalid_用例放错分区不算() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export function create() {\n  return 1;\n}\n',
    'scripts/tests/bin/entry-core.test.mjs': "import { test } from 'node:test';\nimport { create } from '../../../lib/entry.mjs';\n\ntest('create 被调用', function testCallsCreate() {\n  create();\n});\n",
  });
  try {
    const messages = f_lint(dir);
    assert.equal(messages.length, 1, '应恰好一条报告');
    assert.equal(messages[0].messageId, 'missingExportsMethod', 'messageId 应为 missingExportsMethod');
    assert.match(messages[0].message, /export 分区/, '报告应说明只认 export 分区');
  } finally { fs.t_unmock(); }
});

/** 场景：同一入口按不同后缀拆分多个文件可联合覆盖。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：同一入口按后缀拆分联合覆盖放行', function test_valid_同一入口按后缀拆分联合覆盖放行() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': f_ENTRY,
    'scripts/tests/export/entry-create.test.mjs': "import { test } from 'node:test';\nimport { create } from '../../../lib/entry.mjs';\n\ntest('create 被调用', function testCallsCreate() {\n  create();\n});\n",
    'scripts/tests/export/entry-build.test.mjs': "import { test } from 'node:test';\nimport entry from '../../../lib/entry.mjs';\n\ntest('build 被调用', function testCallsBuild() {\n  entry.build();\n});\n",
  });
  try {
    assert.deepEqual(f_lint(dir), [], '拆分文件联合覆盖应放行');
  } finally { fs.t_unmock(); }
});

/** 场景：文件名为旧命名（-tests. 形态）且前缀不对应入口——错名文件不计入覆盖：逐文件命名诊断附相对路径，方法仍按缺失报告。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：文件名未按入口命名不算', function test_invalid_文件名未按入口命名不算() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export function create() {\n  return 1;\n}\n',
    'scripts/tests/export/other-factory-tests.mjs': "import { test } from 'node:test';\nimport { create } from '../../../lib/entry.mjs';\n\ntest('create 被调用', function testCallsCreate() {\n  create();\n});\n",
  });
  try {
    const messages = f_lint(dir);
    assert.equal(messages.length, 2, '错名文件诊断与缺失方法报告应各一条');
    const naming = messages.find((message) => message.message.includes('scripts/tests/export/other-factory-tests.mjs'));
    assert.ok(naming, '错名文件应有包含相对路径的命名诊断');
    const missing = messages.find((message) => message.messageId === 'missingExportsMethod');
    assert.ok(missing, '入口方法仍应按缺失报告');
    assert.match(missing.message, /'create'/, '缺失报告应指出 create');
  } finally { fs.t_unmock(); }
});

/** 场景：缺少后缀段的旧命名（entry-tests.mjs）判错名——不计入覆盖：命名诊断附相对路径，方法仍按缺失报告。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：缺后缀命名不算', function test_invalid_缺后缀命名不算() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export function create() {\n  return 1;\n}\n',
    'scripts/tests/export/entry-tests.mjs': "import { test } from 'node:test';\nimport { create } from '../../../lib/entry.mjs';\n\ntest('create 被调用', function testCallsCreate() {\n  create();\n});\n",
  });
  try {
    const messages = f_lint(dir);
    assert.equal(messages.length, 2, '错名文件诊断与缺失方法报告应各一条');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/export/entry-tests.mjs')), '错名文件应有包含相对路径的命名诊断');
    assert.ok(messages.some((message) => message.messageId === 'missingExportsMethod'), '入口方法仍应按缺失报告');
  } finally { fs.t_unmock(); }
});

/** 场景：export 分区内深层子目录的约定命名文件可定位（递归口径）。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：export 分区内深层定位放行', function test_valid_export_分区内深层定位放行() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export function create() {\n  return 1;\n}\n',
    'scripts/tests/export/nested/deep/entry-core.test.mjs': "import { test } from 'node:test';\nimport { create } from '../../../../../lib/entry.mjs';\n\ntest('create 被调用', function testCallsCreate() {\n  create();\n});\n",
  });
  try {
    assert.deepEqual(f_lint(dir), [], '深层约定命名文件应可定位');
  } finally { fs.t_unmock(); }
});

/** 场景：入口目标文件不存在——给出可定位的提示而非静默放过。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：入口目标缺失提示', function test_invalid_入口目标缺失提示() {
  const dir = i_createFixture({
    'package.json': f_manifest({ './gone.mjs': './lib/gone.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
  });
  try {
    const messages = f_lint(dir);
    assert.equal(messages.length, 1, '应恰好一条提示');
    assert.equal(messages[0].messageId, 'unresolvableEntry', 'messageId 应为 unresolvableEntry');
    assert.match(messages[0].message, /'\.\/gone\.mjs'/, '提示应含子路径');
  } finally { fs.t_unmock(); }
});

/** 场景：默认导出对象含未知展开——给出可定位的成员识别提示，已识别成员仍照常要求。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：未知展开成员提示', function test_invalid_未知展开成员提示() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'const base = {\n  legacy() {\n    return 0;\n  },\n};\n\nexport default {\n  ...base,\n  known() {\n    return 1;\n  },\n};\n',
    'scripts/tests/export/entry-core.test.mjs': "import { test } from 'node:test';\nimport entry from '../../../lib/entry.mjs';\n\ntest('known 被调用', function testCallsKnown() {\n  entry.known();\n});\n",
  });
  try {
    const messages = f_lint(dir);
    assert.equal(messages.length, 1, '应恰好一条提示');
    assert.equal(messages[0].messageId, 'unresolvableMembers', 'messageId 应为 unresolvableMembers');
    assert.match(messages[0].message, /展开|无法静态识别/, '提示应说明成员无法静态识别');
  } finally { fs.t_unmock(); }
});

/** 场景：入口经 export * 再导出无法枚举成员——给出可定位提示。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：export 星号再导出提示', function test_invalid_export_星号再导出提示() {
  const dir = i_createFixture({
    'package.json': f_manifest({ './main.mjs': './lib/main.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/impl.mjs': 'export function make() {\n  return 1;\n}\n',
    'lib/main.mjs': "export * from './impl.mjs';\n",
  });
  try {
    const messages = f_lint(dir);
    assert.equal(messages.length, 1, '应恰好一条提示');
    assert.equal(messages[0].messageId, 'unresolvableMembers', 'messageId 应为 unresolvableMembers');
    assert.match(messages[0].message, /'\.\/main\.mjs'/, '提示应含子路径');
  } finally { fs.t_unmock(); }
});

/** 场景：绝对路径 testDir 传入即抛（家族 fail-loud 口径）。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：绝对路径 testDir 抛错', function test_invalid_绝对路径_testDir_抛错() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
  });
  try {
    assert.throws(() => f_lint(dir, { testDir: '/absolute/tests' }), /相对仓库根的相对路径/, '绝对 testDir 应抛错');
  } finally { fs.t_unmock(); }
});

/** 场景：绝对路径 packageJsonPath 传入即抛（家族 fail-loud 口径）。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：绝对路径 packageJsonPath 抛错', function test_invalid_绝对路径_packageJsonPath_抛错() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
  });
  try {
    assert.throws(() => f_lint(dir, { packageJsonPath: '/absolute/package.json' }), /相对包根的相对路径/, '绝对 packageJsonPath 应抛错');
  } finally { fs.t_unmock(); }
});

/** 场景：锚点外文件不受检（规则只挂在包根 eslint.config.mjs 上）。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：锚点外文件不受检', function test_valid_锚点外文件不受检() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'src/flow.mjs': 'export const f_a = 1;\n',
  });
  try {
    assert.deepEqual(f_lint(dir, {}, 'src/flow.mjs'), [], '非锚点文件不应受检');
  } finally { fs.t_unmock(); }
});
