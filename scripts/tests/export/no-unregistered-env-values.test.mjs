// REQ-20261217-002：经公开注册面与真实 Linter 检查未登记环境变量的读取——按名形态、解构、
// 整体读取与展开、动态键、登记放行、行内豁免与工厂接线；夹具源码不执行。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { Linter } from 'eslint';
import plugin from 'atb-eslint-plugin';
import { createConfig } from 'atb-eslint-plugin/config.mjs';
import tsEslint from 'typescript-eslint';
import { i_createFixture } from '../lint-fixture.mjs';

const RULE_ID = 'atb/no-unregistered-env-values';

// 私有：取本单规则的公开注册面；实现合入前为 undefined，各用例在此断言红灯。
function f_rule() {
  const rule = plugin.rules['no-unregistered-env-values'];
  assert.ok(rule, '规则 atb/no-unregistered-env-values 尚未在插件注册面实现');
  return rule;
}

// 私有：内存夹具 + 真实 Linter，按登记清单检查夹具源码的环境变量读取（只做静态检查，不执行受检代码）。
function f_verify(code, { filename = 'src/boot.mjs', entries = [], typescript = false, severity = 'error' } = {}) {
  const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
  try {
    const config = [{
      files: [typescript ? '**/*.ts' : '**/*.mjs'],
      plugins: { atb: { rules: { 'no-unregistered-env-values': f_rule() } } },
      rules: { [RULE_ID]: [severity, { entries }] },
      ...(typescript ? { languageOptions: { parser: tsEslint.parser } } : {}),
    }];
    return new Linter({ cwd: root }).verify(code, config, { filename: path.join(root, filename) });
  } finally { fs.t_unmock(); }
}

/** 场景：生产代码与测试代码统一受检，登记清单所在的根配置文件自身不受检（REQ-20261217-002 SC-01，SPEC-01）。
 * 输入：同一行 process.env.ATB_SERVE_PORT 点访问，分别落在 src/boot.mjs、scripts/tests 下的测试文件
 * 与根配置 eslint.config.mjs。
 * 预期：生产文件与测试文件各恰好 1 条 unregisteredEnvValue（不设排除配置），根配置文件 0 条。 */
test('生产与测试代码统一受检且根配置不检', function testScopedFacesCheckedUniformly() {
  const code = 'const port = process.env.ATB_SERVE_PORT;';
  const production = f_verify(code, { filename: 'src/boot.mjs' });
  assert.deepEqual(production.map(item => [item.ruleId, item.messageId]),
    [[RULE_ID, 'unregisteredEnvValue']],
    '生产文件中的未登记读取应报告 unregisteredEnvValue');
  const testFile = f_verify(code, { filename: 'scripts/tests/export/boot.test.mjs' });
  assert.deepEqual(testFile.map(item => item.messageId), ['unregisteredEnvValue'],
    '测试代码与生产代码统一检查，不设排除配置');
  const rootConfig = f_verify(code, { filename: 'eslint.config.mjs' });
  assert.deepEqual(rootConfig.map(item => item.messageId), [],
    '登记清单所在的根配置文件 eslint.config.mjs 自身不应受检');
});

/** 场景：TypeScript 源码同口径受检，类型断言包裹解包后识别（REQ-20261217-002 SC-02，SPEC-01）。
 * 输入：src/boot.ts 中直接点访问与 (process.env as NodeJS.ProcessEnv) 断言包裹后的点访问。
 * 预期：恰好 2 条 unregisteredEnvValue——TS 家族同一批规则，断言包裹不改变读取事实。 */
test('TypeScript 源码同口径受检', function testTsSourcesCheckedSameWay() {
  const code = [
    'const port: string = process.env.ATB_SERVE_PORT;',
    'const budget: string = (process.env as NodeJS.ProcessEnv).ATB_SERVE_BOOT_REAL_BUDGET_MS;',
  ].join('\n');
  const actual = f_verify(code, { filename: 'src/boot.ts', typescript: true });
  assert.deepEqual(actual.map(item => [item.ruleId, item.messageId]),
    [[RULE_ID, 'unregisteredEnvValue'], [RULE_ID, 'unregisteredEnvValue']],
    'TS 源码的点访问与断言包裹读取应各报一条 unregisteredEnvValue');
});

/** 场景：按名读取形态逐处核对（REQ-20261217-002 SC-03，SPEC-02）。
 * 输入：点访问、字符串字面量方括号键、无插值模板键、可选链四种形态读取未登记变量。
 * 预期：恰好 4 条 unregisteredEnvValue——四种写法都是对同一变量名的读取。 */
test('按名读取形态逐处报错', function testNamedReadFormsReported() {
  const code = [
    'const port = process.env.ATB_SERVE_PORT;',
    "const budget = process.env['ATB_SERVE_BOOT_REAL_BUDGET_MS'];",
    'const tag = process.env[`ATB_SERVE_TAG`];',
    'const flag = process.env?.ATB_SERVE_FLAG;',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => item.messageId),
    ['unregisteredEnvValue', 'unregisteredEnvValue', 'unregisteredEnvValue', 'unregisteredEnvValue'],
    '点访问、方括号字面量键、无插值模板键与可选链应各报一条 unregisteredEnvValue');
});

/** 场景：解构取值按变量名逐个核对，默认值与重命名不影响核对（REQ-20261217-002 SC-04，SPEC-02）。
 * 输入：一行解构三个变量——直接取值、带默认值取值、重命名取值，均未登记。
 * 预期：恰好 3 条 unregisteredEnvValue，消息分别点出三个变量名。 */
test('解构取值按变量名逐个核对', function testDestructuringCheckedPerName() {
  const code = [
    "const { ATB_SERVE_PORT, ATB_SERVE_HOST = '127.0.0.1', ATB_SERVE_LOG: logLevel } = process.env;",
    'console.log(ATB_SERVE_PORT, ATB_SERVE_HOST, logLevel);',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => item.messageId),
    ['unregisteredEnvValue', 'unregisteredEnvValue', 'unregisteredEnvValue'],
    '解构的三个变量名应各报一条 unregisteredEnvValue');
  const joined = actual.map(item => item.message).join('\n');
  for (const name of ['ATB_SERVE_PORT', 'ATB_SERVE_HOST', 'ATB_SERVE_LOG']) {
    assert.match(joined, new RegExp(name), `解构诊断应点出变量名 ${name}`);
  }
});

/** 场景：整体读取与展开无法核对具体变量名，按整体读取报错（REQ-20261217-002 SC-05，SPEC-03）。
 * 输入：整体赋值、作为实参传递、对象展开、in 存在性检查、带剩余成员的解构五种形态。
 * 预期：恰好 5 条 wholeEnvRead（带剩余成员的解构整条按整体读取报一次，不逐名核对），
 * 消息指引改写为按变量名读取并说明行内豁免口径。 */
test('整体读取与展开按整体读取报错', function testWholeReadAndSpreadReported() {
  const code = [
    'const snapshot = process.env;',
    'forward(process.env);',
    'const merged = { ...process.env };',
    "const has = 'ATB_SERVE_PORT' in process.env;",
    'const { ATB_SERVE_PORT, ...rest } = process.env;',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => item.messageId),
    Array.from({ length: 5 }, () => 'wholeEnvRead'),
    '五种整体读取形态应各报一条 wholeEnvRead');
  for (const message of actual) {
    assert.match(message.message, /整体读取/, '诊断应说明是整体读取 process.env');
    assert.match(message.message, /按变量名|逐个/, '诊断应指引改写为按变量名读取');
    assert.match(message.message, /行内豁免|豁免/, '诊断应说明确需整体读取时的行内豁免口径');
  }
});

/** 场景：动态键读取无法静态确定变量名，给出可操作诊断（REQ-20261217-002 SC-06，SPEC-04）。
 * 输入：let 变量键与函数形参键的方括号读取，同一份代码里再放一处字面量点访问作对照。
 * 预期：两处动态键各报一条 unstaticEnvRead（指引改字面量键或登记精确变量名），
 * 点访问报 unregisteredEnvValue——两类诊断不混淆。 */
test('动态键读取给出可操作诊断', function testDynamicKeyReadDiagnostic() {
  const code = [
    "let key = 'ATB_SERVE_PORT';",
    'const port = process.env[key];',
    'function f_read(name) { return process.env[name]; }',
    'const direct = process.env.ATB_SERVE_PORT;',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => item.messageId),
    ['unstaticEnvRead', 'unstaticEnvRead', 'unregisteredEnvValue'],
    '两处动态键应报 unstaticEnvRead，字面量点访问应报 unregisteredEnvValue');
  for (const message of actual.filter(item => item.messageId === 'unstaticEnvRead')) {
    assert.match(message.message, /静态/, '诊断应说明变量名无法静态确定');
    assert.match(message.message, /字面量|登记/, '诊断应给出字面量键或登记指引');
  }
});

/** 场景：未登记诊断点出变量名、固定话术与读取位置，多处读取逐处报告（REQ-20261217-002 SC-07，SPEC-05）。
 * 输入：同一未登记变量 ATB_SERVE_PORT 在相邻两行各读取一次。
 * 预期：恰好 2 条 unregisteredEnvValue，定位分别在第 1、2 行（文件位置由 ESLint 报告自带），
 * 每条消息含变量名与「未登记，请先加入清单」。 */
test('未登记诊断点出变量名与读取位置', function testUnregisteredMessageContentAndLocation() {
  const code = [
    'const port = process.env.ATB_SERVE_PORT;',
    'const retry = process.env.ATB_SERVE_PORT;',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => [item.ruleId, item.messageId]),
    [[RULE_ID, 'unregisteredEnvValue'], [RULE_ID, 'unregisteredEnvValue']],
    '同一变量的两处读取应逐处报告');
  assert.deepEqual(actual.map(item => item.line), [1, 2], '诊断应定位在各读取行');
  for (const item of actual) {
    assert.ok(item.column > 0, '诊断应给出列位置');
    assert.match(item.message, /ATB_SERVE_PORT/, '诊断应点出变量名');
    assert.match(item.message, /未登记，请先加入清单/, '诊断应含固定话术「未登记，请先加入清单」');
    assert.match(item.message, /entries|用途/, '诊断应给出登记指引');
  }
});

/** 场景：登记变量项目级放行且精确匹配（REQ-20261217-002 SC-08，SPEC-06）。
 * 输入：entries 登记 ATB_SERVE_PORT；登记文件读它并另读未登记的 ATB_SERVE_ZONE 与
 * 大小写不同的 atb_serve_port；另一文件只读登记变量。
 * 预期：登记文件恰好 2 条（未登记与大小写不同者照报）；另一文件 0 条——登记不绑定文件，
 * 变量名精确匹配区分大小写。 */
test('登记变量项目级放行且精确匹配', function testRegisteredNamesAllowedProjectWide() {
  const entries = [{ name: 'ATB_SERVE_PORT', description: '服务监听端口：测试夹具声明' }];
  const code = [
    'const port = process.env.ATB_SERVE_PORT;',
    'const zone = process.env.ATB_SERVE_ZONE;',
    'const lower = process.env.atb_serve_port;',
  ].join('\n');
  const home = f_verify(code, { entries, filename: 'src/boot.mjs' });
  assert.deepEqual(home.map(item => item.messageId), ['unregisteredEnvValue', 'unregisteredEnvValue'],
    '已登记变量放行，未登记与大小写不同的变量名照报');
  const away = f_verify('const port = process.env.ATB_SERVE_PORT;', { entries, filename: 'src/worker/queue.mjs' });
  assert.deepEqual(away.map(item => item.messageId), [],
    '登记清单项目级生效：任一文件读已登记变量都放行');
});

/** 场景：登记项缺变量名、缺用途说明或重复登记被拒绝（REQ-20261217-002 SC-09，SPEC-06）。
 * 输入：缺 description、缺 name、重复登记同一变量名三种清单。
 * 预期：三种清单都以明确的选项校验错误拒绝装配，错误分别点名用途说明、变量名与重复登记。 */
test('登记项校验缺一不可且拒绝重复', function testEntryValidationFailLoud() {
  assert.throws(() => f_verify('const port = process.env.ATB_SERVE_PORT;', {
    entries: [{ name: 'ATB_SERVE_PORT' }],
  }), /description|用途/, '缺用途说明（description）的登记项应以明确错误拒绝');
  assert.throws(() => f_verify('const port = process.env.ATB_SERVE_PORT;', {
    entries: [{ description: '只有用途说明，没有变量名' }],
  }), /name|变量名/, '缺变量名（name）的登记项应以明确错误拒绝');
  assert.throws(() => f_verify('const port = process.env.ATB_SERVE_PORT;', {
    entries: [
      { name: 'ATB_SERVE_PORT', description: '服务监听端口：测试夹具声明' },
      { name: 'ATB_SERVE_PORT', description: '重复登记的第二个条目' },
    ],
  }), /重复/, '重复登记同一变量名应以明确错误拒绝');
});

/** 场景：行内豁免按位置放行确需的整体读取（REQ-20261217-002 SC-10，SPEC-07）。
 * 输入：整体赋值上一行加 eslint-disable-next-line 指向本规则并写明理由，下一行对象展开不加豁免。
 * 预期：恰好 1 条 wholeEnvRead 且定位在未豁免的展开行——豁免逐位置生效，不波及他处。 */
test('行内豁免按位置放行整体读取', function testInlineExemptionForWholeRead() {
  const code = [
    '// eslint-disable-next-line atb/no-unregistered-env-values -- 确需整体读取：透传给子进程环境',
    'const snapshot = process.env;',
    'const merged = { ...process.env };',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => [item.messageId, item.line]),
    [['wholeEnvRead', 3]],
    '豁免行放行，未豁免的整体读取仍应在原行报告');
});

/** 场景：局部遮蔽 process 与非 env 对象的成员访问不检查（REQ-20261217-002 SC-11，SPEC-08）。
 * 输入：const 与形参遮蔽 process 后读 env 成员、普通对象的 env 属性成员访问、无 env 代码。
 * 预期：0 条消息——遮蔽后的对象与普通对象都不是 process.env，规则不猜测。 */
test('遮蔽与普通对象成员访问放行', function testAdjacentScenariosAllowed() {
  const code = [
    "const process = { env: { ATB_SERVE_PORT: '3000' } };",
    'const port = process.env.ATB_SERVE_PORT;',
    'function f_boot(process) { return process.env.ATB_SERVE_BOOT_REAL_BUDGET_MS; }',
    'const payload = { env: { ATB_SERVE_ZONE: "edge" } };',
    'const zone = payload.env.ATB_SERVE_ZONE;',
    'const plain = "no-env-here";',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => item.messageId), [],
    '局部遮蔽 process 与普通对象的 env 成员访问不应报告');
});

/** 场景：severity 可配置为 warn，规则不提供自动修复（REQ-20261217-002 SC-12，SPEC-09）。
 * 输入：规则以 warn 级别检查一处未登记读取；规则对象取自公开注册面。
 * 预期：恰好 1 条 severity 为 1（警告）的 unregisteredEnvValue，ruleId 指向本规则；
 * 规则 meta 未声明 fixable（本单不要求自动修复）。 */
test('severity 可配置且不提供自动修复', function testSeverityConfigurableNoAutofix() {
  const actual = f_verify('const port = process.env.ATB_SERVE_PORT;', { severity: 'warn' });
  assert.deepEqual(actual.map(item => [item.ruleId, item.messageId, item.severity]),
    [[RULE_ID, 'unregisteredEnvValue', 1]],
    'warn 级别下诊断 severity 应为 1');
  assert.ok(!f_rule().meta.fixable, '本规则不应提供自动修复能力');
});

/** 场景：工厂把 envEntries 登记清单透传给 JS 与 TS 两个受管家族块（REQ-20261217-002 SC-13，SPEC-10）。
 * 输入：createConfig({ envEntries })、createConfig({ envEntries: [] }) 与无参 createConfig。
 * 预期：传清单时 JS 家族块覆盖三扩展名、TS 家族块覆盖 ts/tsx，选项均为 { entries } 且级别 error；
 * 空清单同样接线（项目声明不使用环境变量）；未配置 envEntries 时本规则不接线。 */
test('工厂把登记清单透传给两个受管家族块', function testFactoryEnvEntriesWiring() {
  const entries = [{ name: 'ATB_SERVE_PORT', description: '服务监听端口：测试夹具声明' }];
  assert.doesNotThrow(() => createConfig({ envEntries: entries }),
    /不支持配置参数/, '工厂应接受 envEntries 登记选项');
  const wired = createConfig({ envEntries: entries });
  const jsBlock = wired.find(item => Array.isArray(item.files) && item.files.includes('**/*.mjs') && item.rules && item.rules[RULE_ID]);
  assert.ok(jsBlock, 'JS 家族受管块应接线本规则');
  assert.deepEqual(jsBlock.files, ['**/*.js', '**/*.mjs', '**/*.cjs'], 'JS 家族块应覆盖三种 JS 扩展名');
  assert.deepEqual(jsBlock.rules[RULE_ID], ['error', { entries }], 'JS 家族块应以 error 透传登记清单');
  const tsBlock = wired.find(item => Array.isArray(item.files) && item.files.includes('**/*.tsx') && item.rules && item.rules[RULE_ID]);
  assert.ok(tsBlock, 'TS 家族受管块应接线本规则');
  assert.deepEqual(tsBlock.files, ['**/*.ts', '**/*.tsx'], 'TS 家族块应覆盖 ts/tsx 两种扩展名');
  assert.deepEqual(tsBlock.rules[RULE_ID], ['error', { entries }], 'TS 家族块应以 error 透传登记清单');
  const emptyWired = createConfig({ envEntries: [] }).filter(item => item.rules && item.rules[RULE_ID]);
  assert.equal(emptyWired.length, 2, '空登记清单也应按「项目不使用环境变量」在两个家族各接线一块');
  assert.ok(wired.every(item => item.rules?.['atb/no-undeclared-env-vars'] !== 'error'),
    '使用 ESLint 登记清单时不应同时启用旧清单检查');
  const unwired = createConfig();
  assert.equal(unwired.some(item => item.rules && item.rules[RULE_ID]), false, '未配置 envEntries 时本规则不应接线');
});

/** 场景：README 与 API 文档中英文同步收录规则、登记方式与豁免口径（REQ-20261217-002 SC-14，SPEC-11）。
 * 输入：仓库根真实 README.md、README_en.md、API-export.md、API-export_en.md（lite-fs mock
 * 排除仓库根，读取透传真实文件），工厂入口真实可用。
 * 预期：四份文档均收录规则名 atb/no-unregistered-env-values；README 双语说明 envEntries
 * 登记选项（含用途说明字段）与整体读取的行内豁免口径。 */
test('README 与 API 文档中英文同步', function testDocsSyncZhEn() {
  i_createFixture({});
  try {
    assert.ok(Array.isArray(createConfig()), '接入说明所指向的工厂入口应真实可用');
    const readme = fs.readFileSync(new URL('../../../README.md', import.meta.url), 'utf8');
    assert.match(readme, /no-unregistered-env-values/, 'README 应收录本规则说明');
    assert.match(readme, /envEntries/, 'README 应说明工厂登记选项 envEntries');
    assert.match(readme, /envEntries[\s\S]{0,600}description/, '登记说明应含用途说明（description）字段');
    assert.match(readme, /行内豁免/, 'README 应说明整体读取的行内豁免口径');
    const readmeEn = fs.readFileSync(new URL('../../../README_en.md', import.meta.url), 'utf8');
    assert.match(readmeEn, /no-unregistered-env-values/, '英文 README 应同步收录本规则说明');
    assert.match(readmeEn, /envEntries/, '英文 README 应同步说明 envEntries');
    const api = fs.readFileSync(new URL('../../../API-export.md', import.meta.url), 'utf8');
    assert.match(api, /no-unregistered-env-values/, 'API 文档应收录本规则导出说明');
    const apiEn = fs.readFileSync(new URL('../../../API-export_en.md', import.meta.url), 'utf8');
    assert.match(apiEn, /no-unregistered-env-values/, '英文 API 文档应同步收录本规则导出说明');
  } finally { fs.t_unmock(); }
});

/** 场景：使用 ESLint 清单时，具名写入、更新和删除仍须登记。
 * 输入：通过规则入口检查赋值、自增和 delete。
 * 预期：三处未登记的变量操作各报告一次。
 * 单号：REQ-20261217-002。 */
test('环境变量写入和删除也查登记', function testEnvMutationsRequireRegistration() {
  const actual = f_verify("process.env.ATB_WRITE = '1'; process.env.ATB_COUNT++; delete process.env.ATB_CACHE;");
  assert.deepEqual(actual.map(item => item.messageId), Array(3).fill('unregisteredEnvValue'),
    '三处未登记的变量操作应各报告一次');
});
