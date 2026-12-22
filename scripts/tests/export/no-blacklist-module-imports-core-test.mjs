// 经公共规则和真实 Linter 检查原生环境入口，样例源码不执行。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { Linter } from 'eslint';
import plugin from 'atb-eslint-plugin';
import { createConfig } from 'atb-eslint-plugin/config.mjs';
import { i_createFixture } from '../lint-fixture.mjs';

const f_CASES = [
  ['生产 fs', "import fs from 'node:fs';", ['deniedModule']],
  ['工具 fs', "import 'fs';", ['deniedModule'], 'tools/build.mjs'],
  ['测试 fs', "import fs from 'fs';", ['deniedModule'], 'scripts/tests/export/a.test.mjs'],
  ['promises 子路径', "import 'node:fs/promises';", ['deniedModule']],
  ['网络与进程', "import 'http'; import 'net'; import 'worker_threads';", ['deniedModule', 'deniedModule', 'deniedModule']],
  ['带前缀的数据库模块', "import 'node:sqlite';", ['deniedModule']],
  ['计算与框架', "import path from 'node:path'; import { URL } from 'node:url'; import { test } from 'node:test'; import assert from 'node:assert/strict';", []],
  ['lite 门面', "import fs from 'litenvi-node/lite-fs.mjs';", []],
  ['原生 timers 裸名', "import {setTimeout} from 'timers';", ['deniedModule']],
  ['原生 timers 前缀', "import timers from 'node:timers';", ['deniedModule']],
  ['原生 timers promises 子路径', "import 'node:timers/promises';", ['deniedModule']],
  ['lite-timer 应保持允许导入', "import timer from 'litenvi-node/lite-timer.mjs';", []],
  ['再导出', "export { readFile } from 'fs'; export * from 'node:http';", ['deniedModule', 'deniedModule']],
  ['静态动态导入', "const name = 'node:' + 'fs'; import(name);", ['deniedModule']],
  ['模板模块名', "const suffix = 'fs'; import(`node:${suffix}`);", ['deniedModule']],
  ['循环模块名不溢出', 'const first = second; const second = first; import(first);', []],
  ['未知普通动态导入保留静态边界', 'function load(name) { return import(name); }', []],
  ['require', "require('fs');", ['deniedModule']],
  ['require 别名', "const load = require; load('net');", ['deniedModule']],
  ['影子 require', "function run(require) { require('fs'); }", []],
  ['createRequire 别名', "import { createRequire as make } from 'node:module'; const load = make(import.meta.url); load('node:fs');", ['deniedModule']],
  ['module.require', "module.require('node:fs');", ['deniedModule']],
  ['getBuiltinModule', "process.getBuiltinModule('fs');", ['deniedModule']],
  ['getBuiltinModule 别名', "const { getBuiltinModule: load } = process; load('fs');", ['deniedModule']],
  ['进程对象别名', "const proc = process; proc['getBuiltinModule']('fs');", ['deniedModule']],
  ['内置加载器 call', "process.getBuiltinModule.call(process, 'fs');", ['deniedModule']],
  ['内置加载器 apply', "process.getBuiltinModule.apply(process, ['fs']);", ['deniedModule']],
  ['绑定加载器和目标', "const load = process.getBuiltinModule.bind(process, 'fs'); load();", ['deniedModule']],
  ['globalThis process', "globalThis.process.getBuiltinModule('node:http');", ['deniedModule']],
  ['未知内置模块名', 'function run(name) { return process.getBuiltinModule(name); }', ['unknownBuiltin']],
  ['影子 process', "function run(process) { return process.getBuiltinModule('fs'); }", []],
  ['非环境内置模块', "process.getBuiltinModule('path');", []],
  ['自定义黑名单叠加', "import 'blocked';", ['deniedModule'], 'scripts/main.mjs', { deniedModules: ['blocked'] }],
  ['普通包子路径连带', "import 'blocked/subpath';", ['deniedModule'], 'scripts/main.mjs', { deniedModules: ['blocked'] }],
  ['子路径黑名单不向上扩大', "import 'allowed';", [], 'scripts/main.mjs', { deniedModules: ['allowed/subpath'] }],
  ['字符串和注释不当作导入', "const text = \"import 'node:fs'\"; // require('http')", []],
  ['不能用空黑名单关闭环境约束', "import 'node:fs';", ['deniedModule'], 'scripts/main.mjs', { deniedModules: [] }],
  ['litenvi 底层 fs', "import 'node:fs';", [], 'scripts/lite-fs.mjs', {}, 'litenvi'],
  ['litenvi 浏览器门面可加载 Playwright', "import 'playwright';", [], 'scripts/lite-browser.mjs', {}, 'litenvi'],
  ['litenvi 子路径归一', "import 'fs/promises';", [], 'scripts/lite-fs.mjs', {}, 'litenvi'],
  ['HTTP 门面原生传输', "import 'node:http'; import 'node:https';", [], 'scripts/lite-http.mjs', {}, 'litenvi'],
  ['服务端门面原生监听', "import 'node:http';", [], 'scripts/lite-server.mjs', {}, 'litenvi'],
  ['OS 门面原生信息', "import 'node:os';", [], 'scripts/lite-os.mjs', {}, 'litenvi'],
  ['进程门面系统常量', "import 'node:os';", [], 'scripts/lite-process.mjs', {}, 'litenvi'],
  ['子进程门面必要调度', "import 'node:child_process'; import 'node:timers'; import 'node:os';", [], 'scripts/lite-child_process.mjs', {}, 'litenvi'],
  ['Node 执行器宿主边界', "import 'node:worker_threads'; import 'node:timers'; import 'node:child_process'; import 'node:http'; import 'node:https'; import 'node:net'; import 'node:tls';", [], 'scripts/lite-cmd-node.mjs', {}, 'litenvi'],
  ['OS 对照保留独立事实源', "import 'node:os';", [], 'scripts/tests/export/lite-os-core-test.mjs', {}, 'litenvi'],
  ['底层不扩大模块', "import 'node:net';", ['deniedModule'], 'scripts/lite-fs.mjs', {}, 'litenvi'],
  ['底层不扩大文件', "import 'node:fs';", ['deniedModule'], 'scripts/other.mjs', {}, 'litenvi'],
  ['原生对照内置授权', "import 'node:child_process';", [], 'scripts/tests/export/native-reference-core-test.mjs', {}, 'litenvi'],
  ['OS 对照不获进程权限', "import 'node:child_process';", ['deniedModule'], 'scripts/tests/export/lite-os-core-test.mjs', {}, 'litenvi'],
  ['普通项目同名文件不放行', "import 'node:fs';", ['deniedModule'], 'scripts/lite-fs.mjs'],
  ['相同公开结构不替代包名', "import 'node:fs';", ['deniedModule'], 'scripts/lite-fs.mjs', {}, 'other-package'],
  ['只冒用包名不放行', "import 'node:fs';", ['deniedModule'], 'scripts/lite-fs.mjs', {}, 'name-only'],
  ['无效包身份不放行且不崩溃', "import 'node:fs';", ['deniedModule'], 'scripts/lite-fs.mjs', {}, 'null'],
  ['嵌套普通包不继承权限', "import 'node:fs';", ['deniedModule'], 'scripts/lite-fs.mjs', {}, 'nested'],
  ['内置文件仍拦未知模块目标', 'function run(name) { return process.getBuiltinModule(name); }', ['unknownBuiltin'], 'scripts/lite-fs.mjs', {}, 'litenvi'],

];

for (const [name, code, expected, filename = 'scripts/main.mjs', options = {}, identity = 'ordinary'] of f_CASES) {
  /** 场景：统一原生环境入口约束覆盖所有自研代码，精确登记不扩权。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
  test(name, function testBlacklistModuleImports() {
    const root = i_createFixture({
      'package.json': JSON.stringify(identity === 'null' ? null : identity === 'ordinary' ? { name: 'fixture' } : identity === 'name-only' ? { name: 'litenvi-node', type: 'module' } : { name: identity === 'other-package' ? 'unrelated' : 'litenvi-node', type: 'module', exports: { './lite-*.mjs': './scripts/lite-*.mjs' } }),
      ...(identity === 'nested' ? { 'scripts/package.json': '{"name":"ordinary"}' } : {}),
    });
    try {
      const config = [{ files: ['**/*.mjs'], plugins: { atb: plugin }, rules: { 'atb/no-blacklist-module-imports': ['error', options] } }];
      const actual = new Linter({ cwd: root }).verify(code, config, { filename: path.join(root, filename) });
      assert.deepEqual(actual.map(item => item.messageId), expected, `${name}应按来源与精确授权报告`);
    } finally { fs.t_unmock(); }
  });
}

/** 场景：公共工厂统一接线，生产代码与测试代码使用同一规则。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
test('工厂接线覆盖全部 JS 并传递边界登记', function testBlacklistModuleFactory() {
  const config = createConfig();
  const block = config.find(item => item.rules?.['atb/no-blacklist-module-imports']);
  assert.deepEqual(block?.files, ['**/*.js', '**/*.mjs', '**/*.cjs'], '生产、测试和工具代码必须同域检查');
  assert.deepEqual(block?.rules['atb/no-blacklist-module-imports'][1], { deniedModules: ['node:fs', 'node:http', 'node:https', 'node:child_process', 'node:process'] }, '工厂缺省黑名单回归五个原生模块，playwright 由规则固定组承担');
  assert.ok(!config.some(item => item.rules?.['atb/no-native-environment-imports'] || item.rules?.['atb/no-blacklist-modules-in-test']), '旧规则名不能在默认配置中重复接线');
});

/** 场景：统一规则只保留项目根例外，不接受测试目录或分离的生产授权配置。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
test('统一规则拒绝已移除参数', function testRemovedBlacklistOptions() {
  const root = i_createFixture({ 'package.json': '{"name":"fixture"}' });
  try {
    for (const options of [{ testDir: 'scripts/tests' }, { nativeAdapters: [] }, { exceptionFilesAllowModules: [] }]) {
      const config = [{ files: ['**/*.mjs'], plugins: { atb: plugin }, rules: { 'atb/no-blacklist-module-imports': ['error', options] } }];
      assert.throws(() => new Linter({ cwd: root }).verify('', config, { filename: `${root}/scripts/main.mjs` }), /additional|unexpected|testDir|nativeAdapters|exceptionFilesAllowModules/, '移除的规则参数应明确拒绝');
    }
    assert.throws(() => createConfig({ exceptionFilesAllowModules: [] }), /不支持.*exceptionFilesAllowModules/, '工厂应拒绝可配置模块例外');
    assert.throws(() => createConfig({ nativeAdapters: [] }), /不支持.*nativeAdapters/, '工厂也应拒绝分离的生产授权参数');
  } finally { fs.t_unmock(); }
});

/** 场景：litenvi 同名文件的软链接指向包外时，不可继承真实底层的权限。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
test('越界软链接不能借用内置权限', function testBuiltinSymlinkBoundary() {
  const root = i_createFixture({ 'package.json': JSON.stringify({ name: 'litenvi-node', type: 'module', exports: { './lite-*.mjs': './scripts/lite-*.mjs' } }) });
  const outside = `${root}-outside`;
  try {
    fs.mkdirSync(`${root}/scripts`, { recursive: true });
    fs.mkdirSync(outside, { recursive: true });
    fs.writeFileSync(`${outside}/foreign.mjs`, '');
    fs.symlinkSync(`${outside}/foreign.mjs`, `${root}/scripts/lite-fs.mjs`);
    const config = [{ files: ['**/*.mjs'], plugins: { atb: plugin }, rules: { 'atb/no-blacklist-module-imports': 'error' } }];
    const result = new Linter({ cwd: root }).verify("import 'node:fs';", config, { filename: `${root}/scripts/lite-fs.mjs` });
    assert.deepEqual(result.map(item => item.messageId), ['deniedModule'], '包外源码不能通过同名软链接获得原生权限');
  } finally { fs.t_unmock(); }
});

// ---- REQ-20261216-002：playwright 进入规则固定环境组，任何配置下不可关闭 ----

// 私有：playwright 固定组用例的统一入口——夹具落内存卷，真实 Linter 按单一规则检查夹具源码；
// identity 与 f_CASES 表同口径：'litenvi' 生成内置包清单，其余为普通项目清单。
function f_moduleMessages(code, { filename = 'scripts/main.mjs', options = {}, identity = 'ordinary' } = {}) {
  const root = i_createFixture({
    'package.json': JSON.stringify(identity === 'litenvi' ? { name: 'litenvi-node', type: 'module', exports: { './lite-*.mjs': './scripts/lite-*.mjs' } } : { name: 'fixture' }),
  });
  try {
    const config = [{ files: ['**/*.mjs'], plugins: { atb: plugin }, rules: { 'atb/no-blacklist-module-imports': ['error', options] } }];
    return new Linter({ cwd: root }).verify(code, config, { filename: path.join(root, filename) });
  } finally { fs.t_unmock(); }
}

/** 场景：playwright 与原生环境模块同级，缺省选项即拦截（REQ-20261216-002 SC-01）。
 * 输入：普通项目生产文件直接静态导入 playwright，规则不传任何选项。
 * 预期：恰好 1 条诊断——规则 ID 为 atb/no-blacklist-module-imports，严重级别 error（severity 2），messageId 为 deniedModule。 */
test('缺省选项拦截 playwright', function testPlaywrightDeniedByDefault() {
  const actual = f_moduleMessages("import 'playwright';");
  assert.deepEqual(actual.map(item => [item.ruleId, item.severity, item.messageId]),
    [['atb/no-blacklist-module-imports', 2, 'deniedModule']], '缺省选项下直接加载 playwright 应报 deniedModule');
});

/** 场景：调用方传空黑名单关不掉 playwright，裸名与子路径同样命中（REQ-20261216-002 SC-02）。
 * 输入：deniedModules 为空数组，同一文件静态导入 playwright 与子路径 playwright/chromium。
 * 预期：恰好 2 条 deniedModule——固定环境组不受 deniedModules 清空影响，子路径连带拦截。 */
test('空黑名单关不掉 playwright 与子路径', function testPlaywrightNotDisablableByEmptyDeniedModules() {
  const actual = f_moduleMessages("import 'playwright'; import 'playwright/chromium';", { options: { deniedModules: [] } });
  assert.deepEqual(actual.map(item => item.messageId), ['deniedModule', 'deniedModule'], '空黑名单不能关闭 playwright 的固定拦截');
});

/** 场景：调用方传自定义黑名单（不含 playwright）也关不掉 playwright（REQ-20261216-002 SC-03）。
 * 输入：deniedModules 为 ['blocked']，生产文件静态导入 playwright。
 * 预期：恰好 1 条 deniedModule——固定环境组独立于调用方清单存在。 */
test('自定义黑名单不含 playwright 也关不掉', function testPlaywrightNotDisablableByCustomDeniedModules() {
  const actual = f_moduleMessages("import 'playwright';", { options: { deniedModules: ['blocked'] } });
  assert.deepEqual(actual.map(item => item.messageId), ['deniedModule'], '自定义黑名单不能关闭 playwright 的固定拦截');
});

/** 场景：require 与 getBuiltinModule 加载通道同样拦 playwright（REQ-20261216-002 SC-04）。
 * 输入：deniedModules 为空数组，require('playwright') 与 process.getBuiltinModule('playwright') 各一处。
 * 预期：恰好 2 条 deniedModule——固定组对所有加载通道生效，目标静态明确时不降级为 unknownBuiltin。 */
test('require 与 getBuiltinModule 加载 playwright 照拦', function testPlaywrightDeniedViaRequireAndBuiltinLoader() {
  const actual = f_moduleMessages("require('playwright'); process.getBuiltinModule('playwright');", { options: { deniedModules: [] } });
  assert.deepEqual(actual.map(item => item.messageId), ['deniedModule', 'deniedModule'], '加载器通道的 playwright 目标应被固定组拦截');
});

/** 场景：litenvi 内置浏览器门面是唯一例外，其余内置文件照拦（REQ-20261216-002 SC-05）。
 * 输入：litenvi 身份的 scripts/lite-fs.mjs 导入 playwright，规则不传任何选项。
 * 预期：恰好 1 条 deniedModule——例外只登记给 scripts/lite-browser.mjs。 */
test('litenvi 其他文件不能加载 playwright', function testPlaywrightDeniedInOtherLitenviFiles() {
  const actual = f_moduleMessages("import 'playwright';", { filename: 'scripts/lite-fs.mjs', identity: 'litenvi' });
  assert.deepEqual(actual.map(item => item.messageId), ['deniedModule'], 'litenvi 除浏览器门面外的文件加载 playwright 应报告');
});

/** 场景：普通项目同名 scripts/lite-browser.mjs 不获例外（REQ-20261216-002 SC-06）。
 * 输入：普通项目（非 litenvi-node 包）的同名文件导入 playwright，规则不传任何选项。
 * 预期：恰好 1 条 deniedModule——例外按真实包身份认定，同名文件不能借用。 */
test('普通项目同名浏览器文件不能加载 playwright', function testPlaywrightDeniedForSameNameFileInOrdinaryProject() {
  const actual = f_moduleMessages("import 'playwright';", { filename: 'scripts/lite-browser.mjs' });
  assert.deepEqual(actual.map(item => item.messageId), ['deniedModule'], '普通项目同名浏览器文件不能借用 litenvi 例外');
});

// ---- REQ-20261211-001：受管代码里对全局定时器的直接调用 ----

// 私有：全局定时器用例的统一入口——夹具落内存卷，真实 Linter 按单一规则检查夹具源码。
function f_timerMessages(code, { filename = 'scripts/main.mjs', options = {} } = {}) {
  const root = i_createFixture({ 'package.json': '{"name":"fixture"}' });
  try {
    const config = [{ files: ['**/*.mjs'], plugins: { atb: plugin }, rules: { 'atb/no-blacklist-module-imports': ['error', options] } }];
    return new Linter({ cwd: root }).verify(code, config, { filename: path.join(root, filename) });
  } finally { fs.t_unmock(); }
}

/** 场景：受管代码裸名调用六种全局定时器各报一条 globalTimer（REQ-20261211-001 SC-01）。
 * 输入：无任何导入与遮蔽的 setTimeout / setInterval / setImmediate / clearTimeout / clearInterval /
 * clearImmediate 裸名调用。
 * 预期：恰好 6 条消息，messageId 均为 globalTimer，规则 ID 均为 atb/no-blacklist-module-imports。 */
test('全局定时器裸名调用全部报错', function testGlobalTimerBareNamesReport() {
  const code = [
    'setTimeout(() => {}, 10);',
    'setInterval(() => {}, 10);',
    'setImmediate(() => {});',
    'clearTimeout({});',
    'clearInterval({});',
    'clearImmediate({});',
  ].join('\n');
  const actual = f_timerMessages(code);
  assert.deepEqual(actual.map(item => [item.ruleId, item.messageId]),
    Array.from({ length: 6 }, () => ['atb/no-blacklist-module-imports', 'globalTimer']),
    '六种裸名定时器调用应各报一条 globalTimer');
});

/** 场景：定时 Promise 夹具报出执行器里的 setTimeout（REQ-20261211-001 SC-02，验收标准第 6 条）。
 * 输入：new Promise 执行器内的裸名 setTimeout 等待。
 * 预期：恰好 1 条 globalTimer 消息。 */
test('定时 Promise 夹具报出 setTimeout', function testGlobalTimerPromiseFixtureReport() {
  const actual = f_timerMessages('const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));\n');
  assert.deepEqual(actual.map(item => [item.ruleId, item.messageId]),
    [['atb/no-blacklist-module-imports', 'globalTimer']], 'Promise 执行器内的裸名 setTimeout 应报一条');
});

/** 场景：globalThis / global 成员调用与方括号等价写法同样报错（REQ-20261211-001 SC-03）。
 * 输入：globalThis.setTimeout、globalThis['clearTimeout']（方括号字面量取属性）、global.setInterval。
 * 预期：恰好 3 条 globalTimer 消息（global 口径与 no-fixed-sleep-in-test 的宿主成员一致）。 */
test('全局对象成员调用报错', function testGlobalTimerMemberCallsReport() {
  const code = "globalThis.setTimeout(() => {}, 10);\nglobalThis['clearTimeout']();\nglobal.setInterval(() => {}, 10);\n";
  const actual = f_timerMessages(code);
  assert.deepEqual(actual.map(item => [item.ruleId, item.messageId]),
    Array.from({ length: 3 }, () => ['atb/no-blacklist-module-imports', 'globalTimer']),
    'globalThis/global 成员（含方括号字面量取属性）应各报一条');
});

/** 场景：从 lite-timer 显式导入的同名函数与本地别名照常放行（REQ-20261211-001 SC-04）。
 * 输入：litenvi-node/lite-timer.mjs 的具名导入 setTimeout 与别名导入 setInterval as every，各自调用。
 * 预期：0 条消息——import 绑定遮蔽裸名检查，按导入来源放行。 */
test('lite-timer 导入的同名函数与别名放行', function testGlobalTimerFacadeImportAllowed() {
  const code = "import { setTimeout } from 'litenvi-node/lite-timer.mjs';\nimport { setInterval as every } from 'litenvi-node/lite-timer.mjs';\nsetTimeout(() => {}, 10);\nevery(() => {}, 10);\n";
  const actual = f_timerMessages(code);
  assert.deepEqual(actual.map(item => item.messageId), [], 'lite-timer 导入（含本地别名）的同名函数不应报告');
});

/** 场景：本文件局部函数、参数与局部变量遮蔽同名定时器不报错（REQ-20261211-001 SC-05）。
 * 输入：同名函数声明并调用、函数参数遮蔽后调用、局部 const 遮蔽后调用。
 * 预期：0 条消息——本文件绑定优先，同名自定义实现不算全局定时器。 */
test('本文件局部函数参数与变量遮蔽放行', function testGlobalTimerLocalShadowAllowed() {
  const code = [
    'function setTimeout(fn, ms) { fn(ms); }',
    'function run(setTimeout) { setTimeout(() => {}, 10); }',
    'const clearInterval = () => {};',
    'clearInterval();',
    'setTimeout(() => {}, 10);',
    'run(() => {});',
  ].join('\n');
  const actual = f_timerMessages(code);
  assert.deepEqual(actual.map(item => item.messageId), [], '本文件定义的同名函数、参数与局部变量应遮蔽全局定时器检查');
});

/** 场景：配置 browserDir 后该目录不检查定时器调用、目录外照报（REQ-20261211-001 SC-06）。
 * 输入：同一份含裸名 setTimeout 与 globalThis.clearTimeout 的源码，分别在 browserDir 内外检查。
 * 预期：目录内 0 条消息；目录外 2 条 globalTimer。 */
test('browserDir 目录内放行目录外照报', function testGlobalTimerBrowserDirExempt() {
  const code = 'setTimeout(() => {}, 10);\nglobalThis.clearTimeout();\n';
  const inside = f_timerMessages(code, { filename: 'scripts/web/page.mjs', options: { browserDir: 'scripts/web' } });
  assert.deepEqual(inside.map(item => item.messageId), [], 'browserDir 目录内不应检查全局定时器调用');
  const outside = f_timerMessages(code, { filename: 'scripts/main.mjs', options: { browserDir: 'scripts/web' } });
  assert.deepEqual(outside.map(item => item.messageId), ['globalTimer', 'globalTimer'], 'browserDir 目录外照常检查');
});

/** 场景：未配置 browserDir（缺省空字符串）时没有任何目录被豁免（REQ-20261211-001 SC-07）。
 * 输入：与 SC-06 相同源码，规则选项为空，文件路径同为浏览器目录。
 * 预期：2 条 globalTimer 消息。 */
test('未配置 browserDir 时浏览器目录照报', function testGlobalTimerNoBrowserDirNoExempt() {
  const code = 'setTimeout(() => {}, 10);\nglobalThis.clearTimeout();\n';
  const actual = f_timerMessages(code, { filename: 'scripts/web/page.mjs' });
  assert.deepEqual(actual.map(item => item.messageId), ['globalTimer', 'globalTimer'], 'browserDir 缺省时没有任何目录被豁免');
});

/** 场景：报错信息说清「直接调用了全局定时器」与「改从 lite-timer 导入」两件事（REQ-20261211-001 SC-08）。
 * 输入：一处裸名 setTimeout 调用。
 * 预期：messageId globalTimer，消息点名函数名并给出 litenvi-node/lite-timer.mjs 指引。 */
test('报错信息说明全局定时器与 lite-timer 指引', function testGlobalTimerMessageExplainsFix() {
  const [message] = f_timerMessages('setTimeout(() => {}, 10);\n');
  assert.equal(message.messageId, 'globalTimer', '应命中全局定时器诊断');
  assert.match(message.message, /全局定时器/, '消息应说明这里直接调用了全局定时器');
  assert.match(message.message, /setTimeout/, '消息应点名被调用的定时器函数');
  assert.match(message.message, /litenvi-node\/lite-timer\.mjs/, '消息应说明应从 lite-timer 导入');
});

/** 场景：工厂把 browserDir 配置值原样透传给统一规则；缺省不传该键，既有选项形态不变
 * （REQ-20261211-001 SC-09，与 fixedSleepAllowedFiles 的条件接线同款）。
 * 输入：createConfig({ browserDir: 'scripts/web' }) 与无参 createConfig 的黑名单规则块选项。
 * 预期：配置值出现在选项对象；缺省选项只有 deniedModules 键。 */
test('工厂把 browserDir 配置值透传给统一规则', function testBlacklistFactoryBrowserDirPassthrough() {
  const withBrowser = createConfig({ browserDir: 'scripts/web' });
  assert.deepEqual(withBrowser.find(item => item.rules?.['atb/no-blacklist-module-imports'])?.rules['atb/no-blacklist-module-imports'][1],
    { deniedModules: ['node:fs', 'node:http', 'node:https', 'node:child_process', 'node:process'], browserDir: 'scripts/web' }, '工厂应把 browserDir 配置值透传给统一规则');
  assert.deepEqual(Object.keys(createConfig().find(item => item.rules?.['atb/no-blacklist-module-imports'])?.rules['atb/no-blacklist-module-imports'][1]),
    ['deniedModules'], '缺省不传 browserDir 键，既有选项形态保持不变');
});
