// REQ-20261215-004 红灯用例：仓库扫描规则与测试命名约定支持 TypeScript。
// 夹具全部落入 lite-fs 内存卷，经真实 Linter.verify 执行，每例独立项目路径并复位内存卷。
// .ts / .mts 等扩展名的夹具内容采用纯 JS 语法子集，用于隔离「扫描面与命名约定」行为本身，
// 不依赖 typescript-eslint 解析器（真 TS 语法夹具依赖 REQ-20261215-003 的解析器接线，见条目
// test-cases.md 的未覆盖范围）。覆盖：TS 入口的命名锚去尾、覆盖与守护测试的 TS 变体命名、
// eslint.config.ts 锚点激活与工厂接线、.ts 消费方计入死导出图、.ts 使用计入依赖扫描、
// eslint.config.ts 开发代码认定、无扩展名与 .js 说明符解析到 TS 目标的依赖环、TS 变体测试
// 文件被入口纪律识别。当前实现未支持上述行为，本文件各用例预期为红灯，实现后转绿。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'litenvi-node/lite-fs.mjs';
import path from 'node:path';
import { Linter } from 'eslint';
import packageJsonPlugin from 'eslint-plugin-package-json';
import { i_createFixture } from '../lint-fixture.mjs';
import missingExportsTests from 'atb-eslint-plugin/rules/no-missing-exports-tests.mjs';
import missingBinTests from 'atb-eslint-plugin/rules/no-missing-bin-tests.mjs';
import missingConfigTests from 'atb-eslint-plugin/rules/no-missing-config-tests.mjs';
import unusedExports from 'atb-eslint-plugin/rules/no-unused-exports.mjs';
import unusedRuntimeDeps from 'atb-eslint-plugin/rules/no-unused-runtime-dependencies-in-package.mjs';
import undeclaredDeps from 'atb-eslint-plugin/rules/no-undeclared-dependencies-imports.mjs';
import importCycles from 'atb-eslint-plugin/rules/no-import-cycles.mjs';
import entryRule from 'atb-eslint-plugin/rules/no-undeclared-entry-in-test.mjs';
import { createConfig } from 'atb-eslint-plugin/config.mjs';

// 驱动真实 ESLint：受检目标是夹具包根的根配置文件（内容任意，锚定规则不解析其内容）。
function f_lintAnchor(dir, ruleName, rule, anchorName = 'eslint.config.mjs') {
  const linter = new Linter({ cwd: dir });
  const config = [{
    files: ['**/*.mjs', '**/*.ts'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    plugins: { atb: { rules: { [ruleName]: rule } } },
    rules: { [`atb/${ruleName}`]: ['error'] },
  }];
  return linter.verify('export default [];\n', config, { filename: path.resolve(dir, anchorName) });
}

// 驱动真实 ESLint：lint 夹具内指定文件，返回消息数组（options 透传规则，files 可覆盖）。
function f_verifyFile(dir, ruleName, rule, relFile, options = {}, fileGlobs = ['**/*.js', '**/*.mjs', '**/*.cjs', '**/*.ts']) {
  const linter = new Linter({ cwd: dir });
  const config = [{
    files: fileGlobs,
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    plugins: { atb: { rules: { [ruleName]: rule } } },
    rules: { [`atb/${ruleName}`]: ['error', options] },
  }];
  const filename = path.resolve(dir, relFile);
  return linter.verify(fs.readFileSync(filename, 'utf8'), config, { filename });
}

// 驱动真实 ESLint：JSON parser 接线，lint 夹具 package.json（依赖使用扫描规则运行面）。
function f_lintManifest(dir, ruleName, rule) {
  const linter = new Linter({ cwd: dir });
  const config = [{
    files: ['**/package.json'],
    languageOptions: { parser: packageJsonPlugin.configs.recommended.languageOptions.parser },
    plugins: { atb: { rules: { [ruleName]: rule } } },
    rules: { [`atb/${ruleName}`]: ['error'] },
  }];
  const filename = path.resolve(dir, 'package.json');
  return linter.verify(fs.readFileSync(filename, 'utf8'), config, { filename });
}

// package.json 守护样本：真实读取清单并断言 name 字段（隔离根配置守护行为时排除清单噪声）。
const f_PACKAGE_GUARD = "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport fs from 'node:fs';\ntest('package guard', function testPackageGuardFixture() {\n  const manifest = JSON.parse(fs.readFileSync('package.json', 'utf8'));\n  assert.ok(manifest.name, 'name 字段存在');\n});\n";

/** 场景：TS 输入，入口子路径带 .ts 扩展名且覆盖文件按去扩展名锚 + 约定尾命名——覆盖应被认定。输入：exports './lib/greet.ts'、纯 JS 内容的 greet.ts 与实际调用 greet 的 greet-checks.test.mjs。预期：无报告（当前 base 未去 .ts 尾，红灯）。 */
test('valid：TS 入口的覆盖锚去掉扩展名后命中约定命名', function test_valid_TS入口的覆盖锚去掉扩展名后命中约定命名() {
  const dir = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', type: 'module', exports: { './lib/greet.ts': './lib/greet.ts' } }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/greet.ts': 'export function greet() {\n  return 1;\n}\n',
    'scripts/tests/export/greet-checks.test.mjs': "import { test } from 'node:test';\nimport { greet } from '../../../lib/greet.ts';\n\ntest('greet 被调用', function testCallsGreetTsEntry() {\n  greet();\n});\n",
  });
  try {
    const messages = f_lintAnchor(dir, 'no-missing-exports-tests', missingExportsTests);
    assert.deepEqual(messages, [], '入口名去扩展名应含 TS 扩展集合，greet-checks.test.mjs 应被认定为覆盖');
  } finally { fs.t_unmock(); }
});

/** 场景：TS 输入，覆盖文件采用点分 TS 变体命名（.test.ts）且实际调用入口方法——覆盖应被认定。输入：exports './lib/greet.mjs'、greet-checks.test.ts 实际调用 greet。预期：无报告（当前只认 -tests.mjs 尾，红灯）。 */
test('valid：export 覆盖文件接受 TS 变体命名', function test_valid_export覆盖文件接受TS变体命名() {
  const dir = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', type: 'module', exports: { './lib/greet.mjs': './lib/greet.mjs' } }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/greet.mjs': 'export function greet() {\n  return 1;\n}\n',
    'scripts/tests/export/greet-checks.test.ts': "import { test } from 'node:test';\nimport { greet } from '../../../lib/greet.mjs';\n\ntest('greet 被调用', function testCallsGreetFromTsCover() {\n  greet();\n});\n",
  });
  try {
    const messages = f_lintAnchor(dir, 'no-missing-exports-tests', missingExportsTests);
    assert.deepEqual(messages, [], 'export 分区的点分 TS 变体覆盖文件应被认定');
  } finally { fs.t_unmock(); }
});

/** 场景：TS 输入，bin 分区用例采用点分 TS 变体命名（.test.ts）且真实驱动入口——覆盖应被认定。输入：bin cli→scripts/cli.mjs、cli-run.test.ts 经 spawnSync 驱动入口。预期：无报告（当前只认 -tests.mjs 尾，红灯）。 */
test('valid：bin 分区用例接受 TS 变体命名', function test_valid_bin分区用例接受TS变体命名() {
  const dir = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', bin: { cli: 'scripts/cli.mjs' } }),
    'eslint.config.mjs': 'export default [];\n',
    'scripts/cli.mjs': 'import { i_main } from "./main.mjs";\ni_main();\n',
    'scripts/main.mjs': 'export function i_main() {}\n',
    'scripts/tests/bin/cli-run.test.ts': "import { test } from 'node:test';\nimport { spawnSync } from 'node:child_process';\ntest('cli run', function testCliRunFromTsCase() {\n  spawnSync('node', ['scripts/cli.mjs', '--help']);\n});\n",
  });
  try {
    const messages = f_lintAnchor(dir, 'no-missing-bin-tests', missingBinTests);
    assert.deepEqual(messages, [], 'bin 分区的点分 TS 变体用例应被认定并按驱动证据核对');
  } finally { fs.t_unmock(); }
});

/** 场景：TS 输入，项目根配置为 eslint.config.ts 且无守护测试——配置守护应激活并报告缺失。输入：eslint.config.ts 存在、package-fields.test.mjs 已守护清单。预期：报 missingConfigTestFile（当前锚点不识别 .ts，规则静默失效，红灯）。 */
test('invalid：eslint.config_ts_锚点激活并报告缺失守护', function test_invalid_eslint_config_ts_锚点激活并报告缺失守护() {
  const dir = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', type: 'module' }),
    'eslint.config.ts': 'export default [];\n',
    'scripts/tests/config/package-fields.test.mjs': f_PACKAGE_GUARD,
  });
  try {
    const messages = f_lintAnchor(dir, 'no-missing-config-tests', missingConfigTests, 'eslint.config.ts');
    assert.equal(messages.length, 1, 'eslint.config.ts 项目应报告根配置守护缺失');
    assert.equal(messages[0].messageId, 'missingConfigTestFile', 'messageId 应为 missingConfigTestFile');
    assert.match(messages[0].message, /eslint\.config\.ts/, '报告应指出根配置文件');
  } finally { fs.t_unmock(); }
});

/** 场景：TS 输入，根配置守护测试采用 TS 变体命名（配置主干.后缀.test.ts，后缀段可省）且真实导入根配置并断言关键字段——守护应被认定。输入：eslint.config-rules.test.ts 实际导入 eslint.config.mjs 并断言 rules。预期：无报告（当前只认 .test.mjs 名，红灯）。 */
test('valid：配置守护测试接受 TS 变体命名', function test_valid_配置守护测试接受TS变体命名() {
  const dir = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', type: 'module' }),
    'eslint.config.mjs': 'export default [];\n',
    'scripts/tests/config/package-fields.test.mjs': f_PACKAGE_GUARD,
    'scripts/tests/config/eslint.config-rules.test.ts': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport config from '../../../eslint.config.mjs';\n\ntest('根配置守护', function testRootConfigGuardTsVariant() {\n  assert.ok(config.rules !== undefined, 'rules 关键字段存在');\n});\n",
  });
  try {
    const messages = f_lintAnchor(dir, 'no-missing-config-tests', missingConfigTests);
    assert.deepEqual(messages, [], 'config 分区的 eslint.config-rules.test.ts 应被认定为守护测试');
  } finally { fs.t_unmock(); }
});

/** 场景：TS 输入，导出的唯一消费方是 .ts 文件（显式 .mjs 说明符）——死导出不应误报。输入：lib/util.mjs 导出 i_greet，app/main.ts 导入并使用。预期：无报告（当前消费扫描不含 .ts，红灯）。 */
test('valid：死导出消费方为_ts_文件时计入消费图', function test_valid_死导出消费方为ts文件时计入消费图() {
  const dir = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', type: 'module' }),
    'lib/util.mjs': 'export function i_greet() {\n  return 1;\n}\n',
    'app/main.ts': "import { i_greet } from '../lib/util.mjs';\n\nexport const value = i_greet;\n",
  });
  try {
    const messages = f_verifyFile(dir, 'no-unused-exports', unusedExports, 'lib/util.mjs');
    assert.deepEqual(messages, [], '.ts 文件的导入应计入死导出消费图');
  } finally { fs.t_unmock(); }
});

/** 场景：TS 输入，.ts 消费方按 NodeNext 口径以 .js 说明符引用且同名 .ts 目标存在——消费应计入。输入：lib/util.ts 导出 i_greet，app/main.ts 导入 '../lib/util.js'（util.js 不存在）。预期：无报告（当前解析不到 TS 目标，红灯）。 */
test('valid：js_说明符按_NodeNext_口径补齐_ts_消费', function test_valid_js说明符按NodeNext口径补齐ts消费() {
  const dir = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', type: 'module' }),
    'lib/util.ts': 'export function i_greet() {\n  return 1;\n}\n',
    'app/main.ts': "import { i_greet } from '../lib/util.js';\n\nexport const value = i_greet;\n",
  });
  try {
    const messages = f_verifyFile(dir, 'no-unused-exports', unusedExports, 'lib/util.ts');
    assert.deepEqual(messages, [], '显式 .js 说明符在目标缺失时应补齐同名 .ts 候选');
  } finally { fs.t_unmock(); }
});

/** 场景：TS 输入，运行时依赖只被 .ts 文件导入——不应报未使用依赖。输入：dependencies 声明 ts-dep，src/logic.ts 导入并使用。预期：无报告（当前使用扫描不含 .ts，红灯）。 */
test('valid：运行时依赖被_ts_文件使用时不报未使用', function test_valid_运行时依赖被ts文件使用时不报未使用() {
  const dir = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', dependencies: { 'ts-dep': '1.0.0' } }),
    'src/logic.ts': "import { helper } from 'ts-dep';\n\nexport const value = helper;\n",
  });
  try {
    const messages = f_lintManifest(dir, 'no-unused-runtime-dependencies-in-package', unusedRuntimeDeps);
    assert.deepEqual(messages, [], '.ts 文件的导入应计入依赖使用扫描');
  } finally { fs.t_unmock(); }
});

/** 场景：TS 输入，eslint.config.ts 导入 devDependencies——按开发代码认定放行。输入：devDependencies 声明 dev-tool，eslint.config.ts 导入 dev-tool。预期：无报告（当前开发代码认定不含 .ts 根配置，报 devOnly，红灯）。 */
test('valid：eslint_config_ts_识别为开发代码放行_dev_依赖', function test_valid_eslint_config_ts_识别为开发代码放行dev依赖() {
  const dir = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', devDependencies: { 'dev-tool': '1.0.0' } }),
    'eslint.config.ts': "import plugin from 'dev-tool';\n\nexport default [];\n",
  });
  try {
    const messages = f_verifyFile(dir, 'no-undeclared-dependencies-imports', undeclaredDeps, 'eslint.config.ts');
    assert.deepEqual(messages, [], 'eslint.config.ts 应与 eslint.config.mjs 同口径识别为开发代码');
  } finally { fs.t_unmock(); }
});

/** 场景：TS 输入，依赖环的一条边经无扩展名说明符落到 .ts 目标——依赖环应被检出。输入：src/a.mjs 导入 './b'（仅 b.ts 存在），src/b.ts 导回 './a.mjs'（纯 JS 内容）。预期：报 dependencyCycle（当前解析不到 .ts 目标，环漏检，红灯）。 */
test('invalid：无扩展名说明符解析到_ts_目标后依赖环被检出', function test_invalid_无扩展名说明符解析到ts目标后依赖环被检出() {
  const dir = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', type: 'module' }),
    'src/a.mjs': "import './b';\n\nexport const value = 1;\n",
    'src/b.ts': "import './a.mjs';\n\nexport const other = 2;\n",
  });
  try {
    const messages = f_verifyFile(dir, 'no-import-cycles', importCycles, 'src/a.mjs', {}, ['**/*.mjs', '**/*.ts']);
    assert.equal(messages.length, 1, '经 .ts 目标的依赖环应被检出');
    assert.equal(messages[0].messageId, 'dependencyCycle', 'messageId 应为 dependencyCycle');
    assert.match(messages[0].message, /b\.ts/, '环路展示应包含 .ts 文件');
  } finally { fs.t_unmock(); }
});

/** 场景：TS 输入，bin 分区 TS 变体命名的文件应被识别为测试文件并受入口纪律逐例检查。输入：cli-help-tests.ts 驱动不在 bin 声明内的 scripts/other.mjs。预期：报 undeclaredEntry（bin 分区驱动不在 bin 声明且不在 testDir 内的目标按既有语义报告；当前不识别 TS 变体命名，检查静默失效，红灯）。 */
test('invalid：TS_变体命名测试文件被入口纪律识别', function test_invalid_TS变体命名测试文件被入口纪律识别() {
  const dir = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', bin: { cli: 'scripts/cli.mjs' } }),
    'scripts/tests/bin/cli-help-tests.ts': "import { test } from 'node:test';\nimport { spawnSync } from 'node:child_process';\ntest('cli help', function testCliHelpDrivesOther() {\n  spawnSync('node', ['scripts/other.mjs', '--help']);\n});\n",
  });
  try {
    const messages = f_verifyFile(dir, 'no-undeclared-entry-in-test', entryRule, 'scripts/tests/bin/cli-help-tests.ts', {}, ['**/*.ts']);
    assert.equal(messages.length, 1, 'TS 变体命名的 bin 分区测试应受入口纪律检查');
    assert.equal(messages[0].messageId, 'undeclaredEntry', 'messageId 应为 undeclaredEntry');
  } finally { fs.t_unmock(); }
});

/** 场景：TS 输入，项目根配置为 eslint.config.ts 且 bin 命令无用例——bin 覆盖守护应激活并报告。输入：bin cli→scripts/cli.mjs、入口存在、无任何 bin 用例。预期：报 missingBinTestFile（当前锚点不识别 .ts，红灯）。 */
test('invalid：eslint_config_ts_锚点激活_bin_守护', function test_invalid_eslint_config_ts_锚点激活bin守护() {
  const dir = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', bin: { cli: 'scripts/cli.mjs' } }),
    'scripts/cli.mjs': 'import { i_main } from "./main.mjs";\ni_main();\n',
    'scripts/main.mjs': 'export function i_main() {}\n',
    'eslint.config.ts': 'export default [];\n',
  });
  try {
    const messages = f_lintAnchor(dir, 'no-missing-bin-tests', missingBinTests, 'eslint.config.ts');
    assert.equal(messages.length, 1, 'eslint.config.ts 项目应报告 bin 覆盖缺失');
    assert.equal(messages[0].messageId, 'missingBinTestFile', 'messageId 应为 missingBinTestFile');
  } finally { fs.t_unmock(); }
});

/** 场景：TS 输入，配置工厂对根配置规则块的接线应覆盖 eslint.config.ts。输入：createConfig() 产出。预期：根配置块 files 含 eslint.config.ts（当前仅 eslint.config.mjs，红灯）。 */
test('invalid：工厂根配置规则块接线_eslint_config_ts', function test_invalid_工厂根配置规则块接线eslint_config_ts() {
  const config = createConfig();
  const anchorBlock = config.find((entry) => entry.rules && entry.rules['atb/no-missing-bin-tests']);
  assert.ok(anchorBlock, '工厂应存在根配置规则块');
  assert.ok(anchorBlock.files.includes('eslint.config.ts'), '根配置规则块应覆盖 eslint.config.ts');
});
