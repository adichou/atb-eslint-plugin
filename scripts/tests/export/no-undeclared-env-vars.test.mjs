// REQ-20261213-001 no-undeclared-env-vars 规则行为用例：规则经插件入口取用——实现前规则未登记，
// 每例先断言登记再驱动真实 Linter，红灯来源是「规则尚未登记」的断言失败而不是加载错误；
// 实现完成后整组转绿。声明清单放在夹具项目 package.json 的 atb.envVars 字段，规则读清单走
// lite-fs 内存卷；夹具每例独立路径，finally 复位门面。受检代码以字符串传入，静态边界形态
// （动态键、整对象操作、别名链、遮蔽 process）按 README SPEC-05 不报告口径核对。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { Linter } from 'eslint';
import plugin from 'atb-eslint-plugin';
import { createConfig } from 'atb-eslint-plugin/config.mjs';
import { i_createFixture } from '../lint-fixture.mjs';

// 私有：构造夹具清单；list 为登记的环境变量名数组，不传时不带 atb 字段（视为空清单口径）。
function f_manifest(list) {
  const manifest = { name: 'fixture', version: '1.0.0', type: 'module' };
  if (list) manifest.atb = { envVars: list };
  return JSON.stringify(manifest);
}

// 私有：取规则本体；实现前未登记，此处的断言失败就是本单登记的红灯（区别于模块加载错误）。
function f_rule() {
  const rule = plugin.rules['no-undeclared-env-vars'];
  assert.ok(rule, '规则尚未在插件登记：atb/no-undeclared-env-vars');
  return rule;
}

// 私有：在夹具项目上跑真实 Linter；code 按 filename 归入夹具，规则按最近 package.json 锚定清单。
function f_lint(root, code) {
  return new Linter({ cwd: root }).verify(code, [{
    files: ['**/*.mjs'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    plugins: { atb: plugin },
    rules: { 'atb/no-undeclared-env-vars': 'error' },
  }], { filename: path.join(root, 'src/flow.mjs') });
}

/** 场景：生产代码点访问读取未声明环境变量，逐处报告且消息包含变量名（SPEC-01）。
 * 输入：清单只登记 ATB_KNOB，代码读取清单外的 ATB_FEATURE_FLAG。
 * 预期：恰好 1 条 error，messageId 为 undeclaredEnvVar，消息文本含变量名 ATB_FEATURE_FLAG。
 * 单号：REQ-20261213-001
 */
test('未声明点访问读取报告且消息含变量名', function test_未声明点访问读取报告() {
  const root = i_createFixture({ 'package.json': f_manifest(['ATB_KNOB']) });
  try {
    f_rule();
    // 输入：读取清单外的 ATB_FEATURE_FLAG
    const messages = f_lint(root, "const knob = process.env.ATB_FEATURE_FLAG;\n");
    // 预期 1：恰好一条诊断
    assert.equal(messages.length, 1, '未声明点访问读取应恰好报告一条');
    // 预期 2：消息 ID 与变量名符合约定
    assert.equal(messages[0].messageId, 'undeclaredEnvVar', '应使用 undeclaredEnvVar 消息');
    assert.ok(messages[0].message.includes('ATB_FEATURE_FLAG'), '消息应包含变量名 ATB_FEATURE_FLAG');
  } finally { fs.t_unmock(); }
});

/** 场景：方括号字符串字面量的读取与写入同口径判定（SPEC-01）。
 * 输入：清单未登记 ATB_TOKEN，代码先按字面量读再按字面量写同一变量。
 * 预期：读、写各报 1 条，共 2 条，消息都含 ATB_TOKEN。
 * 单号：REQ-20261213-001
 */
test('方括号字面量读写同口径报告', function test_方括号字面量读写报告() {
  const root = i_createFixture({ 'package.json': f_manifest([]) });
  try {
    f_rule();
    // 输入：方括号字面量读 + 写 ATB_TOKEN
    const messages = f_lint(root, "const current = process.env['ATB_TOKEN'];\nprocess.env['ATB_TOKEN'] = 'x';\n");
    // 预期 1：读与写各一条，共两条
    assert.equal(messages.length, 2, '方括号字面量的读与写应各报告一条');
    // 预期 2：两条消息都点名 ATB_TOKEN
    assert.ok(messages.every(item => item.message.includes('ATB_TOKEN')), '消息应包含变量名 ATB_TOKEN');
  } finally { fs.t_unmock(); }
});

/** 场景：写入（含复合赋值与逻辑赋值）都算使用（SPEC-01）。
 * 输入：清单未登记三个变量，代码分别以 =、+=、??= 写入。
 * 预期：3 条诊断，消息分别点名 ATB_FLAG、ATB_COUNT、ATB_MODE。
 * 单号：REQ-20261213-001
 */
test('写入与复合逻辑赋值报告', function test_写入与复合逻辑赋值报告() {
  const root = i_createFixture({ 'package.json': f_manifest([]) });
  try {
    f_rule();
    // 输入：= / += / ??= 三种写入形态
    const messages = f_lint(root, "process.env.ATB_FLAG = '1';\nprocess.env.ATB_COUNT += 1;\nprocess.env.ATB_MODE ??= 'on';\n");
    // 预期 1：三处写入各报一条
    assert.equal(messages.length, 3, '三种写入形态应各报告一条');
    // 预期 2：消息逐个点名三个变量
    for (const name of ['ATB_FLAG', 'ATB_COUNT', 'ATB_MODE']) {
      assert.ok(messages.some(item => item.message.includes(name)), `消息应包含变量名 ${name}`);
    }
  } finally { fs.t_unmock(); }
});

/** 场景：可静态解析的常量键按解析结果判定（SPEC-01，与依赖规则解析动态说明符同一口径）。
 * 输入：const KEY = 'ATB_INDEX_KEY' 后经 process.env[KEY] 读取，清单未登记。
 * 预期：报 1 条，消息含解析出的变量名 ATB_INDEX_KEY。
 * 单号：REQ-20261213-001
 */
test('可解析常量键按解析结果报告', function test_可解析常量键报告() {
  const root = i_createFixture({ 'package.json': f_manifest([]) });
  try {
    f_rule();
    // 输入：常量绑定作为方括号键
    const messages = f_lint(root, "const KEY = 'ATB_INDEX_KEY';\nconst value = process.env[KEY];\n");
    // 预期 1：按解析出的变量名报告
    assert.equal(messages.length, 1, '可解析常量键应报告一条');
    assert.ok(messages[0].message.includes('ATB_INDEX_KEY'), '消息应包含解析出的变量名 ATB_INDEX_KEY');
  } finally { fs.t_unmock(); }
});

/** 场景：解构读取按属性名判定（SPEC-01）。
 * 输入：const { ATB_TIMEOUT } = process.env，清单未登记。
 * 预期：报 1 条，消息含 ATB_TIMEOUT。
 * 单号：REQ-20261213-001
 */
test('解构读取按属性名报告', function test_解构读取报告() {
  const root = i_createFixture({ 'package.json': f_manifest([]) });
  try {
    f_rule();
    // 输入：对象解构读取 ATB_TIMEOUT
    const messages = f_lint(root, "const { ATB_TIMEOUT } = process.env;\n");
    // 预期 1：解构属性按变量名报告
    assert.equal(messages.length, 1, '解构读取应报告一条');
    assert.ok(messages[0].message.includes('ATB_TIMEOUT'), '消息应包含变量名 ATB_TIMEOUT');
  } finally { fs.t_unmock(); }
});

/** 场景：delete 删除指定变量也是对具名环境变量的操作（SPEC-01）。
 * 输入：delete process.env.ATB_CACHE，清单未登记。
 * 预期：报 1 条，消息含 ATB_CACHE。
 * 单号：REQ-20261213-001
 */
test('delete 删除具名变量报告', function test_删除具名变量报告() {
  const root = i_createFixture({ 'package.json': f_manifest([]) });
  try {
    f_rule();
    // 输入：delete 清单外变量
    const messages = f_lint(root, "delete process.env.ATB_CACHE;\n");
    // 预期 1：删除同样按变量名报告
    assert.equal(messages.length, 1, 'delete 应报告一条');
    assert.ok(messages[0].message.includes('ATB_CACHE'), '消息应包含变量名 ATB_CACHE');
  } finally { fs.t_unmock(); }
});

/** 场景：局部同名绑定遮蔽 process 时不检查——影子对象不是真实进程环境（SPEC-01）。
 * 输入：文件内 const process = { env: {} } 后对影子对象赋值。
 * 预期：0 条诊断，普通同名对象不误报。
 * 单号：REQ-20261213-001
 */
test('遮蔽 process 的影子对象不报告', function test_遮蔽_process_不报告() {
  const root = i_createFixture({ 'package.json': f_manifest([]) });
  try {
    f_rule();
    // 输入：局部 const process 遮蔽全局后写影子对象
    const messages = f_lint(root, "const process = { env: {} };\nprocess.env.ATB_SHADOW = 'x';\n");
    // 预期 1：影子对象不构成对真实进程环境的使用
    assert.deepEqual(messages, [], '遮蔽的 process 不应报告');
  } finally { fs.t_unmock(); }
});

/** 场景：变量名在清单内时各判定形态全部放行（SPEC-02 与验收「已声明不报告」）。
 * 输入：清单登记六个变量，代码以点读、点写、方括号、常量键、解构、delete 分别使用它们。
 * 预期：0 条诊断。
 * 单号：REQ-20261213-001
 */
test('清单内变量的各形态使用放行', function test_清单内变量放行() {
  const root = i_createFixture({
    'package.json': f_manifest(['ATB_KNOB', 'ATB_TOKEN', 'ATB_INDEX_KEY', 'ATB_TIMEOUT', 'ATB_CACHE']),
  });
  try {
    f_rule();
    // 输入：已登记变量覆盖全部判定形态
    const code = [
      "const knob = process.env.ATB_KNOB;",
      "process.env.ATB_KNOB = knob;",
      "const token = process.env['ATB_TOKEN'];",
      "const KEY = 'ATB_INDEX_KEY';",
      "const index = process.env[KEY];",
      "const { ATB_TIMEOUT } = process.env;",
      "delete process.env.ATB_CACHE;",
      "",
    ].join('\n');
    const messages = f_lint(root, code);
    // 预期 1：清单内变量的一切具名使用不报告
    assert.deepEqual(messages, [], '清单内变量的读写不应报告');
  } finally { fs.t_unmock(); }
});

/** 场景：把变量名加入清单后，同一处代码不再报告（验收「登记后报告消失」）（SPEC-02）。
 * 输入：同一读取代码分别跑未登记与已登记两份夹具清单。
 * 预期：未登记报 1 条；登记后同一代码 0 条。
 * 单号：REQ-20261213-001
 */
test('加入清单后同一处代码不再报告', function test_加入清单后不再报告() {
  const code = "const knob = process.env.ATB_NEW_KNOB;\n";
  const before = i_createFixture({ 'package.json': f_manifest([]) });
  try {
    f_rule();
    // 输入：登记前的夹具清单
    const messages = f_lint(before, code);
    // 预期 1：未登记时报告
    assert.equal(messages.length, 1, '登记前应报告一条');
  } finally { fs.t_unmock(); }
  const after = i_createFixture({ 'package.json': f_manifest(['ATB_NEW_KNOB']) });
  try {
    f_rule();
    // 输入：登记后的夹具清单，同一处代码
    const messages = f_lint(after, code);
    // 预期 1：登记后不再报告
    assert.deepEqual(messages, [], '登记后同一处代码不应报告');
  } finally { fs.t_unmock(); }
});

/** 场景：清单缺失（package.json 无 atb 字段）视为空清单（SPEC-02）。
 * 输入：夹具清单不含 atb 字段，代码读取 ATB_ANY。
 * 预期：报 1 条，不因清单缺失而放行或崩溃。
 * 单号：REQ-20261213-001
 */
test('清单缺失视为空清单照常判定', function test_清单缺失视为空清单() {
  const root = i_createFixture({ 'package.json': f_manifest() });
  try {
    f_rule();
    // 输入：无 atb 字段的清单 + 清单外读取
    const messages = f_lint(root, "const any = process.env.ATB_ANY;\n");
    // 预期 1：空清单口径下未声明读取照报
    assert.equal(messages.length, 1, '清单缺失应按空清单判定并报告');
    assert.ok(messages[0].message.includes('ATB_ANY'), '消息应包含变量名 ATB_ANY');
  } finally { fs.t_unmock(); }
});

/** 场景：清单形态非法（envVars 为字符串）时规则明确报错而非静默放行（SPEC-02）。
 * 输入：atb.envVars 写成字符串 "ATB_X"，代码读取任意变量。
 * 预期：verify 抛错，错误消息点名 atb.envVars 的形态要求。
 * 单号：REQ-20261213-001
 */
test('清单形态非法明确报错', function test_清单形态非法明确报错() {
  const root = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', type: 'module', atb: { envVars: 'ATB_X' } }),
  });
  try {
    f_rule();
    // 输入：非法清单形态
    // 预期 1：装配时抛错并点名 atb.envVars
    assert.throws(() => f_lint(root, "const any = process.env.ATB_ANY;\n"), /atb\.envVars/, '非法清单应抛错并点名 atb.envVars');
  } finally { fs.t_unmock(); }
});

/** 场景：配置工厂对 JS 与 TS 两个文件家族默认接线本规则且严重级别均为 error（SPEC-03 方案 A）。
 * 输入：createConfig() 缺省产出。
 * 预期：JS 家族块（js/mjs/cjs）与 TS 家族块（ts/tsx）各接线一次 'atb/no-undeclared-env-vars': 'error'。
 * 单号：REQ-20261213-001
 */
test('工厂对 JS 与 TS 家族默认接线 error', function test_工厂默认接线_error() {
  f_rule();
  // 输入：缺省调用工厂，不传任何布局选项
  const config = createConfig();
  const blocks = config.filter(block => Object.hasOwn(block.rules || {}, 'atb/no-undeclared-env-vars'));
  // 预期 1：JS 与 TS 两个家族各产出一份同名规则块
  assert.equal(blocks.length, 2, '工厂应在 JS 与 TS 两个家族各接线本规则一次');
  const jsBlock = blocks.find(block => (block.files || []).includes('**/*.js'));
  const tsBlock = blocks.find(block => (block.files || []).includes('**/*.ts'));
  assert.ok(jsBlock, 'JS 家族块应覆盖 js/mjs/cjs');
  assert.ok(tsBlock, 'TS 家族块应覆盖 ts/tsx');
  assert.deepEqual(jsBlock.files, ['**/*.js', '**/*.mjs', '**/*.cjs'], 'JS 家族块应覆盖三扩展名');
  assert.deepEqual(tsBlock.files, ['**/*.ts', '**/*.tsx'], 'TS 家族块应覆盖两扩展名');
  // 预期 2：两家族同参同判，严重级别均为 error
  assert.equal(jsBlock.rules['atb/no-undeclared-env-vars'], 'error', 'JS 家族严重级别应为 error');
  assert.equal(tsBlock.rules['atb/no-undeclared-env-vars'], 'error', 'TS 家族严重级别应为 error');
});

/** 场景：不可解析的动态键不报告——静态边界（SPEC-05）。
 * 输入：process.env[参数名]，键在静态阶段无法求值。
 * 预期：0 条诊断，规则不猜测运行时变量名。
 * 单号：REQ-20261213-001
 */
test('不可解析动态键不报告', function test_不可解析动态键不报告() {
  const root = i_createFixture({ 'package.json': f_manifest([]) });
  try {
    f_rule();
    // 输入：以函数参数作方括号键
    const messages = f_lint(root, "function pick(name) { return process.env[name]; }\n");
    // 预期 1：动态键不猜测、不报告
    assert.deepEqual(messages, [], '不可解析的动态键不应报告');
  } finally { fs.t_unmock(); }
});

/** 场景：整对象操作（枚举、展开、整体传参）不报告——静态边界（SPEC-05）。
 * 输入：Object.keys(process.env)、展开副本、把 process.env 整体作为实参传递。
 * 预期：0 条诊断。
 * 单号：REQ-20261213-001
 */
test('整对象操作不报告', function test_整对象操作不报告() {
  const root = i_createFixture({ 'package.json': f_manifest([]) });
  try {
    f_rule();
    // 输入：三种整对象形态
    const messages = f_lint(root, "const names = Object.keys(process.env);\nconst copy = { ...process.env };\nfunction forward(all) { return all; }\nforward(process.env);\n");
    // 预期 1：整对象操作不点名任何变量、不报告
    assert.deepEqual(messages, [], '整对象操作不应报告');
  } finally { fs.t_unmock(); }
});

/** 场景：别名链（globalThis.process 与先存局部变量再访问）不报告——静态边界（SPEC-05）。
 * 输入：globalThis.process.env.ATB_ALIAS 读取；const env = process.env 后按别名读取。
 * 预期：0 条诊断。
 * 单号：REQ-20261213-001
 */
test('别名链访问不报告', function test_别名链访问不报告() {
  const root = i_createFixture({ 'package.json': f_manifest([]) });
  try {
    f_rule();
    // 输入：globalThis 链与局部变量别名两种形态
    const messages = f_lint(root, "const value = globalThis.process.env.ATB_ALIAS;\nconst env = process.env;\nconst other = env.ATB_ALIAS;\n");
    // 预期 1：别名链形态不报告
    assert.deepEqual(messages, [], '别名链访问不应报告');
  } finally { fs.t_unmock(); }
});
