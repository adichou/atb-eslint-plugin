// 工厂运行环境用例：no-undef 默认启用与目录全局声明（REQ-20261208-005 SPEC-01）。
// 结构断言环境块的形态与全局集合；行为面经真实 ESLint 验证 Node / 浏览器 / UI 测试
// 三个环境各自的全局在位，未知名字照报。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { ESLint } from 'eslint';
import globals from 'globals';
import { createConfig } from 'atb-eslint-plugin/config.mjs';
import { i_createFixture } from '../lint-fixture.mjs';

const f_JSGLOBS = ['**/*.js', '**/*.mjs', '**/*.cjs'];
const f_TESTGLOBS = ['scripts/tests/**/*.js', 'scripts/tests/**/*.mjs', 'scripts/tests/**/*.cjs'];
const f_WEBGLOBS = ['scripts/web/**/*.js', 'scripts/web/**/*.mjs', 'scripts/web/**/*.cjs'];
const f_NODE_GLOBALS = { ...globals.node, ...globals.es2025 };
const f_BROWSER_GLOBALS = { ...globals.browser, ...globals.es2025 };
const f_UI_GLOBALS = { ...globals.node, ...globals.browser, ...globals.es2025 };
const f_ruleBlock = (config, id) => config.find(block => Object.hasOwn(block.rules || {}, id));
// 环境块只携带 no-undef 与环境全局声明，据此与组合规则块区分。
const f_envBlocks = (config, probe) => config.filter(block => Array.isArray(block.files) && block.files.includes(probe)
  && block.rules && Object.keys(block.rules).length === 1 && block.rules['no-undef'] === 'error');

/** 场景：缺省产出启用 no-undef（error），基线块为全部受管 JS 声明 Node + 语言内置全局。 */
test('valid：默认启用 no-undef 并声明 Node 全局', function test_valid_默认启用_no_undef_并声明_Node_全局() {
  const block = f_ruleBlock(createConfig(), 'no-undef');
  assert.ok(block, 'no-undef 应在缺省配置中启用，使用方无须另行打开');
  assert.equal(block.rules['no-undef'], 'error', 'no-undef 应为 error 级');
  assert.deepEqual(block.files, f_JSGLOBS, '基线环境块覆盖全部受管 JS');
  assert.deepEqual(block.languageOptions.globals, f_NODE_GLOBALS, '缺省全局为 Node 内置 + 语言内置');
});

/** 场景：browserDir 目录改声明浏览器全局，基线与其余文件不受影响。 */
test('valid：browserDir 目录声明浏览器全局', function test_valid_browserDir_目录声明浏览器全局() {
  const config = createConfig({ browserDir: 'scripts/web' });
  const blocks = f_envBlocks(config, 'scripts/web/**/*.mjs');
  assert.equal(blocks.length, 1, '浏览器目录应有且只有一个环境覆盖块');
  assert.deepEqual(blocks[0].files, f_WEBGLOBS, '浏览器目录覆盖三种 JS 扩展名');
  assert.deepEqual(blocks[0].languageOptions.globals, f_BROWSER_GLOBALS, '浏览器目录声明浏览器全局 + 语言内置');
  assert.deepEqual(f_ruleBlock(config, 'no-undef').languageOptions.globals, f_NODE_GLOBALS, '其余文件保持 Node 全局');
});

/** 场景：uiTest 启用时测试目录同时具备 Node 与浏览器全局——界面测试文件跑在 Node，
 * 其 page.evaluate 回调跑在浏览器，两套全局都必须在位，否则读 document 的回调被误报。 */
test('valid：uiTest 启用时测试目录双全局', function test_valid_uiTest_启用时测试目录双全局() {
  const config = createConfig({ uiTest: { startup: 'atb serve' } });
  const blocks = f_envBlocks(config, 'scripts/tests/**/*.mjs');
  assert.equal(blocks.length, 1, '测试目录应有且只有一个环境覆盖块');
  assert.deepEqual(blocks[0].files, f_TESTGLOBS, '测试目录覆盖三种 JS 扩展名');
  assert.deepEqual(blocks[0].languageOptions.globals, f_UI_GLOBALS, 'UI 测试目录同时声明 Node 与浏览器全局');
});

/** 场景：uiTest 关闭（缺省或 enabled:false）时测试目录不叠加浏览器全局。 */
test('valid：uiTest 关闭时测试目录保持 Node 全局', function test_valid_uiTest_关闭时测试目录保持_Node_全局() {
  for (const options of [{}, { uiTest: { enabled: false } }]) {
    assert.deepEqual(f_envBlocks(createConfig(options), 'scripts/tests/**/*.mjs'), [], '测试目录不应有环境覆盖块');
  }
});

/** 场景：browserGlobalsInTest 开启（且 uiTest 关闭）时测试目录同样叠加浏览器全局——
 * 纯库项目不开 UI 分区也能为「往页面送回调」的测试声明双全局。 */
test('valid：browserGlobalsInTest 开启测试目录双全局', function test_valid_browserGlobalsInTest_开启测试目录双全局() {
  const config = createConfig({ browserGlobalsInTest: true });
  const blocks = f_envBlocks(config, 'scripts/tests/**/*.mjs');
  assert.equal(blocks.length, 1, '测试目录应有且只有一个环境覆盖块');
  assert.deepEqual(blocks[0].languageOptions.globals, f_UI_GLOBALS, '测试目录同时声明 Node 与浏览器全局');
});

/** 场景：browserGlobalsInTest 非布尔明确报错，不静默生效。 */
test('invalid：拒绝非布尔 browserGlobalsInTest', function test_invalid_拒绝非布尔_browserGlobalsInTest() {
  assert.throws(() => createConfig({ browserGlobalsInTest: 'yes' }), /browserGlobalsInTest/, '非布尔应抛 TypeError');
});

/** 场景：browserDir 非字符串明确报错，不静默生效。 */
test('invalid：拒绝非字符串 browserDir', function test_invalid_拒绝非字符串_browserDir() {
  assert.throws(() => createConfig({ browserDir: 3 }), /browserDir/, '非字符串应抛 TypeError');
});

/** 真实 ESLint 行为装配：工厂产出注入，代码经 lintText 检查（文件路径只决定角色与环境）。 */
const f_undefMessages = async (overrides, code, filePath) => {
  const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
  try {
    const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: createConfig(overrides), cwd: root });
    const [result] = await eslint.lintText(code, { filePath: path.join(root, filePath) });
    return result.messages.filter(message => message.ruleId === 'no-undef').map(message => message.messageId);
  } finally { fs.t_unmock(); }
};

/** 场景：Node 脚本可用 process 等内置全局，未知名字报 no-undef。 */
test('valid：Node 全局放行且未知名字报告', async function test_valid_Node_全局放行且未知名字报告() {
  const actual = await f_undefMessages({}, 'process.stdout.write("x");\nunknownHelper();\n', 'scripts/cli.mjs');
  assert.deepEqual(actual, ['undef'], 'process 放行，未知名字应报 no-undef');
});

/** 场景：browserDir 文件可用 document 等浏览器全局，Node 专属全局照报。 */
test('valid：浏览器目录放行浏览器全局', async function test_valid_浏览器目录放行浏览器全局() {
  const actual = await f_undefMessages({ browserDir: 'web' },
    'document.title = location.pathname;\ngetComputedStyle(document.body);\nprocess.exit(1);\n', 'web/app.js');
  assert.deepEqual(actual, ['undef'], '浏览器目录应放行 document/location/getComputedStyle，Node 专属 process 照报');
});

/** 场景：uiTest 启用时测试文件同时可用 Node 与浏览器全局。 */
test('valid：UI 测试文件双全局放行', async function test_valid_UI_测试文件双全局放行() {
  const actual = await f_undefMessages({ uiTest: { startup: 'atb serve' } },
    'process.stdout.write(String(document.title));\nsessionStorage.setItem("k", getComputedStyle(document.body).color);\n',
    'scripts/tests/ui/sample.test.mjs');
  assert.deepEqual(actual, [], '测试目录应同时放行 Node 与浏览器全局');
});
