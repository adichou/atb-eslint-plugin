// 工厂运行环境用例：no-undef 默认启用与目录全局声明（REQ-20261208-005 SPEC-01）。
// 结构断言环境块的形态与全局集合；行为面经真实 ESLint 验证 Node / 浏览器 / UI 测试
// 文件各自的全局范围，未知名字照报。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { ESLint } from 'eslint';
import globals from 'globals';
import { createConfig } from 'atb-eslint-plugin/config.mjs';
import { i_createFixture } from '../lint-fixture.mjs';

const f_JSGLOBS = ['**/*.js', '**/*.mjs', '**/*.cjs'];
const f_WEBGLOBS = ['scripts/web/**/*.js', 'scripts/web/**/*.mjs', 'scripts/web/**/*.cjs'];
const f_NODE_GLOBALS = { ...globals.node, ...globals.es2025 };
const f_BROWSER_GLOBALS = { ...globals.browser, ...globals.es2025 };
// JS 受管块定位：受管面扩大后（REQ-20261215-003 SPEC-01）TS 由独立解析面块声明全局，
// js/mjs/cjs 基线保持 Node 全局与三扩展名不变（SPEC-04/SPEC-06）；按 JS 扩展名锚定，
// 消除 TS 基线块插入位置对 first-match 的影响，断言强度不变。（原 f_ruleBlock 因改用本定位而删除）
const f_jsRuleBlock = (config, id, probe = '**/*.js') => config.find(block => Object.hasOwn(block.rules || {}, id) && (block.files || []).includes(probe));
// 环境块只携带 no-undef 与环境全局声明，据此与组合规则块区分。
const f_envBlocks = (config, probe) => config.filter(block => Array.isArray(block.files) && block.files.includes(probe)
  && block.rules && Object.keys(block.rules).length === 1 && block.rules['no-undef'] === 'error');

/** 场景：缺省产出启用 no-undef（error），JS 受管基线块为全部 js/mjs/cjs 声明 Node + 语言内置全局。
 * REQ-20261215-003 SPEC-04 修订：TS 文件的全局声明由 TS 解析面块按同一约定生效，本用例锚定 JS 块。
 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：默认启用 no-undef 并声明 Node 全局', function test_valid_默认启用_no_undef_并声明_Node_全局() {
  const block = f_jsRuleBlock(createConfig(), 'no-undef');
  assert.ok(block, 'no-undef 应在缺省配置中启用，使用方无须另行打开');
  assert.equal(block.rules['no-undef'], 'error', 'no-undef 应为 error 级');
  assert.deepEqual(block.files, f_JSGLOBS, '基线环境块覆盖全部受管 JS');
  assert.deepEqual(block.languageOptions.globals, f_NODE_GLOBALS, '缺省全局为 Node 内置 + 语言内置');
});

/** 场景：browserDir 目录改声明浏览器全局，基线与其余文件不受影响。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：browserDir 目录声明浏览器全局', function test_valid_browserDir_目录声明浏览器全局() {
  const config = createConfig({ browserDir: 'scripts/web' });
  const blocks = f_envBlocks(config, 'scripts/web/**/*.mjs');
  assert.equal(blocks.length, 1, '浏览器目录应有且只有一个环境覆盖块');
  assert.deepEqual(blocks[0].files, f_WEBGLOBS, '浏览器目录覆盖三种 JS 扩展名');
  assert.deepEqual(blocks[0].languageOptions.globals, f_BROWSER_GLOBALS, '浏览器目录声明浏览器全局 + 语言内置');
  assert.deepEqual(f_jsRuleBlock(config, 'no-undef').languageOptions.globals, f_NODE_GLOBALS, '其余文件保持 Node 全局');
});

/** 场景：browserDir 非字符串明确报错，不静默生效。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：拒绝非字符串 browserDir', function test_invalid_拒绝非字符串_browserDir() {
  assert.throws(() => createConfig({ browserDir: 3 }), /browserDir/, '非字符串应抛 TypeError');
});

/** 真实 ESLint 行为装配：工厂产出注入，代码经 lintText 检查（文件路径只决定角色与环境）。 */
const f_undefMessages = async (overrides, code, filePath, localConfig = []) => {
  const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
  try {
    const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: [...createConfig(overrides), ...localConfig], cwd: root });
    const [result] = await eslint.lintText(code, { filePath: path.join(root, filePath) });
    return result.messages.filter(message => message.ruleId === 'no-undef').map(message => message.messageId);
  } finally { fs.t_unmock(); }
};

/** 场景：Node 脚本可用 process 等内置全局，未知名字报 no-undef。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：Node 全局放行且未知名字报告', async function test_valid_Node_全局放行且未知名字报告() {
  const actual = await f_undefMessages({}, 'process.stdout.write("x");\nunknownHelper();\n', 'scripts/cli.mjs');
  assert.deepEqual(actual, ['undef'], 'process 放行，未知名字应报 no-undef');
});

/** 场景：browserDir 文件可用 document 等浏览器全局，Node 专属全局照报。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：浏览器目录放行浏览器全局', async function test_valid_浏览器目录放行浏览器全局() {
  const actual = await f_undefMessages({ browserDir: 'web' },
    'document.title = location.pathname;\ngetComputedStyle(document.body);\nprocess.exit(1);\n', 'web/app.js');
  assert.deepEqual(actual, ['undef'], '浏览器目录应放行 document/location/getComputedStyle，Node 专属 process 照报');
});

/** 场景：UI 入口配置不改变测试文件的 Node 全局。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：UI 测试默认仍检查浏览器全局', async function test_valid_UI_测试默认仍检查浏览器全局() {
  const actual = await f_undefMessages({ uiTest: { startup: 'atb serve' } },
    'process.stdout.write(String(document.title));', 'scripts/tests/ui/sample.test.mjs');
  assert.deepEqual(actual, ['undef'], '未显式声明的 document 应报错');
});

/** 场景：业务配置只给匹配的文件补充指定全局。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：业务方可按文件声明浏览器全局', async function test_valid_按文件声明浏览器全局() {
  const file = 'scripts/tests/ui/sample.test.mjs';
  const localConfig = [{ files: [file], languageOptions: { globals: { document: 'readonly' } } }];
  const code = 'process.stdout.write(String(document.title)); window.close();';
  assert.deepEqual(await f_undefMessages({}, code, file, localConfig), ['undef'], '匹配文件只补 document');
  assert.deepEqual(await f_undefMessages({}, code, 'scripts/tests/ui/other.test.mjs', localConfig),
    ['undef', 'undef'], '其他文件的 document 和 window 都应报错');
});
