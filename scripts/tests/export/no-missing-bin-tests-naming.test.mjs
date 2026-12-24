// no-missing-bin-tests 统一命名校验用例（REQ-20261214-003 定名，BUG-20261224-002 翻转判定方向）：
// bin 分区递归命名扫描、旧命名形态（-test.、-tests. 连字符形态）测试文件逐个报告相对路径、
// 点分命名（含错误前缀与无后缀段）一律放行不再核前缀、bin 覆盖前缀锚取清单命令名（命令名点分
// 用例计入覆盖）、清单无 bin 时分区内旧形态测试文件仍判错名。夹具全部落入 lite-fs 内存卷，经
// 真实 Linter.verify 执行，每例独立项目路径并在 finally 复位内存卷；静态分析不执行受检命令。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'litenvi-node/lite-fs.mjs';
import path from 'node:path';
import { Linter } from 'eslint';
import { i_createFixture } from '../lint-fixture.mjs';
import missingBinTests from 'atb-eslint-plugin/rules/no-missing-bin-tests.mjs';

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

/** 场景：bin 分区根目录与子目录各有一个旧命名形态错名测试文件（-tests. 连字符复数；合规点分覆盖用例在位）——每个旧形态文件独立报告命名诊断，诊断含各自相对仓库根的相对路径。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：根分区与子目录错名文件逐个报告', async function test_invalid_根分区与子目录错名文件逐个报告() {
  const dir = f_fixture({
    'scripts/tests/bin/cli-help.test.mjs': f_DIRECT_DRIVE,
    'scripts/tests/bin/legacy-tests.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\ntest('legacy', function testLegacyMention() {\n  assert.ok(true, '旧命名遗留文件');\n});\n",
    'scripts/tests/bin/nested/old-form-tests.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\ntest('old form', function testOldFormMention() {\n  assert.ok(true, '子目录旧命名文件');\n});\n",
  });
  try {
    const messages = await f_lint(dir);
    assert.equal(messages.length, 2, '两个旧形态错名文件应各一条命名诊断');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/bin/legacy-tests.mjs')), '根分区旧形态文件诊断应含其相对路径');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/bin/nested/old-form-tests.mjs')), '子目录旧形态文件诊断应含其相对路径');
    assert.ok(!messages.some((message) => message.messageId === 'missingBinTestFile'), 'cli 已有点分覆盖用例实际驱动入口，不应报缺用例');
  } finally { fs.t_unmock(); }
});

/** 场景：子目录旧形态文件改为合规点分名称后——该文件的命名诊断消失，合规点分命名文件实际驱动入口，cli 不再有任何报告。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：子目录文件改合规名后命名诊断消失', async function test_invalid_子目录文件改合规名后命名诊断消失() {
  const dir = f_fixture({
    'scripts/tests/bin/cli-help.test.mjs': f_DIRECT_DRIVE,
    'scripts/tests/bin/legacy-tests.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\ntest('legacy', function testLegacyMention() {\n  assert.ok(true, '旧命名遗留文件');\n});\n",
    'scripts/tests/bin/nested/cli-run.test.mjs': f_DIRECT_DRIVE,
  });
  try {
    const messages = await f_lint(dir);
    assert.equal(messages.length, 1, '改合规名后应只剩根分区旧形态文件一条命名诊断');
    assert.ok(messages[0].message.includes('scripts/tests/bin/legacy-tests.mjs'), '剩余命名诊断应指向未改名的旧形态文件');
    assert.ok(!messages.some((message) => message.messageId === 'missingBinTestFile'), 'cli 已有合规命名且实际驱动入口的用例，不应再报缺用例');
  } finally { fs.t_unmock(); }
});

/** 场景：旧命名形态（-test. 连字符单数与 -tests. 连字符复数）各一个文件、点分形态（含错误前缀与无后缀段）放行（合规点分覆盖用例在位）——只对旧连字符形态判错名并各自报告相对路径，点分文件不再核前缀与后缀段。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：错误前缀与空后缀与旧命名判错名', async function test_invalid_错误前缀与空后缀与旧命名判错名() {
  const dir = f_fixture({
    'scripts/tests/bin/cli-help.test.mjs': f_DIRECT_DRIVE,
    'scripts/tests/bin/deploy-help.test.mjs': f_DIRECT_DRIVE,
    'scripts/tests/bin/cli.test.mjs': f_DIRECT_DRIVE,
    'scripts/tests/bin/deploy-help-test.mjs': f_DIRECT_DRIVE,
    'scripts/tests/bin/cli-test.mjs': f_DIRECT_DRIVE,
    'scripts/tests/bin/cli-check-tests.mjs': f_DIRECT_DRIVE,
  });
  try {
    const messages = await f_lint(dir);
    // 预期 1：只对三个旧连字符形态文件各报一条命名诊断
    assert.equal(messages.length, 3, '三个旧形态错名文件应各一条命名诊断');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/bin/deploy-help-test.mjs')), '旧连字符单数文件诊断应含其相对路径');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/bin/cli-test.mjs')), '旧连字符单数文件诊断应含其相对路径');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/bin/cli-check-tests.mjs')), '旧连字符复数文件诊断应含其相对路径');
    // 预期 2：点分形态（含错误前缀 deploy-help.test.mjs 与无后缀段 cli.test.mjs）放行
    assert.ok(!messages.some((message) => message.message.includes('deploy-help.test.mjs') && !message.message.includes('deploy-help-test.mjs')), '错误前缀点分文件不应判错名');
    assert.ok(!messages.some((message) => message.message.includes('scripts/tests/bin/cli.test.mjs')), '无后缀段点分文件不应判错名');
    assert.ok(!messages.some((message) => message.messageId === 'missingBinTestFile'), 'cli 已有合规命名且实际驱动入口的用例，不应再报缺用例');
  } finally { fs.t_unmock(); }
});

/** 场景：清单为 "atb": "./bin/cli.mjs"——按命令名前缀命名的点分用例 atb-help.test.mjs 被接受且按声明命令名启动计入覆盖；点分形态一律放行（BUG-20261224-002），按入口文件名命名的点分文件 cli-help.test.mjs 不再判错名。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：按命令名接受并拒绝入口名前缀', async function test_invalid_按命令名接受并拒绝入口名前缀() {
  const dir = f_fixture({
    'package.json': JSON.stringify({ name: 'fixture', bin: { atb: './bin/cli.mjs' } }),
    'bin/cli.mjs': 'export const i_cli = 1;\n',
    'scripts/tests/bin/atb-help.test.mjs': "import { test } from 'node:test';\nimport { spawnSync } from 'node:child_process';\ntest('atb help via command name', function testAtbCommandLaunch() {\n  spawnSync('atb', ['--help']);\n});\n",
    'scripts/tests/bin/cli-help.test.mjs': f_DIRECT_DRIVE,
  });
  try {
    const messages = await f_lint(dir);
    // 预期 1：点分形态一律放行，入口名前缀文件不再判错名
    assert.equal(messages.length, 0, `点分形态文件不应有任何命名诊断，实得：${JSON.stringify(messages.map((message) => message.messageId))}`);
    // 预期 2：atb 命令已由命令名点分用例按声明命令名启动覆盖，不应报缺用例
    assert.ok(!messages.some((message) => message.messageId === 'missingBinTestFile'), 'atb 命令已由合规用例按声明命令名启动覆盖，不应报缺用例');
  } finally { fs.t_unmock(); }
});

/** 场景：清单未声明 bin——bin 分区内遗留的测试文件前缀无对应目标，仍判错名并报告相对路径。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：清单无_bin_时分区内测试文件判错名', async function test_invalid_清单无_bin_时分区内测试文件判错名() {
  const dir = f_fixture({
    'package.json': JSON.stringify({ name: 'fixture', type: 'module' }),
    'scripts/tests/bin/stale-tests.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\ntest('stale', function testStaleMention() {\n  assert.ok(true, '清单已无 bin 命令');\n});\n",
  });
  try {
    const messages = await f_lint(dir);
    assert.equal(messages.length, 1, '无目标时错名测试文件仍应报告');
    assert.ok(messages[0].message.includes('scripts/tests/bin/stale-tests.mjs'), '命名诊断应含其相对路径');
  } finally { fs.t_unmock(); }
});
