// bin 命令覆盖守护规则用例：从真实清单 bin 字段枚举命令，逐命令核对 testDir 的 bin 分区内
// 命名匹配且实际调用其入口的测试用例。统一命名以 .test.mjs 结尾、后缀段可省，前缀锚取清单
// 命令名（不再是入口文件名；BUG-20261224-002 翻转 REQ-20261214-003 旧约定，旧 -test. 与
// -tests. 连字符形态判错名并逐文件报告相对路径）。
// 夹具全部落入 lite-fs 内存卷，经真实 Linter.verify 执行，每例独立项目路径并复位内存卷。
// 覆盖：直接驱动与 helper 驱动放行、共用入口一次覆盖、string bin 形态、未声明 bin 与入口
// 缺失不设要求、缺用例/只读清单/调用其他命令/旧形态命名不计覆盖报告、
// 静态分析失败明确报错、绝对路径 fail-loud，以及 no-undeclared-entry-in-test 与
// no-test-case-imports-in-test 对 -tests.mjs 的识别。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'litenvi-node/lite-fs.mjs';
import path from 'node:path';
import { Linter } from 'eslint';
import { i_createFixture } from '../lint-fixture.mjs';
import missingBinTests from 'atb-eslint-plugin/rules/no-missing-bin-tests.mjs';
import entryRule from 'atb-eslint-plugin/rules/no-undeclared-entry-in-test.mjs';
import testCaseImports from 'atb-eslint-plugin/rules/no-test-case-imports-in-test.mjs';

// 驱动真实 ESLint：受检目标是包根 eslint.config.mjs（内容任意，规则不解析其内容）。
async function f_lint(dir, options = {}, filePath = 'eslint.config.mjs') {
  const linter = new Linter({ cwd: dir });
  const config = [{
    files: ['**/*.mjs'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    plugins: { atb: { rules: { 'no-missing-bin-tests': missingBinTests } } },
    rules: { 'atb/no-missing-bin-tests': ['error', options] },
  }];
  const messages = linter.verify('export default [];\n', config, { filename: path.resolve(dir, filePath) });
  return messages;
}

// 真实 ESLint 执行入口规则与测试互导规则：lint 夹具内指定文件，返回消息数组（options 透传规则）。
async function f_verify(dir, ruleName, rule, relFile, options = {}) {
  const linter = new Linter({ cwd: dir });
  const config = [{
    files: ['**/*.js', '**/*.mjs', '**/*.cjs'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    plugins: { atb: { rules: { [ruleName]: rule } } },
    rules: { [`atb/${ruleName}`]: ['error', { testDir: 'scripts/tests', ...options }] },
  }];
  const messages = linter.verify(fs.readFileSync(path.join(dir, relFile), 'utf8'), config, { filename: path.resolve(dir, relFile) });
  return messages;
}

// bin 测试样本：spawnSync 直接驱动入口；清单 bin 声明以对象形态给出（cli → scripts/cli.mjs）。
function f_fixture(files) {
  const defaults = {
    'package.json': JSON.stringify({ name: 'fixture', bin: { cli: 'scripts/cli.mjs' } }),
    'eslint.config.mjs': 'export default [];\n',
    'scripts/cli.mjs': 'import { i_main } from "./main.mjs";\ni_main();\n',
    'scripts/main.mjs': 'export function i_main() {}\n',
  };
  return i_createFixture({ ...defaults, ...files });
}

const f_DIRECT_DRIVE = "import { test } from 'node:test';\nimport { spawnSync } from 'node:child_process';\ntest('cli help', function testCliHelpDirect() {\n  spawnSync('node', ['scripts/cli.mjs', '--help']);\n});\n";

/** 场景：每个 bin 命令都有统一命名（以 .test.mjs 结尾、后缀段可省）且实际调用其入口的用例——放行。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：每个 bin 命令都有实际调用用例放行', async function test_valid_每个_bin_命令都有实际调用用例放行() {
  const dir = f_fixture({
    'package.json': JSON.stringify({ name: 'fixture', bin: { cli: 'scripts/cli.mjs', deploy: 'scripts/deploy.mjs' } }),
    'scripts/deploy.mjs': 'export const i_deploy = 1;\n',
    'scripts/tests/bin/cli-run.test.mjs': f_DIRECT_DRIVE,
    'scripts/tests/bin/deploy-run.test.mjs': "import { test } from 'node:test';\nimport { spawnSync } from 'node:child_process';\ntest('deploy run', function testDeployRunDirect() {\n  spawnSync('node', ['scripts/deploy.mjs']);\n});\n",
  });
  try {
    const messages = await f_lint(dir);
    assert.deepEqual(messages, [], '两个命令都有实际调用用例应放行');
  } finally { fs.t_unmock(); }
});

/** 场景：用例经实际调用的 helper 驱动入口——与直接调用等价，放行。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：经实际调用的_helper_驱动入口放行', async function test_valid_经实际调用的_helper_驱动入口放行() {
  const dir = f_fixture({
    'scripts/tests/bin/helpers/run-entry.mjs': "import { spawnSync } from 'node:child_process';\nexport function runEntry(entry, args) {\n  spawnSync('node', [entry, ...args]);\n}\n",
    'scripts/tests/bin/cli-run.test.mjs': "import { test } from 'node:test';\nimport { runEntry } from './helpers/run-entry.mjs';\ntest('cli run via helper', function testCliRunViaHelper() {\n  runEntry('scripts/cli.mjs', ['--help']);\n});\n",
  });
  try {
    const messages = await f_lint(dir);
    assert.deepEqual(messages, [], 'helper 链实际驱动入口应放行');
  } finally { fs.t_unmock(); }
});

/** 场景：多个命令共用同一入口文件——同一批按命令名命名（atb-<后缀>.test.mjs）且实际驱动该入口的用例同时覆盖全部命令。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：多个命令共用同一入口由同一批用例覆盖', async function test_valid_多个命令共用同一入口由同一批用例覆盖() {
  const dir = f_fixture({
    'package.json': JSON.stringify({ name: 'fixture', bin: { atb: 'scripts/atb.mjs', 'atb-dev': 'scripts/atb.mjs' } }),
    'scripts/atb.mjs': 'export const i_atb = 1;\n',
    'scripts/tests/bin/atb-run.test.mjs': "import { test } from 'node:test';\nimport { spawnSync } from 'node:child_process';\ntest('atb run', function testAtbRunShared() {\n  spawnSync('node', ['scripts/atb.mjs']);\n});\n",
  });
  try {
    const messages = await f_lint(dir);
    assert.deepEqual(messages, [], '共用入口的命令都应被同一批用例覆盖');
  } finally { fs.t_unmock(); }
});

/** 场景：bin 为字符串形态——命令名按包名短名认定，覆盖文件按命令名命名（fixture-pkg-<后缀>.test.mjs）。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：string_bin_形态按包名认定命令', async function test_valid_string_bin_形态按包名认定命令() {
  const dir = f_fixture({
    'package.json': JSON.stringify({ name: 'fixture-pkg', bin: 'scripts/cli.mjs' }),
    'scripts/tests/bin/fixture-pkg-run.test.mjs': f_DIRECT_DRIVE,
  });
  try {
    const messages = await f_lint(dir);
    assert.deepEqual(messages, [], '字符串 bin 形态应按入口文件命名认定覆盖并放行');
  } finally { fs.t_unmock(); }
});

/** 场景：清单未声明 bin——没有命令要求，不报。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：未声明_bin_的清单不报', async function test_valid_未声明_bin_的清单不报() {
  const dir = f_fixture({
    'package.json': JSON.stringify({ name: 'fixture', type: 'module' }),
  });
  try {
    const messages = await f_lint(dir);
    assert.deepEqual(messages, [], '未声明 bin 不应有覆盖要求');
  } finally { fs.t_unmock(); }
});

/** 场景：bin 指向的入口文件在仓库中不存在——存在才要求，不报（入口缺失属清单错误）。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：入口文件缺失的命令不设要求', async function test_valid_入口文件缺失的命令不设要求() {
  const dir = f_fixture({
    'package.json': JSON.stringify({ name: 'fixture', bin: { cli: 'scripts/gone.mjs' } }),
  });
  try {
    const messages = await f_lint(dir);
    assert.deepEqual(messages, [], '入口文件缺失不应要求覆盖用例');
  } finally { fs.t_unmock(); }
});

/** 场景：锚点外文件不受检——规则只挂在包根 eslint.config.mjs 上。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：锚点外文件不受检', async function test_valid_锚点外文件不受检() {
  const dir = f_fixture({ 'src/flow.mjs': 'export const f_flow = 1;\n' });
  try {
    const messages = await f_lint(dir, {}, 'src/flow.mjs');
    assert.deepEqual(messages, [], '非锚点文件不应受检');
  } finally { fs.t_unmock(); }
});

/** 场景：testDir 定制——候选用例按定制目录的 bin 分区定位，默认目录找不到时照常报告。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：testDir_定制候选目录', async function test_valid_testDir_定制候选目录() {
  const dir = f_fixture({
    'tests/bin/cli-help.test.mjs': f_DIRECT_DRIVE,
  });
  try {
    const messages = await f_lint(dir, { testDir: 'tests' });
    assert.deepEqual(messages, [], '定制 testDir 的 bin 分区应可定位用例');
    const fallback = await f_lint(dir);
    assert.equal(fallback.length, 1, '默认 testDir 找不到用例应报告');
    assert.equal(fallback[0].messageId, 'missingBinTestFile', '默认目录缺用例应报 missingBinTestFile');
  } finally { fs.t_unmock(); }
});

/** 场景：多个 bin 命令仅部分有用例——诊断指出缺少用例的命令名及其入口文件。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：缺少用例的命令被点名', async function test_invalid_缺少用例的命令被点名() {
  const dir = f_fixture({
    'package.json': JSON.stringify({ name: 'fixture', bin: { cli: 'scripts/cli.mjs', deploy: 'scripts/deploy.mjs' } }),
    'scripts/deploy.mjs': 'export const i_deploy = 1;\n',
    'scripts/tests/bin/cli-run.test.mjs': f_DIRECT_DRIVE,
  });
  try {
    const messages = await f_lint(dir);
    assert.equal(messages.length, 1, '应恰好一条报告');
    assert.equal(messages[0].messageId, 'missingBinTestFile', 'messageId 应为 missingBinTestFile');
    assert.match(messages[0].message, /deploy/, '报告应指出缺少用例的命令名');
    assert.match(messages[0].message, /scripts\/deploy\.mjs/, '报告应指出命令的入口文件');
  } finally { fs.t_unmock(); }
});

/** 场景：命名匹配的用例只读取清单、提到命令名——没有实际驱动入口，报告。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：只读清单或提到命令名不算覆盖', async function test_invalid_只读清单或提到命令名不算覆盖() {
  const dir = f_fixture({
    'scripts/tests/bin/cli-check.test.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport fs from 'node:fs';\ntest('cli 已声明', function testCliMentionOnly() {\n  const manifest = JSON.parse(fs.readFileSync('package.json', 'utf8'));\n  assert.ok(manifest.bin.cli, 'cli 已声明');\n});\n",
  });
  try {
    const messages = await f_lint(dir);
    assert.equal(messages.length, 1, '应恰好一条报告');
    assert.equal(messages[0].messageId, 'binTestNoDrive', 'messageId 应为 binTestNoDrive');
    assert.match(messages[0].message, /cli/, '报告应指出命令名');
    assert.match(messages[0].message, /scripts\/cli\.mjs/, '报告应指出入口文件');
  } finally { fs.t_unmock(); }
});

/** 场景：命名匹配的用例驱动其他命令的入口——对被命名命令不算覆盖，另一命令缺命名文件也报。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：调用其他命令不算覆盖', async function test_invalid_调用其他命令不算覆盖() {
  const dir = f_fixture({
    'package.json': JSON.stringify({ name: 'fixture', bin: { cli: 'scripts/cli.mjs', deploy: 'scripts/deploy.mjs' } }),
    'scripts/deploy.mjs': 'export const i_deploy = 1;\n',
    'scripts/tests/bin/cli-run.test.mjs': "import { test } from 'node:test';\nimport { spawnSync } from 'node:child_process';\ntest('drives deploy', function testCliFileDrivesDeploy() {\n  spawnSync('node', ['scripts/deploy.mjs']);\n});\n",
  });
  try {
    const messages = await f_lint(dir);
    assert.equal(messages.length, 2, 'cli 缺覆盖与 deploy 缺用例应各报一条');
    assert.deepEqual(messages.map(item => item.messageId).sort(), ['binTestNoDrive', 'missingBinTestFile'], 'messageId 应为 binTestNoDrive 与 missingBinTestFile');
    assert.match(messages.find(item => item.messageId === 'binTestNoDrive').message, /\bcli\b/, '驱动了其他入口的命令应被点名');
  } finally { fs.t_unmock(); }
});

/** 场景：用例实际驱动入口但文件名为旧命名（-tests. 形态）——错名文件不计入覆盖：逐文件命名诊断附相对路径，命令仍按缺用例报告。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：文件名不匹配入口不计入覆盖', async function test_invalid_文件名不匹配入口不计入覆盖() {
  const dir = f_fixture({
    'scripts/tests/bin/entry-checks-tests.mjs': f_DIRECT_DRIVE,
  });
  try {
    const messages = await f_lint(dir);
    assert.equal(messages.length, 2, '错名文件诊断与缺用例报告应各一条');
    const naming = messages.find((message) => message.message.includes('scripts/tests/bin/entry-checks-tests.mjs'));
    assert.ok(naming, '错名文件应有包含相对路径的命名诊断');
    const missing = messages.find((message) => message.messageId === 'missingBinTestFile');
    assert.ok(missing, 'cli 命令仍应按缺用例报告');
    assert.match(missing.message, /\bcli\b/, '缺用例报告应指出命令名');
  } finally { fs.t_unmock(); }
});

/** 场景：文件名缺后缀段（<命令名>-tests.mjs 旧命名）——判错名：命名诊断附相对路径，命令仍按缺用例报告。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：命名缺后缀段不计入覆盖', async function test_invalid_命名缺后缀段不计入覆盖() {
  const dir = f_fixture({
    'scripts/tests/bin/cli-tests.mjs': f_DIRECT_DRIVE,
  });
  try {
    const messages = await f_lint(dir);
    assert.equal(messages.length, 2, '错名文件诊断与缺用例报告应各一条');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/bin/cli-tests.mjs')), '错名文件应有包含相对路径的命名诊断');
    assert.ok(messages.some((message) => message.messageId === 'missingBinTestFile'), 'cli 命令仍应按缺用例报告');
  } finally { fs.t_unmock(); }
});

/** 场景：统一命名（以 .test.mjs 结尾、后缀段可省）的用例静态分析失败（解析失败）——明确报错且不计入覆盖。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：候选静态分析失败明确报错', async function test_invalid_候选静态分析失败明确报错() {
  const dir = f_fixture({
    'scripts/tests/bin/cli-broken.test.mjs': "import { test } from 'node:test';\ntest('broken', function testCliBroken() {\n  const = 1;\n});\n",
  });
  try {
    const messages = await f_lint(dir);
    assert.equal(messages.length, 1, '应恰好一条报告');
    assert.equal(messages[0].messageId, 'binTestAnalysisFailed', 'messageId 应为 binTestAnalysisFailed');
    assert.match(messages[0].message, /cli-broken\.test\.mjs/, '报告应指出无法分析的用例文件');
  } finally { fs.t_unmock(); }
});

/** 场景：绝对路径 testDir 传入即抛（fail-loud，家族口径）。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：绝对路径_testDir_抛错', async function test_invalid_绝对路径_testDir_抛错() {
  const dir = f_fixture({});
  try {
    await assert.rejects(
      () => f_lint(dir, { testDir: '/absolute/tests' }),
      /相对仓库根的相对路径/,
      '绝对 testDir 应抛错',
    );
  } finally { fs.t_unmock(); }
});

/** 场景：ESLint 识别新命名——bin 分区的 <入口名>-<后缀>-tests.mjs 无入口驱动时被逐例检出。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：新命名_bin_测试无入口被逐例检出', async function test_invalid_新命名_bin_测试无入口被逐例检出() {
  const dir = f_fixture({
    'scripts/tests/bin/cli-help-tests.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\ntest('cli help 文案', function testCliHelpMention() {\n  assert.ok('cli help'.length > 0, '提到命令名但没有调用入口');\n});\n",
  });
  try {
    const messages = await f_verify(dir, 'no-undeclared-entry-in-test', entryRule, 'scripts/tests/bin/cli-help-tests.mjs');
    assert.equal(messages.length, 1, '新命名文件应被识别为 bin 分区测试并逐例检查');
    assert.equal(messages[0].messageId, 'missingBinEntry', 'messageId 应为 missingBinEntry');
  } finally { fs.t_unmock(); }
});

/** 场景：非约定命名的文件不是测试文件——同内容不触发逐例入口检查（识别依赖命名约定）。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：非约定命名文件不受逐例检查', async function test_valid_非约定命名文件不受逐例检查() {
  const dir = f_fixture({
    'scripts/tests/bin/cli-help.spec.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\ntest('cli help 文案', function testCliHelpMention() {\n  assert.ok('cli help'.length > 0, '提到命令名但没有调用入口');\n});\n",
  });
  try {
    const messages = await f_verify(dir, 'no-undeclared-entry-in-test', entryRule, 'scripts/tests/bin/cli-help.spec.mjs');
    assert.deepEqual(messages, [], '非 .test.[cm]?js 与 -tests.mjs 命名不应按测试文件检查');
  } finally { fs.t_unmock(); }
});

/** 场景：测试之间互导新命名的测试文件被禁——-tests.mjs 与 .test.* 同属测试文件。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：测试互导新命名测试文件被禁', async function test_invalid_测试互导新命名测试文件被禁() {
  const dir = f_fixture({
    'package.json': JSON.stringify({ name: 'fixture', type: 'module' }),
    'scripts/tests/bin/one-tests.mjs': "import { i_value } from './other-tests.mjs';\nexport const t_use = i_value;\n",
    'scripts/tests/bin/other-tests.mjs': "export const i_value = 1;\n",
  });
  try {
    const messages = await f_verify(dir, 'no-test-case-imports-in-test', testCaseImports, 'scripts/tests/bin/one-tests.mjs');
    assert.equal(messages.length, 1, '导入 -tests.mjs 测试文件应报告');
    assert.equal(messages[0].messageId, 'testFileDependency', 'messageId 应为 testFileDependency');
  } finally { fs.t_unmock(); }
});
