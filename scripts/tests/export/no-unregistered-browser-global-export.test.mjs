// REQ-20261217-001：经公开注册面与真实 Linter 检查浏览器源码向页面全局的未登记写入，
// 登记入口的级别界线与生产消费约束；夹具源码不执行。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { Linter } from 'eslint';
import plugin from 'atb-eslint-plugin';
import { createConfig } from 'atb-eslint-plugin/config.mjs';
import tsEslint from 'typescript-eslint';
import { i_createFixture } from '../lint-fixture.mjs';

const RULE_ID = 'atb/no-unregistered-browser-global-export';

// 私有：取本单规则的公开注册面；实现合入前为 undefined，各用例在此断言红灯。
function f_rule() {
  const rule = plugin.rules['no-unregistered-browser-global-export'];
  assert.ok(rule, '规则 atb/no-unregistered-browser-global-export 尚未在插件注册面实现');
  return rule;
}

// 私有：内存夹具 + 真实 Linter，按登记入口检查浏览器源码样例（只做静态检查，不执行受检代码）。
function f_verify(code, { filename = 'preview/main.mjs', browserDir = 'preview', entries = [], typescript = false } = {}) {
  const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
  try {
    const config = [{
      files: [typescript ? '**/*.ts' : '**/*.mjs'],
      plugins: { atb: { rules: { 'no-unregistered-browser-global-export': f_rule() } } },
      rules: { [RULE_ID]: ['error', { browserDir, entries }] },
      ...(typescript ? { languageOptions: { parser: tsEslint.parser } } : {}),
    }];
    return new Linter({ cwd: root }).verify(code, config, { filename: path.join(root, filename) });
  } finally { fs.t_unmock(); }
}

// 私有：登记清单 shorthand——登记文件固定 preview/main.mjs，逐项补齐登记文件。
function f_entries(list) {
  return list.map(([property, description]) => ({ file: 'preview/main.mjs', property, description }));
}

/** 场景：浏览器源码向页面全局写入未登记接口时按写入处逐条报错（REQ-20261217-001 SC-01，SPEC-01/05）。
 * 输入：preview/main.mjs 依次经 window、self、globalThis 方括号键、globalThis.window 链
 * 写入未登记的 __ 前缀自定义接口，值均为无前缀本地实现。
 * 预期：恰好 4 条消息，ruleId 均为 atb/no-unregistered-browser-global-export，
 * messageId 均为 unregisteredGlobalExport。 */
test('未登记的页面全局写入按根对象逐处报错', function testUnregisteredGlobalWritesReported() {
  const code = [
    'const build = () => ({ score: 1 });',
    'window.__game = build();',
    'self.__advance = build;',
    "globalThis['__render'] = build;",
    'globalThis.window.__score = 1;',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => [item.ruleId, item.messageId]),
    Array.from({ length: 4 }, () => [RULE_ID, 'unregisteredGlobalExport']),
    '四种页面全局根对象上的未登记写入应各报一条 unregisteredGlobalExport');
});

/** 场景：可静态追踪的本地别名与同一入口的覆写同样报错（REQ-20261217-001 SC-02，SPEC-01）。
 * 输入：const w = window 与 const g = globalThis.window 两个别名，经 w 写入同一属性两次（新增+覆写）、
 * 经 g 写入另一属性一次。
 * 预期：恰好 3 条 unregisteredGlobalExport——别名不改变根对象事实，覆写按第二次写入再报。 */
test('静态别名与覆写同样报错', function testAliasAndOverwriteReported() {
  const code = [
    'const w = window;',
    'w.__score = 0;',
    'w.__score = 1;',
    'const g = globalThis.window;',
    'g.__extra = 2;',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => [item.ruleId, item.messageId]),
    Array.from({ length: 3 }, () => [RULE_ID, 'unregisteredGlobalExport']),
    '别名上的未登记写入与覆写应逐处报告');
});

/** 场景：TypeScript 类型断言包裹的根对象不改变检查结果（REQ-20261217-001 SC-03，SPEC-01/02）。
 * 输入：preview/page.ts 中 (window as any).__game 赋值与 (w as any).__peek 别名赋值。
 * 预期：恰好 2 条 unregisteredGlobalExport——断言包裹按解包后的页面全局根识别。 */
test('TypeScript 断言包裹的写入照报', function testTsAssertionWriteReported() {
  const code = [
    '(window as any).__game = {};',
    'const w = window as unknown;',
    '(w as any).__peek = 1;',
  ].join('\n');
  const actual = f_verify(code, { filename: 'preview/page.ts', typescript: true });
  assert.deepEqual(actual.map(item => [item.ruleId, item.messageId]),
    Array.from({ length: 2 }, () => [RULE_ID, 'unregisteredGlobalExport']),
    'TS 类型断言包裹的页面全局写入应照常报告');
});

/** 场景：复合赋值与自增属于覆写形态（REQ-20261217-001 SC-04，SPEC-02）。
 * 输入：window.__count 的 = 赋值、+= 复合赋值与 -- 自增。
 * 预期：恰好 3 条 unregisteredGlobalExport——三种写法都是对未登记全局的写入。 */
test('复合赋值与自增按覆写报错', function testCompoundWriteReported() {
  const code = [
    'window.__count = 0;',
    'window.__count += 1;',
    'window.__count--;',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => [item.ruleId, item.messageId]),
    Array.from({ length: 3 }, () => [RULE_ID, 'unregisteredGlobalExport']),
    '复合赋值与自增应按未登记覆写报告');
});

/** 场景：无法静态确定属性名的写入给出可操作诊断（REQ-20261217-001 SC-05，SPEC-02）。
 * 输入：let 绑定键的方括号赋值、函数形参键的方括号赋值、defineProperty 动态键、
 * Object.assign 非字面量来源。
 * 预期：恰好 4 条 messageId 均为 unstaticGlobalWrite，消息说明属性名无法静态确定并给出
 * 字面量写法或登记的指引。 */
test('无法静态确定的写入给出可操作诊断', function testUnstaticWriteDiagnostic() {
  const code = [
    'let dynamic = "__a";',
    'window[dynamic] = {};',
    'function f_write(seed) { window[seed] = {}; }',
    'Object.defineProperty(window, dynamic, { value: 1 });',
    'const merged = { __b: 1 };',
    'Object.assign(window, merged);',
    'f_write("x");',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => item.messageId),
    Array.from({ length: 4 }, () => 'unstaticGlobalWrite'),
    '动态键与非字面量来源的写入应各报一条 unstaticGlobalWrite');
  for (const message of actual) {
    assert.match(message.message, /静态/, '诊断应说明属性名无法静态确定');
    assert.match(message.message, /字面量|登记/, '诊断应给出字面量写法或登记指引');
  }
});

/** 场景：登记入口仅在登记文件放行，他处同名写入照报（REQ-20261217-001 SC-06，SPEC-03；下游
 * idiom-defense 的 t_ 只读观察入口场景）。输入：entries 登记 preview/main.mjs 的
 * t_idiomObservation（说明用途）；登记文件写该入口+__game，另一文件写同名两个。
 * 预期：登记文件恰好 1 条（__game 未登记）；另一文件 2 条——登记不随属性名全局生效。 */
test('登记入口仅在登记文件放行', function testRegisteredEntryAllowedPerFile() {
  const entries = f_entries([['t_idiomObservation', '测试只读观察快照：游戏状态快照供测试读取']]);
  const code = [
    'function f_snapshot() { return { state: 1 }; }',
    'window.t_idiomObservation = f_snapshot();',
    'window.__game = f_snapshot();',
  ].join('\n');
  const home = f_verify(code, { entries });
  assert.deepEqual(home.map(item => [item.ruleId, item.messageId]),
    [[RULE_ID, 'unregisteredGlobalExport']],
    '登记文件内已登记入口放行，未登记的 __game 照报');
  const away = f_verify(code, { filename: 'preview/other.mjs', entries });
  assert.deepEqual(away.map(item => item.messageId),
    ['unregisteredGlobalExport', 'unregisteredGlobalExport'],
    '登记文件之外的同类写入应全部报告');
});

/** 场景：登记项缺用途说明被拒绝（REQ-20261217-001 SC-07，SPEC-03）。
 * 输入：entries 项只给 file 与 property，缺 description。
 * 预期：规则以明确的选项校验错误拒绝装配，错误信息点名用途说明（description）。 */
test('登记项缺用途说明被拒绝', function testEntryDescriptionRequired() {
  assert.throws(() => f_verify('window.t_obs = 1;', {
    entries: [{ file: 'preview/main.mjs', property: 't_obs' }],
  }), /description|用途/, '缺用途说明的登记项应以明确错误拒绝');
});

/** 场景：生产浏览器源码消费 t_ 入口报错（REQ-20261217-001 SC-08，SPEC-06）。
 * 输入：登记 t_idiomObservation 后，生产文件 preview/main.mjs 只读取
 * window.t_idiomObservation（不写入）。
 * 预期：恰好 1 条 testOnlyGlobalConsumed，消息指明违反 atb/no-out-of-level-access 的
 * t_ 生产消费禁令。 */
test('生产代码消费测试专用入口报错', function testProductionConsumeTestEntryReported() {
  const entries = f_entries([['t_idiomObservation', '测试只读观察快照：游戏状态快照供测试读取']]);
  const code = [
    'const obs = window.t_idiomObservation;',
    'console.log(obs && obs.state);',
  ].join('\n');
  const actual = f_verify(code, { entries });
  assert.deepEqual(actual.map(item => item.messageId), ['testOnlyGlobalConsumed'],
    '生产文件读取 t_ 入口应报告 testOnlyGlobalConsumed');
  assert.match(actual[0].message, /no-out-of-level-access/, '诊断应指明违反 no-out-of-level-access 约束');
});

/** 场景：已登记入口的属性名未声明级别被拒绝（REQ-20261217-001 SC-09，SPEC-05；下游
 * __idiomObservation 改名场景）。输入：entries 登记 __idiomObservation（双下划线形态，
 * 既非公开接口也非 i_）并写入。
 * 预期：恰好 1 条 unnamedLevelGlobalExport，消息说明测试专用入口必须以 t_ 开头。 */
test('已登记入口未声明级别被拒绝', function testUnnamedLevelEntryRejected() {
  const entries = f_entries([['__idiomObservation', '测试只读观察快照：改名前的旧名称形态']]);
  const actual = f_verify('window.__idiomObservation = { state: 1 };', { entries });
  assert.deepEqual(actual.map(item => [item.ruleId, item.messageId]),
    [[RULE_ID, 'unnamedLevelGlobalExport']],
    '双下划线形态的登记入口应报 unnamedLevelGlobalExport');
  assert.match(actual[0].message, /t_/, '诊断应说明测试专用入口必须以 t_ 开头');
});

/** 场景：文件私有 f_ 不能出现在页面全局导出面（REQ-20261217-001 SC-10，SPEC-04）。
 * 输入：f_ 属性名赋值、已登记 t_obs 句柄直挂 f_ 实现、已登记 t_other 句柄的对象字面量
 * f_ 成员键、Object.assign 字面量的 f_ 成员键。
 * 预期：恰好 4 条 filePrivateGlobalExport，消息均指明违反 atb/no-wrong-access-level 的
 * 文件私有界线；已登记句柄本身不再叠加未登记诊断。 */
test('文件私有接口不能挂上页面全局', function testFilePrivateExportOnGlobalReported() {
  const entries = f_entries([
    ['t_obs', '测试观察句柄：构造诊断样本用'],
    ['t_other', '测试观察句柄：构造诊断样本用'],
  ]);
  const code = [
    'function f_impl() { return 1; }',
    'window.f_cache = {};',
    'window.t_obs = f_impl;',
    'window.t_other = { f_fmt: f_impl };',
    'Object.assign(window, { f_extra: f_impl });',
  ].join('\n');
  const actual = f_verify(code, { entries });
  assert.deepEqual(actual.map(item => [item.ruleId, item.messageId]),
    Array.from({ length: 4 }, () => [RULE_ID, 'filePrivateGlobalExport']),
    'f_ 属性名、f_ 实现直挂、字面量 f_ 成员键应各报一条 filePrivateGlobalExport');
  for (const message of actual) {
    assert.match(message.message, /no-wrong-access-level/, '诊断应指明违反 no-wrong-access-level 约束');
  }
});

/** 场景：已登记句柄的对象字面量成员按级别相干核验（REQ-20261217-001 SC-11，SPEC-04）。
 * 输入：t_ 句柄挂 i_ 成员、公开句柄挂 t_ 成员、i_ 句柄挂 t_ 成员；同级别成员、无前缀成员
 * 与 PascalCase 分派键不核级。
 * 预期：恰好 3 条 globalHandleLevelExceed，消息指明违反 atb/no-wrong-access-level 的
 * 返回面相干约束；同级别与随句柄成员放行。 */
test('登记句柄的成员按级别相干核验', function testHandleMemberLevelCoherence() {
  const entries = f_entries([
    ['t_obs', '测试观察句柄：构造诊断样本用'],
    ['i_state', '包内协作状态：页内共享'],
    ['gameApi', '公开页面接口：场景入口'],
  ]);
  const code = [
    'window.t_obs = { i_secret: 1, plain: 2, Render: 3 };',
    'window.gameApi = { t_hidden: 4 };',
    'window.i_state = { t_flag: 5, i_inner: 6, plain: 7 };',
  ].join('\n');
  const actual = f_verify(code, { entries });
  assert.deepEqual(actual.map(item => item.messageId),
    ['globalHandleLevelExceed', 'globalHandleLevelExceed', 'globalHandleLevelExceed'],
    '越出句柄受众的 i_/t_ 成员应各报一条 globalHandleLevelExceed');
  for (const message of actual) {
    assert.match(message.message, /no-wrong-access-level/, '诊断应指明违反 no-wrong-access-level 约束');
  }
});

/** 场景：局部遮蔽、浏览器内置属性与只读访问放行，Node 宿主侧文件不受检（REQ-20261217-001
 * SC-12，SPEC-07）。输入：browserDir 内的 window.name/onload/location 写入、形参遮蔽
 * window 与 self 后写入、全局只读访问与别名读取；同一写入落在 browserDir 外的宿主文件。
 * 预期：两次检查均为 0 条消息。 */
test('遮蔽内置与只读访问等相邻场景放行', function testAdjacentScenariosAllowed() {
  const code = [
    "window.name = 'frame-a';",
    'window.onload = () => {};',
    "window.location = '/next';",
    'function render(window) { window.__game = { score: 1 }; return window.__game; }',
    'const shadowSelf = function (self) { self.__mark = 1; return self.__mark; };',
    'const game = window.__game;',
    'const w2 = window;',
    'console.log(w2.__game, game, render({}), shadowSelf({}));',
  ].join('\n');
  const browser = f_verify(code);
  assert.deepEqual(browser.map(item => item.messageId), [],
    '内置属性写入、局部遮蔽后的写入与只读访问不应报告');
  const host = f_verify(code, { filename: 'scripts/main.mjs' });
  assert.deepEqual(host.map(item => item.messageId), [],
    'browserDir 之外的 Node 宿主侧文件不应受检');
});

/** 场景：开发构建条件分支内的写入同样受检（REQ-20261217-001 SC-13，SPEC-07）。
 * 输入：if 条件成立分支中向页面全局写入未登记的调试面板。
 * 预期：恰好 1 条 unregisteredGlobalExport——条件分支不构成豁免。 */
test('开发构建条件分支内的写入照报', function testConditionalWriteReported() {
  const code = [
    'const DEV = true;',
    'if (DEV) { window.__debugPanel = { open: false }; }',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => [item.ruleId, item.messageId]),
    [[RULE_ID, 'unregisteredGlobalExport']],
    '开发构建分支内的未登记写入应照常报告');
});

/** 场景：工厂把登记清单透传给浏览器目录专属规则块（REQ-20261217-001 SC-14，SPEC-08）。
 * 输入：createConfig({ browserDir: 'preview', browserGlobalEntries })、createConfig({ browserDir: 'preview' })
 * 与无参 createConfig。
 * 预期：browserDir 配置下 JS 家族块覆盖三扩展名、TS 家族块覆盖 ts/tsx，选项均为
 * { browserDir, entries } 且级别 error；未配置 browserDir 时本规则不接线。 */
test('工厂把登记清单透传给浏览器目录专属块', function testFactoryWiringPassthrough() {
  const entries = [{ file: 'preview/main.mjs', property: 't_idiomObservation', description: '测试只读观察快照：游戏状态快照供测试读取' }];
  assert.doesNotThrow(() => createConfig({ browserDir: 'preview', browserGlobalEntries: entries }),
    /不支持配置参数/, '工厂应接受 browserGlobalEntries 登记选项');
  const wired = createConfig({ browserDir: 'preview', browserGlobalEntries: entries });
  const jsBlock = wired.find(item => (item.files || []).includes('preview/**/*.mjs') && item.rules && item.rules[RULE_ID]);
  assert.ok(jsBlock, 'JS 家族浏览器目录专属块应接线本规则');
  assert.deepEqual(jsBlock.files, ['preview/**/*.js', 'preview/**/*.mjs', 'preview/**/*.cjs'], 'JS 家族块应覆盖浏览器目录三种 JS 扩展名');
  assert.deepEqual(jsBlock.rules[RULE_ID], ['error', { browserDir: 'preview', entries }], 'JS 家族块应以 error 透传 browserDir 与登记清单');
  const tsBlock = wired.find(item => (item.files || []).includes('preview/**/*.ts') && item.rules && item.rules[RULE_ID]);
  assert.ok(tsBlock, 'TS 家族浏览器目录专属块应接线本规则');
  assert.deepEqual(tsBlock.files, ['preview/**/*.ts', 'preview/**/*.tsx'], 'TS 家族块应覆盖浏览器目录 ts/tsx');
  const defaultEntries = createConfig({ browserDir: 'preview' }).filter(item => item.rules && item.rules[RULE_ID]);
  assert.equal(defaultEntries.length, 2, '未传登记清单时应按空清单在两个家族各接线一块');
  const unwired = createConfig();
  assert.equal(unwired.some(item => item.rules && item.rules[RULE_ID]), false, '未配置 browserDir 时本规则不应接线');
});

/** 场景：README 说明规则、登记方式与迁移示例（REQ-20261217-001 SC-15，SPEC-09）。
 * 输入：仓库根真实 README.md（lite-fs mock 排除仓库根，读取透传真实文件），工厂入口真实可用。
 * 预期：README 收录规则名与工厂登记选项 browserGlobalEntries，登记说明含 t_ 前缀的
 * 测试专用入口示例，迁移示例说明用模块导入替代业务全局。 */
test('README 说明登记方式与迁移示例', function testReadmeDocumentsRegistration() {
  i_createFixture({});
  try {
    assert.ok(Array.isArray(createConfig()), '接入说明所指向的工厂入口应真实可用');
    const readme = fs.readFileSync(new URL('../../../README.md', import.meta.url), 'utf8');
    assert.match(readme, /no-unregistered-browser-global-export/, 'README 应收录本规则说明');
    assert.match(readme, /browserGlobalEntries/, 'README 应说明工厂登记选项 browserGlobalEntries');
    assert.match(readme, /browserGlobalEntries[\s\S]{0,600}t_[A-Za-z]/, '登记说明应含 t_ 前缀的测试专用入口示例');
    assert.match(readme, /模块导入替代|改用模块导入/, '迁移示例应说明用模块导入替代业务全局');
  } finally { fs.t_unmock(); }
});
