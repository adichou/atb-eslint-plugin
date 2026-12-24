// 测试三分区入口模型用例：分区判定、manifest 事实源（bin/exports 面）与 spawn/import 驱动
// 包根清单、目标文件与 helper 均由 lite-fs 内存卷装配，经真实 Linter.verify 执行规则。
// 每例使用独立项目路径并复位内存卷。覆盖：bin 分区（bin 目标放行 / 非 bin
// 报 / 基建互驱放行 / 不可解析报）、export 分区（面内放行 / 面外报 / 基建互导放行 / 裸包
// 放行）、ui 分区（startup 前缀匹配放行 / 不符报 / enabled=false 不设区）、分区外兜底、
// 基建文件不受分区约束、uiTest 自洽（缺 startup 报 / startup 非 bin 报）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'litenvi-node/lite-fs.mjs';
import path from 'node:path';
import { Linter } from 'eslint';
import { i_createFixture } from '../lint-fixture.mjs';
import entryRule from 'atb-eslint-plugin/rules/no-undeclared-entry-in-test.mjs';

// 夹具：files 相对路径 → 内容；返回夹具根。manifest 声明 bin（fixture-cli → src/cli.mjs）
// 与 exports（'.' → src/api.mjs）；src/internal.mjs 是面外实现文件。
function f_fixture(files) {
  const defaults = {
    'package.json': JSON.stringify({
      name: 'fixture',
      bin: { 'fixture-cli': 'src/cli.mjs' },
      exports: { '.': './src/api.mjs' },
    }),
    'src/cli.mjs': 'export const i_run = 1;\n',
    'src/api.mjs': 'export const api = 1;\n',
    'src/internal.mjs': 'export const i_hidden = 1;\n',
    'scripts/tests/helper.mjs': 'export const t_helper = 1;\n',
  };
  return i_createFixture({ ...defaults, ...files });
}

// 真实 ESLint 执行：lint 夹具内指定文件，返回消息数组（options 透传规则）。
async function f_verify(dir, relFile, options = {}) {
  const linter = new Linter({ cwd: dir });
  const config = [{
    files: ['**/*.js', '**/*.mjs', '**/*.cjs'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    plugins: { atb: { rules: { 'no-undeclared-entry-in-test': entryRule } } },
    rules: { 'atb/no-undeclared-entry-in-test': ['error', { testDir: 'scripts/tests', ...options }] },
  }];
  const messages = linter.verify(fs.readFileSync(path.join(dir, relFile), 'utf8'), config, { filename: path.resolve(dir, relFile) });
  return messages;
}

const UI = { uiTest: { startup: 'src/cli.mjs serve' } };

/** 场景：bin 分区——驱动 bin 声明块目标放行；testDir 内基建互驱放行。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：bin 分区 bin 目标与基建互驱放行', async function test_valid_bin_分区_bin_目标与基建互驱放行() {
  const dir = f_fixture({
    'scripts/tests/bin/cmd.test.mjs': "import cp from 'node:child_process';\nconst c1 = cp.spawn('node', ['src/cli.mjs', 'serve']);\nconst c2 = cp.spawn('node', ['scripts/tests/helper.mjs']);\nexport const t_x = [c1, c2];\n",
  });
  try {
    assert.deepEqual(await f_verify(dir, 'scripts/tests/bin/cmd.test.mjs', UI), [], 'bin 目标与 testDir 互驱应放行');
  } finally { fs.t_unmock(); }
});

/** 场景：bin 分区——驱动非 bin 声明的实现文件报告。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：bin 分区非 bin 目标报告', async function test_invalid_bin_分区非_bin_目标报告() {
  const dir = f_fixture({
    'scripts/tests/bin/cmd.test.mjs': "import cp from 'node:child_process'; const c = cp.spawn('node', ['src/internal.mjs']);\nexport const t_x = c;\n",
  });
  try {
    const messages = await f_verify(dir, 'scripts/tests/bin/cmd.test.mjs', UI);
    assert.equal(messages.length, 1, "invalid：bin 分区非 bin 目标报告：messages.length");
    assert.equal(messages[0].messageId, 'undeclaredEntry', "invalid：bin 分区非 bin 目标报告：messages[0].messageId");
    assert.match(messages[0].message, /bin 声明块/, "invalid：bin 分区非 bin 目标报告：messages[0].message");
  } finally { fs.t_unmock(); }
});

/** 场景：export 分区——import 声明面文件放行；testDir 基建互导与裸包放行。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：export 分区面内与互导放行', async function test_valid_export_分区面内与互导放行() {
  const dir = f_fixture({
    'scripts/tests/export/api.test.mjs': "import { api } from '../../../src/api.mjs';\nimport { t_helper } from '../helper.mjs';\nimport path from 'node:path';\nexport const t_x = [api, t_helper, path];\n",
  });
  try {
    assert.deepEqual(await f_verify(dir, 'scripts/tests/export/api.test.mjs', UI), [], '面内 / 基建 / 裸包应放行');
  } finally { fs.t_unmock(); }
});

/** 场景：export 分区——import 面外生产文件报告（声明面外无入口可测）。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：export 分区面外 import 报告', async function test_invalid_export_分区面外_import_报告() {
  const dir = f_fixture({
    'scripts/tests/export/api.test.mjs': "import { i_hidden } from '../../../src/internal.mjs';\nexport const t_x = i_hidden;\n",
  });
  try {
    const messages = await f_verify(dir, 'scripts/tests/export/api.test.mjs', UI);
    assert.equal(messages.length, 1, "invalid：export 分区面外 import 报告：messages.length");
    assert.equal(messages[0].messageId, 'importOffExportFace', "invalid：export 分区面外 import 报告：messages[0].messageId");
    assert.match(messages[0].message, /internal\.mjs/, "invalid：export 分区面外 import 报告：messages[0].message");
  } finally { fs.t_unmock(); }
});

/** 场景：ui 分区——驱动以 startup 声明（入口文件 + 参数）为前缀放行；不符报告。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
test('ui 分区驱动匹配', async function test_ui_分区驱动匹配() {
  const dir = f_fixture({
    'scripts/tests/ui/page-ok.test.mjs': "import cp from 'node:child_process'; import { chromium } from 'playwright'; const c = cp.spawn('node', ['src/cli.mjs', 'serve']); const browser = await chromium.launch(); const page = await browser.newPage(); await page.goto('http://127.0.0.1:8888/');\nexport const t_x = c;\n",
    'scripts/tests/ui/page-bad.test.mjs': "import cp from 'node:child_process'; const c = cp.spawn('node', ['src/internal.mjs', 'serve']);\nexport const t_x = c;\n",
  });
  try {
    assert.deepEqual(await f_verify(dir, 'scripts/tests/ui/page-ok.test.mjs', UI), [], 'startup 前缀匹配应放行');
    const messages = await f_verify(dir, 'scripts/tests/ui/page-bad.test.mjs', UI);
    assert.equal(messages.length, 1, "ui 分区驱动匹配：messages.length");
    assert.equal(messages[0].messageId, 'driveOffStartup', "ui 分区驱动匹配：messages[0].messageId");
  } finally { fs.t_unmock(); }
});

/** 场景：分区外兜底——不在 bin/export/ui 的测试文件报告；基建文件不受分区约束。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
test('分区外与基建豁免', async function test_分区外与基建豁免() {
  const dir = f_fixture({
    'scripts/tests/tasks/legacy.test.mjs': 'export const t_x = 1;\n',
    'scripts/tests/world.mjs': 'export const t_world = 1;\n',
  });
  try {
    const messages = await f_verify(dir, 'scripts/tests/tasks/legacy.test.mjs', UI);
    assert.equal(messages.length, 1, "分区外与基建豁免：messages.length");
    assert.equal(messages[0].messageId, 'testOutsidePartitions', "分区外与基建豁免：messages[0].messageId");
    assert.deepEqual(await f_verify(dir, 'scripts/tests/world.mjs', UI), [], '非 .test 基建文件不受分区约束');
  } finally { fs.t_unmock(); }
});

/** 场景：uiTest 自洽——启用但缺 startup 报配置错；startup 入口不在 bin 声明块报告。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
test('uiTest 自洽校验', async function test_uiTest_自洽校验() {
  const dir = f_fixture({
    'scripts/tests/bin/cmd.test.mjs': 'export const t_x = 1;\n',
  });
  try {
    const missing = await f_verify(dir, 'scripts/tests/bin/cmd.test.mjs', { uiTest: {} });
    assert.equal(missing.length, 1, "uiTest 自洽校验：missing.length");
    assert.equal(missing[0].messageId, 'configStartupMissing', "uiTest 自洽校验：missing[0].messageId");
    const offBin = await f_verify(dir, 'scripts/tests/bin/cmd.test.mjs', { uiTest: { startup: 'src/internal.mjs serve' } });
    assert.equal(offBin.length, 1, "uiTest 自洽校验：offBin.length");
    assert.equal(offBin[0].messageId, 'startupOffBin', "uiTest 自洽校验：offBin[0].messageId");
  } finally { fs.t_unmock(); }
});

/** 场景：uiTest.enabled=false——ui 分区不设区，ui/ 下测试按分区外报告。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
test('uiTest 关闭时 ui 分区不设', async function test_uiTest_关闭时_ui_分区不设() {
  const dir = f_fixture({
    'scripts/tests/ui/page.test.mjs': 'export const t_x = 1;\n',
  });
  try {
    const messages = await f_verify(dir, 'scripts/tests/ui/page.test.mjs', { uiTest: { enabled: false } });
    assert.equal(messages.length, 1, "uiTest 关闭时 ui 分区不设：messages.length");
    assert.equal(messages[0].messageId, 'testOutsidePartitions', 'ui 面未启用时 ui/ 测试按分区外报告');
  } finally { fs.t_unmock(); }
});

/** 场景：省略、显式 null 和 enabled=false 均关闭 UI 分区，错误类型仍由参数校验拒绝。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
test('uiTest 空值与关闭配置保持相同行为', async function test_uiTest_空值与关闭配置保持相同行为() {
  const dir = f_fixture({ 'scripts/tests/ui/page.test.mjs': '' });
  try {
    for (const options of [{}, { uiTest: null }, { uiTest: { enabled: false } }]) {
      const messages = await f_verify(dir, 'scripts/tests/ui/page.test.mjs', options);
      assert.deepEqual(messages.map(message => message.messageId), ['testOutsidePartitions'], '未启用 UI 时应继续拒绝 UI 分区');
    }
    for (const uiTest of [false, '', []]) {
      await assert.rejects(() => f_verify(dir, 'scripts/tests/ui/page.test.mjs', { uiTest }), /uiTest|object|null/, '非对象且非 null 的 UI 配置仍应拒绝');
    }
  } finally { fs.t_unmock(); }
});

/** 场景：spawn 目标静态不可解析——fail-loud 报告（防盲区绕行）。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：驱动目标不可解析报告', async function test_invalid_驱动目标不可解析报告() {
  const dir = f_fixture({
    'scripts/tests/bin/cmd.test.mjs': "import cp from 'node:child_process'; const target = chooseTarget();\nconst c = cp.spawn('node', target);\nexport const t_x = c;\n",
  });
  try {
    const messages = await f_verify(dir, 'scripts/tests/bin/cmd.test.mjs', UI);
    assert.equal(messages.length, 1, "invalid：驱动目标不可解析报告：messages.length");
    assert.equal(messages[0].messageId, 'unresolvableEntry', "invalid：驱动目标不可解析报告：messages[0].messageId");
  } finally { fs.t_unmock(); }
});

/** 场景：跨分区误放——export 分区出现 spawn 驱动即报（batch-receipt 事故回归：
 * spawnSync 驱动 atb CLI 被误分到 export，规则因 export 分区不查 spawn 而漏报）。
 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：export 分区出现 spawn 驱动报告', async function test_invalid_export_分区出现_spawn_驱动报告() {
  const dir = f_fixture({
    'scripts/tests/export/api.test.mjs': "import liteChildProcess from 'litenvi-node/lite-child_process.mjs'; const r = liteChildProcess.spawnSync('node', [f_ATB, 'batch', 'next']);\nexport const t_x = r;\n",
  });
  try {
    const messages = await f_verify(dir, 'scripts/tests/export/api.test.mjs', UI);
    assert.equal(messages.length, 1, "invalid：export 分区出现 spawn 驱动报告：messages.length");
    assert.equal(messages[0].messageId, 'spawnInExportPartition', "invalid：export 分区出现 spawn 驱动报告：messages[0].messageId");
    assert.match(messages[0].message, /放错分区/, "invalid：export 分区出现 spawn 驱动报告：messages[0].message");
  } finally { fs.t_unmock(); }
});

// ---------- 宿主工具驱动的入口（REQ：Agent 经 lite-ai-agent 宿主实例发起工具调用） ----------
// 夹具：helper 经 lite-ai-agent 的 initAdapter 取得宿主实例，再用实例上的工具发起调用。
// 终端工具的命令串是模板字面量，首个命令词静态可读；动态参数只出现在命令词之后。
const f_HOST_HELPER = (method, field, extra = '') => [
  "import { initAdapter } from 'litenvi-node/lite-ai-agent.mjs';",
  'let host;',
  'function f_host() {',
  '  host ??= initAdapter({ protocol: "zcode" });',
  '  return host;',
  '}',
  'export async function t_run(args) {',
  `  const raw = await f_host().${method}({ ${field}: \`fixture-cli \${args.join(" ")}\`${extra} });`,
  '  return raw;',
  '}',
].join('\n');
const f_HOST_TEST = "import { t_run } from '../lib/host.mjs';\nawait t_run(['list']);\n";

/** 场景：bin 分区——helper 经 lite-ai-agent 宿主实例的 Bash 工具执行 bin 命令名，命令串首个命令词静态可读，放行。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：bin 分区经宿主 Bash 工具执行 bin 命令放行', async function test_valid_bin_分区经宿主_Bash_工具执行_bin_命令放行() {
  const dir = f_fixture({ 'scripts/tests/lib/host.mjs': f_HOST_HELPER('Bash', 'command'), 'scripts/tests/bin/host.test.mjs': f_HOST_TEST });
  try {
    assert.deepEqual(await f_verify(dir, 'scripts/tests/bin/host.test.mjs', UI), [], '经宿主 Bash 执行 bin 命令应计入入口');
  } finally { fs.t_unmock(); }
});

/** 场景：bin 分区——Codex 宿主的 exec_command 工具，命令串在入参 cmd，同样计入入口。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：bin 分区经宿主 exec_command 工具执行 bin 命令放行', async function test_valid_bin_分区经宿主_exec_command_工具执行_bin_命令放行() {
  const dir = f_fixture({ 'scripts/tests/lib/host.mjs': f_HOST_HELPER('exec_command', 'cmd', ", workdir: '/tmp'"), 'scripts/tests/bin/host.test.mjs': f_HOST_TEST });
  try {
    assert.deepEqual(await f_verify(dir, 'scripts/tests/bin/host.test.mjs', UI), [], '经宿主 exec_command 执行 bin 命令应计入入口');
  } finally { fs.t_unmock(); }
});

/** 场景：bin 分区——宿主终端工具执行非 bin 命令也算入口：命令串是被测输入（例如验证钩子拦截裸 git commit），
 * 入口是「宿主工具调用 → 钩子」这条路径，不要求命令是 bin 声明的命令。
 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：宿主终端工具执行非 bin 命令也计入入口', async function test_valid_宿主终端工具执行非_bin_命令也计入入口() {
  const offBin = f_fixture({
    'scripts/tests/lib/host.mjs': f_HOST_HELPER('Bash', 'command').replace('fixture-cli ${args.join(" ")}', 'node src/internal.mjs ${args.join(" ")}'),
    'scripts/tests/bin/host.test.mjs': f_HOST_TEST,
  });
  try {
    assert.deepEqual(await f_verify(offBin, 'scripts/tests/bin/host.test.mjs', UI), [], '经宿主 Bash 执行非 bin 脚本也应计入入口');
    const bare = f_fixture({
      'scripts/tests/lib/host.mjs': f_HOST_HELPER('Bash', 'command').replace('fixture-cli ', 'other-cli '),
      'scripts/tests/bin/host.test.mjs': f_HOST_TEST,
    });
    try {
      assert.deepEqual(await f_verify(bare, 'scripts/tests/bin/host.test.mjs', UI), [], '未声明的裸命令名同样计入入口');
    } finally { fs.t_unmock(); }
  } finally { fs.t_unmock(); }
});

/** 场景：helper 里的模块顶层无参函数被很多处调用——只应分析一次，不因调用方参数不同而重复消耗预算。
 * 夹具：测试文件 400 处以不同参数调用 t_run，t_run 调用模块顶层的无参函数 f_leaf，f_leaf 函数体很长。
 * 若按调用方环境各建一份闭包，400 次重走 f_leaf 会超出静态分析预算并报错。
 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：模块顶层无参函数多处调用不重复消耗预算', async function test_valid_模块顶层无参函数多处调用不重复消耗预算() {
  const heavy = [
    "import cp from 'node:child_process';",
    'function f_leaf() {',
    ...Array.from({ length: 400 }, (_, index) => `  const v${index} = ${index} + 1;`),
    "  return cp.spawn('fixture-cli', ['list']);",
    '}',
    'export async function t_run(args) {',
    '  return f_leaf();',
    '}',
  ].join('\n');
  const calls = Array.from({ length: 400 }, (_, index) => `await t_run(['list', '${index}']);`).join('\n');
  const dir = f_fixture({ 'scripts/tests/lib/heavy.mjs': heavy, 'scripts/tests/bin/heavy.test.mjs': `import { t_run } from '../lib/heavy.mjs';\n${calls}\n` });
  try {
    assert.deepEqual(await f_verify(dir, 'scripts/tests/bin/heavy.test.mjs', UI), [], '相同无参函数只分析一次，不应超出预算');
  } finally { fs.t_unmock(); }
});

/** 场景：bin 分区——宿主终端工具的命令串来自参数、静态读不出。命令串是被测输入而不是入口证据，
 * bin 分区只要确认是经宿主实例发起就算入口，不再按「缺少入口」报告。
 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：宿主终端工具命令串不可静态解析时仍计入入口', async function test_valid_宿主终端工具命令串不可静态解析时仍计入入口() {
  const dir = f_fixture({
    'scripts/tests/lib/host.mjs': f_HOST_HELPER('Bash', 'command').replace('`fixture-cli ${args.join(" ")}`', 'args[0]'),
    'scripts/tests/bin/host.test.mjs': f_HOST_TEST,
  });
  try {
    assert.deepEqual(await f_verify(dir, 'scripts/tests/bin/host.test.mjs', UI), [], '命令串不可静态解析的宿主调用也应计入入口');
  } finally { fs.t_unmock(); }
});

// ---------- 宿主文件与补丁工具（Write / Read / Edit / apply_patch）驱动的入口 ----------
// 夹具：helper 经 lite-ai-agent 的 initAdapter 取得宿主实例，再调用实例上的文件工具（入参是路径，没有命令串）。
const f_HOST_FILE_HELPER = method => f_HOST_HELPER(method, 'file_path').replace('`fixture-cli ${args.join(" ")}`', "'/tmp/a.txt'");

/** 场景：bin 分区——调用链里有 initAdapter，并调用宿主实例的 Write / Read / Edit / apply_patch，计入入口。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：bin 分区经宿主实例的文件工具计入入口', async function test_valid_bin_分区经宿主实例的文件工具计入入口() {
  for (const method of ['Write', 'Read', 'Edit', 'apply_patch']) {
    const dir = f_fixture({ 'scripts/tests/lib/host.mjs': f_HOST_FILE_HELPER(method), 'scripts/tests/bin/host.test.mjs': f_HOST_TEST });
    try {
      assert.deepEqual(await f_verify(dir, 'scripts/tests/bin/host.test.mjs', UI), [], `${method} 经 initAdapter 实例发起应计入入口`);
    } finally { fs.t_unmock(); }
  }
});

/** 场景：bin 分区——同名工具出自 lite-ai-agent，但调用链里没有 initAdapter，不能证明是宿主实例上的调用，按缺少入口报告。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：调用链没有 initAdapter 时宿主工具不计入入口', async function test_invalid_调用链没有_initAdapter_时宿主工具不计入入口() {
  for (const helper of [f_HOST_FILE_HELPER('Write'), f_HOST_HELPER('Bash', 'command')]) {
    const dir = f_fixture({
      'scripts/tests/lib/host.mjs': helper.replace('host ??= initAdapter({ protocol: "zcode" });', 'host ??= tools;').replace("import { initAdapter } from 'litenvi-node/lite-ai-agent.mjs';", "import { tools } from 'litenvi-node/lite-ai-agent.mjs';"),
      'scripts/tests/bin/host.test.mjs': f_HOST_TEST,
    });
    try {
      const messages = await f_verify(dir, 'scripts/tests/bin/host.test.mjs', UI);
      assert.equal(messages.length, 1, `invalid：调用链没有 initAdapter 时宿主工具不计入入口：messages.length（${helper.includes('Bash') ? 'Bash' : 'Write'}）`);
      assert.equal(messages[0].messageId, 'missingBinEntry', "invalid：调用链没有 initAdapter 时宿主工具不计入入口：messages[0].messageId");
    } finally { fs.t_unmock(); }
  }
});

// 夹具：helper 经 initAdapter 取得宿主实例，但只是把实例返回，没有调用实例上的任何工具。
const f_HOST_IDLE_HELPER = [
  "import { initAdapter } from 'litenvi-node/lite-ai-agent.mjs';",
  'let host;',
  'function f_host() {',
  '  host ??= initAdapter({ protocol: "zcode" });',
  '  return host;',
  '}',
  'export async function t_run() {',
  '  return f_host();',
  '}',
].join('\n');

/** 场景：bin 分区——调用链里有 initAdapter，但只是创建了宿主实例，没有调用实例上的任何工具；
 * 创建实例本身不构成入口证据（例如用例创建 mock Agent 后只做别的事），按缺少入口报告。
 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：只有 initAdapter 而没有工具调用不计入入口', async function test_invalid_只有_initAdapter_而没有工具调用不计入入口() {
  const dir = f_fixture({ 'scripts/tests/lib/host.mjs': f_HOST_IDLE_HELPER, 'scripts/tests/bin/host.test.mjs': f_HOST_TEST });
  try {
    const messages = await f_verify(dir, 'scripts/tests/bin/host.test.mjs', UI);
    assert.equal(messages.length, 1, "invalid：只有 initAdapter 而没有工具调用不计入入口：messages.length");
    assert.equal(messages[0].messageId, 'missingBinEntry', "invalid：只有 initAdapter 而没有工具调用不计入入口：messages[0].messageId");
  } finally { fs.t_unmock(); }
});

/** 场景：bin 分区——经子进程执行 `npm pack`（打交付包）或 `npm install` 及其别名 `i` / `add`（安装交付包）后检查结果的用例：
 * 交付与安装由外部工具完成，本产品不提供对应入口，执行了这类命令就算走过入口。spawnSync、execFile、spawn 三种驱动都认。
 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：bin 分区执行 npm pack / npm install 计入入口', async function test_valid_bin_分区执行_npm_pack_或_install_计入入口() {
  for (const drive of [
    "cp.spawnSync('npm', ['pack', '--json', '--pack-destination', '/mock/out']);",
    "cp.execFile('npm', ['pack']);",
    "cp.spawnSync('npm', ['install', '-g', '/mock/pkg', '--prefix', '/mock/prefix']);",
    "cp.spawn('npm', ['install', '-g', '/mock/pkg']);",
    "cp.spawnSync('npm', ['i', '-g', '/mock/pkg']);",
    "cp.spawnSync('npm', ['add', '-g', '/mock/pkg']);",
  ]) {
    const dir = f_fixture({
      'scripts/tests/bin/pack.test.mjs': `import cp from 'node:child_process';\nconst r = ${drive}\nexport const t_x = r;\n`,
    });
    try {
      assert.deepEqual(await f_verify(dir, 'scripts/tests/bin/pack.test.mjs', UI), [], `执行 ${drive.slice(0, 40)} 应计入入口`);
    } finally { fs.t_unmock(); }
  }
});

/** 场景：bin 分区——包管理器的其他子命令不是交付（run / test 等），不提供入口证据。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：npm 的非交付子命令不计入入口', async function test_invalid_npm_的非交付子命令不计入入口() {
  for (const subcommand of ['run build', 'test', 'publish']) {
    const dir = f_fixture({
      'scripts/tests/bin/other.test.mjs': `import cp from 'node:child_process';\nconst r = cp.spawnSync('npm', [${subcommand.split(' ').map(word => `'${word}'`).join(', ')}]);\nexport const t_x = r;\n`,
    });
    try {
      const messages = await f_verify(dir, 'scripts/tests/bin/other.test.mjs', UI);
      assert.equal(messages.length, 1, `invalid：npm ${subcommand} 不计入入口：messages.length`);
      assert.equal(messages[0].messageId, 'missingBinEntry', `invalid：npm ${subcommand} 不计入入口：messages[0].messageId`);
    } finally { fs.t_unmock(); }
  }
});

// 夹具：helper 返回带取值器的对象，取值器懒创建宿主实例；测试经 agent.adapter 直接调用实例工具。
const f_HOST_GETTER_HELPER = [
  "import { initAdapter } from 'litenvi-node/lite-ai-agent.mjs';",
  'let host;',
  'function f_host() {',
  '  host ??= initAdapter({ protocol: "codex" });',
  '  return host;',
  '}',
  'export function t_agent() {',
  '  return Object.freeze({ projectRoot: "/mock/project", get adapter() { return f_host(); } });',
  '}',
].join('\n');
const f_HOST_GETTER_TEST = "import { t_agent } from '../lib/host.mjs';\nconst agent = t_agent();\nconst first = await agent.adapter.exec_command({ cmd: 'node -e \"setTimeout(() => {}, 5000)\"', yield_time_ms: 10 });\nawait agent.adapter.write_stdin({ session_id: first.session_id, chars: '\\u0003' });\n";

/** 场景：bin 分区——宿主终端工具的命令串含 shell 控制符（如箭头函数的 =>、&&、|），静态切不出命令词。
 * 命令串是被测输入而不是入口证据，只要是经宿主实例发起就算入口，不因控制符放弃记录。
 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：宿主终端工具命令含 shell 控制符仍计入入口', async function test_valid_宿主终端工具命令含_shell_控制符仍计入入口() {
  for (const command of ['node -e "setTimeout(() => {}, 5000)"', 'echo a && echo b', 'cat x | grep y', 'echo a; echo b']) {
    const dir = f_fixture({
      'scripts/tests/lib/host.mjs': f_HOST_HELPER('Bash', 'command').replace(/\{ command:.*\}/, `{ command: '${command}' }`),
      'scripts/tests/bin/host.test.mjs': f_HOST_TEST,
    });
    try {
      assert.deepEqual(await f_verify(dir, 'scripts/tests/bin/host.test.mjs', UI), [], `命令含控制符也应计入入口：${command}`);
    } finally { fs.t_unmock(); }
  }
});

/** 场景：bin 分区——宿主实例经对象上的取值器取得（get adapter() { return f_host(); }），测试直接调用 agent.adapter 上的工具。
 * 取值器的值应按其返回值求值，这样调用链能追到 initAdapter。
 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：经取值器取得的宿主实例上的工具调用计入入口', async function test_valid_经取值器取得的宿主实例上的工具调用计入入口() {
  const dir = f_fixture({ 'scripts/tests/lib/host.mjs': f_HOST_GETTER_HELPER, 'scripts/tests/bin/host.test.mjs': f_HOST_GETTER_TEST });
  try {
    assert.deepEqual(await f_verify(dir, 'scripts/tests/bin/host.test.mjs', UI), [], '经取值器取得的宿主实例上的工具调用应计入入口');
  } finally { fs.t_unmock(); }
});

/** 场景：ui 分区——宿主终端命令含 shell 控制符时没有可匹配的启动命令，仍按缺少启动调用报告，不被宿主判定带过。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：ui 分区宿主终端命令含控制符不计入启动', async function test_invalid_ui_分区宿主终端命令含控制符不计入启动() {
  const dir = f_fixture({
    'scripts/tests/lib/host.mjs': f_HOST_HELPER('Bash', 'command').replace(/\{ command:.*\}/, "{ command: 'node src/cli.mjs serve && echo ok' }"),
    'scripts/tests/ui/host.test.mjs': f_HOST_TEST,
  });
  try {
    const messages = await f_verify(dir, 'scripts/tests/ui/host.test.mjs', UI);
    assert.equal(messages.length, 1, "invalid：ui 分区宿主终端命令含控制符不计入启动：messages.length");
    assert.equal(messages[0].messageId, 'missingStartupCall', "invalid：ui 分区宿主终端命令含控制符不计入启动：messages[0].messageId");
  } finally { fs.t_unmock(); }
});

/** 场景：ui 分区——用例经动态 import 取得本地 helper，再由 helper 启动服务并访问首页。
 * 说明符是静态字符串时，动态 import 应解析成模块命名空间，调用链能追进 helper。
 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：ui 分区经动态 import 的本地 helper 启动并导航放行', async function test_valid_ui_分区经动态_import_的本地_helper_启动并导航放行() {
  const dir = f_fixture({
    'scripts/tests/lib/page.mjs': "import cp from 'node:child_process';\nimport { chromium } from 'playwright';\nexport async function t_open() {\n  const c = cp.spawn('node', ['src/cli.mjs', 'serve']);\n  const browser = await chromium.launch();\n  const page = await browser.newPage();\n  await page.goto('http://127.0.0.1:8888/');\n  return { c, page };\n}\n",
    'scripts/tests/ui/dynamic.test.mjs': "const { t_open } = await import('../lib/page.mjs');\nawait t_open();\n",
  });
  try {
    assert.deepEqual(await f_verify(dir, 'scripts/tests/ui/dynamic.test.mjs', UI), [], '动态 import 的 helper 应能追进');
    const namespace = f_fixture({
      'scripts/tests/lib/page.mjs': "import cp from 'node:child_process';\nimport { chromium } from 'playwright';\nexport async function t_open() {\n  const c = cp.spawn('node', ['src/cli.mjs', 'serve']);\n  const browser = await chromium.launch();\n  const page = await browser.newPage();\n  await page.goto('http://127.0.0.1:8888/');\n  return { c, page };\n}\n",
      'scripts/tests/ui/dynamic.test.mjs': "const page = await import('../lib/page.mjs');\nawait page.t_open();\n",
    });
    try {
      assert.deepEqual(await f_verify(namespace, 'scripts/tests/ui/dynamic.test.mjs', UI), [], '命名空间形式调用同样应能追进');
    } finally { fs.t_unmock(); }
  } finally { fs.t_unmock(); }
});

/** 场景：ui 分区——某条用例既没启动服务也没有任何页面调用时，报告应落在这条用例的声明行，
 * 带上行号便于定位，而不是落在整个文件的根节点。
 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：缺少启动调用时报告定位到用例声明行', async function test_invalid_缺少启动调用时报告定位到用例声明行() {
  const dir = f_fixture({
    'scripts/tests/ui/idle.test.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\ntest('只做断言没有启动服务', async function test_只做断言没有启动服务() {\n  assert.equal(1, 1);\n});\n",
  });
  try {
    const messages = await f_verify(dir, 'scripts/tests/ui/idle.test.mjs', UI);
    assert.equal(messages.length, 1, "invalid：缺少启动调用时报告定位到用例声明行：messages.length");
    assert.equal(messages[0].messageId, 'missingStartupCall', "invalid：缺少启动调用时报告定位到用例声明行：messages[0].messageId");
    assert.equal(messages[0].line, 3, '报告应落在用例声明所在行');
  } finally { fs.t_unmock(); }
});

// ---------- 技能文件作为 config 分区可测配置（skillsDir） ----------
// 夹具：技能文件 skills/<name>/SKILL.md；守护用例 scripts/tests/config/<name>.test.mjs 真实读取并对原文断言。
const f_SKILL_GUARD = "import assert from 'node:assert/strict';\nimport fs from 'node:fs';\nconst skill = fs.readFileSync(new URL('../../../skills/litenvi-dev/SKILL.md', import.meta.url), 'utf8');\nassert.match(skill, /code-ref-js/);\n";

/** 场景：config 分区——启用 skillsDir 后，按技能目录名命名的守护用例读取该技能文件并断言原文，放行。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：config 分区的技能守护用例读取 SKILL.md 并断言放行', async function test_valid_config_分区的技能守护用例读取_SKILL_md_并断言放行() {
  const dir = f_fixture({
    'skills/litenvi-dev/SKILL.md': '# 开发技能\n登记用例用 code-ref-js 引用块。\n',
    'scripts/tests/config/litenvi-dev.test.mjs': f_SKILL_GUARD,
  });
  try {
    assert.deepEqual(await f_verify(dir, 'scripts/tests/config/litenvi-dev.test.mjs', { ...UI, skillsDir: 'skills' }), [], '技能守护用例应放行');
  } finally { fs.t_unmock(); }
});

/** 场景：config 分区——未启用 skillsDir 时技能文件不是登记配置，同名用例按「只能测试已登记配置」报告。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：未启用 skillsDir 时技能守护用例报告', async function test_invalid_未启用_skillsDir_时技能守护用例报告() {
  const dir = f_fixture({
    'skills/litenvi-dev/SKILL.md': '# 开发技能\n',
    'scripts/tests/config/litenvi-dev.test.mjs': f_SKILL_GUARD,
  });
  try {
    const messages = await f_verify(dir, 'scripts/tests/config/litenvi-dev.test.mjs', UI);
    assert.equal(messages.length, 1, "invalid：未启用 skillsDir 时技能守护用例报告：messages.length");
    assert.equal(messages[0].messageId, 'undeclaredConfigTest', "invalid：未启用 skillsDir 时技能守护用例报告：messages[0].messageId");
  } finally { fs.t_unmock(); }
});

/** 场景：config 分区——技能守护用例只读取不断言，仍按缺字段断言报告（对原文的断言是必须的）。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：技能守护用例只读不断言报告', async function test_invalid_技能守护用例只读不断言报告() {
  const dir = f_fixture({
    'skills/litenvi-dev/SKILL.md': '# 开发技能\n',
    'scripts/tests/config/litenvi-dev.test.mjs': "import fs from 'node:fs';\nconst skill = fs.readFileSync(new URL('../../../skills/litenvi-dev/SKILL.md', import.meta.url), 'utf8');\n",
  });
  try {
    const messages = await f_verify(dir, 'scripts/tests/config/litenvi-dev.test.mjs', { ...UI, skillsDir: 'skills' });
    assert.equal(messages.length, 1, "invalid：技能守护用例只读不断言报告：messages.length");
    assert.equal(messages[0].messageId, 'configTestNoFieldAssertion', "invalid：技能守护用例只读不断言报告：messages[0].messageId");
  } finally { fs.t_unmock(); }
});

/** 场景：bin 分区——同名方法出自其他模块，不是 lite-ai-agent 宿主实例，不计入入口。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：非宿主来源的同名方法不计入入口', async function test_invalid_非宿主来源的同名方法不计入入口() {
  const dir = f_fixture({
    'scripts/tests/lib/host.mjs': f_HOST_HELPER('Bash', 'command').replace("'litenvi-node/lite-ai-agent.mjs'", "'other-package/tools.mjs'").replace('initAdapter', 'createTools'),
    'scripts/tests/bin/host.test.mjs': f_HOST_TEST,
  });
  try {
    const messages = await f_verify(dir, 'scripts/tests/bin/host.test.mjs', UI);
    assert.equal(messages.length, 1, "invalid：非宿主来源的同名方法不计入入口：messages.length");
    assert.equal(messages[0].messageId, 'missingBinEntry', "invalid：非宿主来源的同名方法不计入入口：messages[0].messageId");
  } finally { fs.t_unmock(); }
});
