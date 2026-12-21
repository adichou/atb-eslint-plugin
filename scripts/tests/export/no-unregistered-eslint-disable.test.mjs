// REQ-20261215-002：经公开注册面与真实 Linter/ESLint 检查 ESLint 行内禁用指令的登记审查——
// 未登记行内禁用、整文件/范围禁用、无规则 ID 禁用、禁用本规则、重复与过期登记的完整矩阵；
// 夹具源码不执行，登记条目只进规则选项，不写项目源码。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { ESLint, Linter } from 'eslint';
import plugin from 'atb-eslint-plugin';
import { createConfig } from 'atb-eslint-plugin/config.mjs';
import tsEslint from 'typescript-eslint';
import { i_createFixture } from '../lint-fixture.mjs';

const RULE_ID = 'atb/no-unregistered-eslint-disable';

// 私有：断言本单规则在公开注册面可用；实现合入前为 undefined，各用例在此断言红灯。
function f_assertRuleRegistered() {
  assert.ok(plugin.rules['no-unregistered-eslint-disable'], '规则 atb/no-unregistered-eslint-disable 尚未在插件注册面实现');
}

// 私有：登记条目 shorthand——四个登记字段逐项显式给出，与 SPEC-06 的条目形态一致。
function f_entry(file, ruleId, line, description) {
  return { file, ruleId, line, description };
}

// 私有：按登记清单取工厂产出；实现合入前工厂不支持 eslintDisableEntries 参数，在此断言红灯
//（经 assert.fail 转为有效断言红灯，不把选项缺失伪装成环境错误）。
function f_configWithEntries(entries) {
  let config;
  try {
    config = createConfig({ eslintDisableEntries: entries });
  } catch (error) {
    assert.fail(`工厂应支持 eslintDisableEntries 登记选项，实际拒绝：${error.message}`);
  }
  return config;
}

// 私有：内存夹具 + 真实 Linter，按登记清单检查行内禁用指令（只做静态检查，不执行受检代码）；
// 注册完整真实 atb 插件——指令引用的 atb/no-silent-catch 等规则 ID 必须可解析，只注册本单规则时
// ESLint 会追加「rule not found」错误消息污染断言；同时关闭 ESLint 的未用指令报告
//（reportUnusedDisableDirectives 属官方独立机制，与本单被审规则无关，缺省 warn 会污染消息计数）；
// 返回常规诊断与 suppressedMessages（SPEC-04/05 角落口径经官方 suppressedMessages 核对）。
function f_verify(code, { filename = 'src/app.js', entries = [], extraRules = {} } = {}) {
  f_assertRuleRegistered();
  const typescript = /\.tsx?$/.test(filename);
  const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
  try {
    const config = [{
      files: typescript ? ['**/*.ts', '**/*.tsx'] : ['**/*.js', '**/*.mjs', '**/*.cjs'],
      ...(typescript ? { languageOptions: { parser: tsEslint.parser } } : {}),
      plugins: { atb: plugin },
      linterOptions: { reportUnusedDisableDirectives: 'off' },
      rules: { [RULE_ID]: ['error', { entries }], ...extraRules },
    }];
    const linter = new Linter({ cwd: root });
    const messages = linter.verify(code, config, { filename: path.join(root, filename) });
    return { messages, suppressed: linter.getSuppressedMessages() };
  } finally { fs.t_unmock(); }
}

// 私有：诊断按行、列排序后再映射，断言不依赖 ESLint 对同位置消息的排序策略。
const f_byLocation = (messages, pick = message => [message.ruleId, message.messageId]) =>
  [...messages].sort((a, b) => a.line - b.line || a.column - b.column).map(pick);

// ---------- SPEC-01：规则注册面与配置工厂默认接线 ----------

/** 场景：配置工厂默认在 JS 与 TS 两个受管家族以 error 接线本规则并透传登记清单（REQ-20261215-002 SC-01，SPEC-01）。
 * 输入：createConfig() 缺省调用与传入 eslintDisableEntries 清单的调用。
 * 预期：两家族各有一个含本规则的块（files 覆盖各自扩展名），缺省 entries 为空数组、传入时原样透传；
 * 非数组登记清单以明确错误拒绝。 */
test('配置工厂默认在两家族接线行内禁用审查', function testFactoryWiresDisableAuditForBothFamilies() {
  const config = createConfig();
  const jsBlock = config.find(block => Object.hasOwn(block.rules || {}, RULE_ID) && (block.files || []).includes('**/*.js'));
  const tsBlock = config.find(block => Object.hasOwn(block.rules || {}, RULE_ID) && (block.files || []).includes('**/*.ts'));
  assert.ok(jsBlock, 'JS 家族（js/mjs/cjs）应默认接线 atb/no-unregistered-eslint-disable');
  assert.ok(tsBlock, 'TS 家族（ts/tsx）应默认接线 atb/no-unregistered-eslint-disable');
  assert.deepEqual(jsBlock.rules[RULE_ID], ['error', { entries: [] }], '缺省登记清单时 JS 家族应以空 entries 接线');
  assert.deepEqual(tsBlock.rules[RULE_ID], ['error', { entries: [] }], '缺省登记清单时 TS 家族应以空 entries 接线');
  const entry = f_entry('src/app.js', 'atb/no-silent-catch', 'const value = 1;', '透传形态验证条目');
  const listedJs = f_configWithEntries([entry]).find(block => Object.hasOwn(block.rules || {}, RULE_ID) && (block.files || []).includes('**/*.js'));
  const listedTs = f_configWithEntries([entry]).find(block => Object.hasOwn(block.rules || {}, RULE_ID) && (block.files || []).includes('**/*.ts'));
  assert.deepEqual(listedJs.rules[RULE_ID], ['error', { entries: [entry] }], '登记清单应原样透传给 JS 家族规则块');
  assert.deepEqual(listedTs.rules[RULE_ID], ['error', { entries: [entry] }], '登记清单应原样透传给 TS 家族规则块');
  assert.throws(() => createConfig({ eslintDisableEntries: 'src/app.js' }), /eslintDisableEntries/, '非数组登记清单应在工厂层明确报错');
});

/** 场景：TS 家族真实解析面同样审查行内禁用（REQ-20261215-002 SC-02，SPEC-01/02）。
 * 输入：src/page.ts 首行以行注释写未登记的 eslint-disable-next-line atb/no-silent-catch。
 * 预期：恰好 1 条 unregisteredDisable，落在指令位置（第 1 行第 1 列），消息含被禁规则 ID。 */
test('TS 家族源码的未登记行内禁用照报', function testTsFamilyDirectivesAudited() {
  const code = '// eslint-disable-next-line atb/no-silent-catch\nconst value: number = 1;\n';
  const actual = f_verify(code, { filename: 'src/page.ts' });
  assert.deepEqual(f_byLocation(actual.messages), [[RULE_ID, 'unregisteredDisable']], 'TS 源码的未登记行内禁用应报 unregisteredDisable');
  assert.equal(actual.messages[0].line, 1, '诊断应落在指令所在行');
  assert.equal(actual.messages[0].column, 1, '诊断应落在指令起始列');
  assert.match(actual.messages[0].message, /atb\/no-silent-catch/, '诊断应标明被禁规则 ID');
});

// ---------- SPEC-02：未登记行内禁用报错且不能悄悄隐藏违规 ----------

/** 场景：未登记的 eslint-disable-line 不能悄悄隐藏底层违规（REQ-20261215-002 SC-03，SPEC-02）。
 * 输入：空 catch 上以行尾 disable-line 豁免 atb/no-silent-catch（未登记），并配置真实吞错规则作对照。
 * 预期：带指令时底层 swallowedError 被 ESLint 机制压入 suppressedMessages、本规则报 unregisteredDisable
 * 落在指令处（第 4 行第 20 列）；无指令对照下 swallowedError 真实存在——指令确实隐藏了违规，但隐藏行为被报出。 */
test('未登记行尾禁用被报出且底层违规不悄悄消失', function testUnregisteredDisableLineExposed() {
  const lines = [
    'function f_run() {}',
    'try {',
    '  f_run();',
    '} catch (error) {} // eslint-disable-line atb/no-silent-catch',
  ];
  const hidden = f_verify(lines.join('\n'), { extraRules: { 'atb/no-silent-catch': 'error' } });
  assert.deepEqual(f_byLocation(hidden.messages), [[RULE_ID, 'unregisteredDisable']], '未登记指令应被登记审查规则报出');
  assert.deepEqual(f_byLocation(hidden.suppressed, message => [message.ruleId, message.messageId]),
    [['atb/no-silent-catch', 'swallowedError']], '未登记指令按 ESLint 机制压制底层吞错，压制行为必须可见');
  assert.equal(hidden.messages[0].line, 4, '诊断应落在指令所在行');
  assert.equal(hidden.messages[0].column, 20, '诊断应落在指令注释起始列');
  assert.match(hidden.messages[0].message, /atb\/no-silent-catch/, '诊断应标明被禁规则 ID');
  const bare = f_verify(lines.slice(0, 3).concat(['} catch (error) {}']).join('\n'), { extraRules: { 'atb/no-silent-catch': 'error' } });
  assert.deepEqual(f_byLocation(bare.messages), [['atb/no-silent-catch', 'swallowedError']], '对照：无指令时底层吞错违规真实存在');
});

/** 场景：未登记的 eslint-disable-next-line（行注释与块注释形态、带说明文字）报错（REQ-20261215-002 SC-04，SPEC-02/08）。
 * 输入：首行行注释形态与首行块注释形态各一条 disable-next-line，规则列表带 `-- 说明文字`。
 * 预期：恰好 2 条 unregisteredDisable，各落在指令位置，消息含各自被禁规则 ID；说明文字不参与匹配。 */
test('未登记的下一行禁用逐条报错', function testUnregisteredDisableNextLineReported() {
  const code = [
    '// eslint-disable-next-line atb/no-silent-catch -- 该行禁用未登记，示例说明文字',
    'const first = 1;',
    '/* eslint-disable-next-line no-console */',
    'const second = 2;',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(f_byLocation(actual.messages), Array.from({ length: 2 }, () => [RULE_ID, 'unregisteredDisable']), '行注释与块注释形态的未登记下一行禁用应各报一条');
  const [lineForm, blockForm] = [...actual.messages].sort((a, b) => a.line - b.line);
  assert.equal(lineForm.line, 1, '行注释形态诊断应落在第 1 行');
  assert.equal(lineForm.column, 1, '行注释形态诊断应落在指令起始列');
  assert.match(lineForm.message, /atb\/no-silent-catch/, '诊断应标明被禁规则 ID');
  assert.equal(blockForm.line, 3, '块注释形态诊断应落在第 3 行');
  assert.match(blockForm.message, /no-console/, '块注释形态诊断应标明被禁规则 ID');
});

// ---------- SPEC-03：整文件与范围禁用一律报错 ----------

/** 场景：整文件与范围禁用一律报错且登记不能漂白（REQ-20261215-002 SC-05，SPEC-03/06）。
 * 输入：文件首部整文件禁用、中部 disable…enable 范围禁用对、尾部全量 enable，共四条块形态指令；
 * 同时登记一条 no-console 的行内豁免（被同规则行内指令真实消耗）。
 * 预期：恰好 4 条 wholeOrRangeDisable 落在四条块形态指令所在行；no-console 登记只放行行内指令，
 * 同规则的整文件禁用照报——登记对块形态无效。 */
test('整文件与范围禁用一律报错', function testWholeFileAndRangeDisableReported() {
  const code = [
    '/* eslint-disable no-console */',
    'const first = 1; // eslint-disable-line no-console',
    '/* eslint-disable atb/no-silent-catch */',
    'const second = 2;',
    '/* eslint-enable atb/no-silent-catch */',
    '/* eslint-enable */',
  ].join('\n');
  const entry = f_entry('src/app.js', 'no-console', 'const first = 1;', '登记对照：行内豁免登记对整文件禁用无效');
  const actual = f_verify(code, { entries: [entry] });
  assert.deepEqual(f_byLocation(actual.messages, message => [message.line, message.messageId]),
    [[1, 'wholeOrRangeDisable'], [3, 'wholeOrRangeDisable'], [5, 'wholeOrRangeDisable'], [6, 'wholeOrRangeDisable']],
    '四条块形态指令应各报一条 wholeOrRangeDisable，已登记规则的同形整文件禁用不豁免');
  assert.match(actual.messages[0].message, /no-console/, '整文件禁用诊断应标明被禁规则 ID');
});

// ---------- SPEC-04：未指定规则 ID 的行内禁用报错 ----------

/** 场景：未指定规则 ID 的行内禁用报 allRulesDisable（REQ-20261215-002 SC-06，SPEC-04）。
 * 输入：下一行禁用与行尾禁用各一条、均不列规则 ID（禁用全部规则）。
 * 预期：下一行形态报 allRulesDisable 落在指令位置（第 1 行第 1 列）；无规则 ID 的 disable-line
 * 作用面为本行全部规则（含本审查规则），其本行诊断按 ESLint 官方过滤机制移入 suppressedMessages
 * （经 Linter.getSuppressedMessages 核对），两种形态各报一条、消息指引明确单一规则 ID 并登记。 */
test('未指定规则 ID 的行内禁用报全禁诊断', function testUnspecifiedRuleIdDisableReported() {
  const code = [
    '// eslint-disable-next-line',
    'const first = 1;',
    'const second = 2; /* eslint-disable-line */',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(f_byLocation(actual.messages, message => [message.line, message.messageId]),
    [[1, 'allRulesDisable']], '下一行形态的无 ID 禁用应报 allRulesDisable 落在指令位置');
  assert.equal(actual.messages[0].column, 1, '下一行形态诊断应落在指令起始列');
  assert.match(actual.messages[0].message, /规则 ID|登记/, '全禁诊断应指引明确规则 ID 并登记');
  assert.deepEqual(f_byLocation(actual.suppressed, message => [message.line, message.messageId]),
    [[3, 'allRulesDisable']], '无 ID 的 disable-line 作用面覆盖本行全部规则，其诊断按官方机制进入 suppressedMessages');
});

// ---------- SPEC-05：试图禁用本规则一律报错 ----------

/** 场景：禁用本规则的指令一律报 selfDisable（REQ-20261215-002 SC-07，SPEC-05）。
 * 输入：第 2 行起依次为行尾、下一行、整文件、enable 四种形态禁用 atb/no-unregistered-eslint-disable 自身。
 * 预期：恰好 4 条 selfDisable，统一报文件级位置（第 1 行第 1 列），常规输出可见（避开 disable-line 按行压制的位置）。 */
test('禁用本规则的指令报文件级自禁用诊断', function testSelfDisableReportedAtFileLevel() {
  const code = [
    'const setup = 0;',
    'const flagged = 1; // eslint-disable-line atb/no-unregistered-eslint-disable',
    '// eslint-disable-next-line atb/no-unregistered-eslint-disable',
    'const value = 2;',
    '/* eslint-disable atb/no-unregistered-eslint-disable */',
    '/* eslint-enable atb/no-unregistered-eslint-disable */',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(f_byLocation(actual.messages), Array.from({ length: 4 }, () => [RULE_ID, 'selfDisable']), '四种形态的自禁用指令应各报一条 selfDisable');
  for (const message of actual.messages) {
    assert.equal(message.line, 1, '自禁用诊断应统一报文件级行');
    assert.equal(message.column, 1, '自禁用诊断应统一报文件级列');
    assert.match(message.message, /atb\/no-unregistered-eslint-disable/, '自禁用诊断应标明指令试图禁用的规则');
  }
});

/** 场景：两处首字符角落的自禁用按 ESLint 官方过滤机制进入 suppressedMessages（REQ-20261215-002 SC-08，SPEC-05）。
 * 输入：文件首字符起的整文件自禁用、第 1 行的行尾自禁用（disable-line 作用面覆盖第 1 行第 1 列的报告位置）。
 * 预期：两种场景常规输出均无诊断，suppressedMessages 各含一条 selfDisable——报告存在但被官方机制移出常规输出。 */
test('首字符角落的自禁用进入被压制消息', function testSelfDisableCornerLandsInSuppressedMessages() {
  const blockCorner = f_verify('/* eslint-disable atb/no-unregistered-eslint-disable */\nconst value = 1;\n');
  assert.deepEqual(blockCorner.messages, [], '文件首字符的整文件自禁用按官方过滤不进常规输出');
  assert.deepEqual(f_byLocation(blockCorner.suppressed), [[RULE_ID, 'selfDisable']], '该角落的报告应存在于 suppressedMessages');
  const lineCorner = f_verify('let flagged = 1; // eslint-disable-line atb/no-unregistered-eslint-disable\n');
  assert.deepEqual(lineCorner.messages, [], '第 1 行的行尾自禁用按官方过滤不进常规输出');
  assert.deepEqual(f_byLocation(lineCorner.suppressed), [[RULE_ID, 'selfDisable']], '该角落的报告应存在于 suppressedMessages');
});

/** 场景：试图登记豁免本规则被装配拒绝（REQ-20261215-002 SC-09，SPEC-05/06）。
 * 输入：entries 登记一项 ruleId 为 atb/no-unregistered-eslint-disable 的条目。
 * 预期：规则以明确错误拒绝装配，错误信息点明本规则不可豁免。 */
test('试图登记豁免本规则被拒绝', function testSelfRegistrationRejected() {
  assert.throws(() => f_verify('const value = 1;', {
    entries: [f_entry('src/app.js', RULE_ID, 'const value = 1;', '试图豁免审查规则本身')],
  }), /不可豁免/, 'ruleId 为本规则的登记项应以明确错误拒绝装配');
});

// ---------- SPEC-06：登记精确匹配、一次性使用与装配校验 ----------

/** 场景：精确登记的单行豁免经真实工厂配置真实生效（REQ-20261215-002 SC-10，SPEC-02/06）。
 * 输入：真实 createConfig（传入 eslintDisableEntries）检查内存夹具：空 catch 行尾 disable-line
 * 豁免 atb/no-silent-catch，登记条目按「文件 + 规则 ID + 去指令注释后的完整目标行」精确登记。
 * 预期：登记后无任何诊断（底层吞错被豁免、审查无报告）；同一文件缺登记时恰好 1 条 unregisteredDisable。 */
test('精确登记的单行豁免真实生效', async function testRegisteredExemptionSuppressesViolation() {
  const targetLine = '} catch (error) { /* 预期内失败：控件尚未捕获指针时释放会抛错 */ }';
  const code = [
    'function f_release() {}',
    'try {',
    '  f_release();',
    `${targetLine} // eslint-disable-line atb/no-silent-catch`,
  ].join('\n');
  const entry = f_entry('src/app.js', 'atb/no-silent-catch', targetLine, '真实案例：idiom-defense 预览页 setPointerCapture 的预期释放 catch');
  const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}', 'src/app.js': code });
  try {
    const registered = new ESLint({ overrideConfigFile: true, overrideConfig: f_configWithEntries([entry]), cwd: root });
    const [okResult] = await registered.lintText(code, { filePath: 'src/app.js' });
    assert.deepEqual(okResult.messages, [], '精确登记的单行豁免应真实生效：底层吞错被豁免且登记审查无报告');
    const unregistered = new ESLint({ overrideConfigFile: true, overrideConfig: f_configWithEntries([]), cwd: root });
    const [badResult] = await unregistered.lintText(code, { filePath: 'src/app.js' });
    assert.deepEqual(badResult.messages.map(message => [message.ruleId, message.messageId]),
      [[RULE_ID, 'unregisteredDisable']], '同一文件缺登记时未登记指令应被报出');
  } finally { fs.t_unmock(); }
});

/** 场景：一条登记只放行一次，重复出现按未登记报（REQ-20261215-002 SC-11，SPEC-06）。
 * 输入：两条目标行文本完全相同（f_step(flag);）的行尾禁用；先登记一条，再登记两条同形条目对照。
 * 预期：单条登记时第二条指令报 unregisteredDisable（落在第 3 行）；两条登记时全部放行。 */
test('登记一次性消耗后重复指令照报', function testRegistrationConsumedOnce() {
  const code = [
    'let flag = false;',
    'f_step(flag); // eslint-disable-line atb/no-silent-catch',
    'f_step(flag); // eslint-disable-line atb/no-silent-catch',
    'function f_step() {}',
  ].join('\n');
  const single = f_verify(code, { entries: [f_entry('src/app.js', 'atb/no-silent-catch', 'f_step(flag);', '同一目标行只登记一次')] });
  assert.deepEqual(f_byLocation(single.messages, message => [message.line, message.messageId]),
    [[3, 'unregisteredDisable']], '第一条指令消耗登记后，第二条同形指令应按未登记报');
  const doubled = f_verify(code, { entries: [
    f_entry('src/app.js', 'atb/no-silent-catch', 'f_step(flag);', '同形第一条'),
    f_entry('src/app.js', 'atb/no-silent-catch', 'f_step(flag);', '同形第二条'),
  ] });
  assert.deepEqual(doubled.messages, [], '两条登记各自消耗后同形指令应全部放行');
});

/** 场景：多规则指令中的每个规则 ID 单独登记（REQ-20261215-002 SC-12，SPEC-06）。
 * 输入：一条行尾禁用同时列 atb/no-silent-catch 与 no-unused-expressions，目标行 const mixed = 1;。
 * 预期：只登记前者时报 1 条 unregisteredDisable 且消息含 no-unused-expressions；两个 ID 各登记一条后放行。 */
test('多规则指令逐规则 ID 登记', function testMultiRuleDirectivePerIdRegistration() {
  const code = 'const mixed = 1; // eslint-disable-line atb/no-silent-catch, no-unused-expressions\nconst tail = 2;\n';
  const partial = f_verify(code, { entries: [f_entry('src/app.js', 'atb/no-silent-catch', 'const mixed = 1;', '只登记第一个规则 ID')] });
  assert.deepEqual(f_byLocation(partial.messages), [[RULE_ID, 'unregisteredDisable']], '缺失的规则 ID 应报未登记');
  assert.match(partial.messages[0].message, /no-unused-expressions/, '诊断应标明缺失登记的规则 ID');
  const full = f_verify(code, { entries: [
    f_entry('src/app.js', 'atb/no-silent-catch', 'const mixed = 1;', '第一条规则单独登记'),
    f_entry('src/app.js', 'no-unused-expressions', 'const mixed = 1;', '第二条规则单独登记'),
  ] });
  assert.deepEqual(full.messages, [], '两个规则 ID 各自登记后指令应放行');
});

/** 场景：登记只在登记文件内生效（REQ-20261215-002 SC-13，SPEC-06/07）。
 * 输入：登记 src/app.js 的「atb/no-silent-catch + const flagged = 1;」，同一指令与目标行出现在 src/other.js。
 * 预期：登记文件放行且无过期报告；其他文件恰好 1 条 unregisteredDisable，登记不跨文件生效。 */
test('登记按文件绑定不跨文件生效', function testRegistrationBoundToFile() {
  const code = 'const flagged = 1; // eslint-disable-line atb/no-silent-catch\nconst tail = 2;\n';
  const entry = f_entry('src/app.js', 'atb/no-silent-catch', 'const flagged = 1;', '只登记给 src/app.js');
  const home = f_verify(code, { entries: [entry] });
  assert.deepEqual(home.messages, [], '登记文件内的指令应放行');
  const away = f_verify(code, { filename: 'src/other.js', entries: [entry] });
  assert.deepEqual(f_byLocation(away.messages), [[RULE_ID, 'unregisteredDisable']], '其他文件的同类指令应照报');
  assert.deepEqual(away.messages.filter(message => message.messageId === 'staleEntry'), [], '他文件的登记不在本文件参与过期核对');
});

/** 场景：登记项缺字段、空值、非法形态在装配时明确拒绝（REQ-20261215-002 SC-14，SPEC-06）。
 * 输入：缺 description、line 为空串、ruleId 为数字、file 为绝对路径四种非法条目。
 * 预期：各自以明确错误拒绝装配，错误信息点名缺失或非法字段。 */
test('非法登记条目在装配时明确拒绝', function testEntryValidationFailsLoud() {
  assert.throws(() => f_verify('const value = 1;', {
    entries: [{ file: 'src/app.js', ruleId: 'atb/no-silent-catch', line: 'const value = 1;' }],
  }), /description/, '缺用途说明的登记项应以明确错误拒绝');
  assert.throws(() => f_verify('const value = 1;', {
    entries: [f_entry('src/app.js', 'atb/no-silent-catch', '', '目标行为空串')],
  }), /line/, 'line 为空串的登记项应以明确错误拒绝');
  assert.throws(() => f_verify('const value = 1;', {
    entries: [f_entry('src/app.js', 42, 'const value = 1;', 'ruleId 为数字')],
  }), /ruleId/, 'ruleId 非字符串的登记项应以明确错误拒绝');
  assert.throws(() => f_verify('const value = 1;', {
    entries: [f_entry('/tmp/other/app.js', 'atb/no-silent-catch', 'const value = 1;', '绝对路径登记')],
  }), /相对路径/, '绝对路径登记应以明确错误拒绝');
});

// ---------- SPEC-07：过期登记报错 ----------

/** 场景：源码行或规则 ID 变动后旧登记报 staleEntry（REQ-20261215-002 SC-15，SPEC-07/06）。
 * 输入：登记行文本与源码实际行不一致（源码已改）、登记规则 ID 与指令实际禁用规则不一致、
 * 同形重复登记只被消耗一条三种形态。
 * 预期：前两形态各报 1 条 staleEntry（文件级第 1 行第 1 列，消息含规则 ID 与登记行文本）加各自的
 * unregisteredDisable；重复残留形态只报 1 条 staleEntry，被消耗那条不报。 */
test('过期与残留登记报文件级诊断', function testStaleRegistrationReported() {
  const drifted = f_verify('// eslint-disable-next-line atb/no-silent-catch\nconst value = 2;\n', {
    entries: [f_entry('src/app.js', 'atb/no-silent-catch', 'const value = 1;', '源码行已从 1 改成 2，登记过期')],
  });
  assert.deepEqual(drifted.messages.map(message => message.messageId).sort(), ['staleEntry', 'unregisteredDisable'], '行文本失配应同时报指令未登记与登记过期');
  const stale = drifted.messages.find(message => message.messageId === 'staleEntry');
  assert.equal(stale.line, 1, '过期登记诊断应报文件级行');
  assert.equal(stale.column, 1, '过期登记诊断应报文件级列');
  assert.match(stale.message, /atb\/no-silent-catch/, '过期登记诊断应含规则 ID');
  assert.match(stale.message, /const value = 1;/, '过期登记诊断应含登记行文本');
  const wrongRule = f_verify('// eslint-disable-next-line atb/no-silent-catch\nconst value = 1;\n', {
    entries: [f_entry('src/app.js', 'no-console', 'const value = 1;', '规则 ID 已换成 atb/no-silent-catch，旧登记过期')],
  });
  assert.deepEqual(wrongRule.messages.map(message => message.messageId).sort(), ['staleEntry', 'unregisteredDisable'], '规则 ID 失配应同时报指令未登记与登记过期');
  const leftover = f_verify('const flagged = 1; // eslint-disable-line atb/no-silent-catch\nconst tail = 2;\n', {
    entries: [
      f_entry('src/app.js', 'atb/no-silent-catch', 'const flagged = 1;', '被指令消耗的一条'),
      f_entry('src/app.js', 'atb/no-silent-catch', 'const flagged = 1;', '同形残留的一条'),
    ],
  });
  assert.deepEqual(leftover.messages.map(message => message.messageId), ['staleEntry'], '重复登记只消耗一条，残留应报过期');
});

// ---------- SPEC-08：只分析真实注释与真实指令形态 ----------

/** 场景：字符串示例与非指令注释不触发（REQ-20261215-002 SC-16，SPEC-08）。
 * 输入：字符串字面量中的指令示例、提及 eslint-disable 字样的说明注释、带空格的非指令文法注释
 *（行注释形态：同文法的块注释会被 ESLint 按内联配置指令解析而报解析错误，非本单审查对象）。
 * 预期：无任何诊断。 */
test('字符串与非指令注释不触发审查', function testStringExamplesAndNonDirectivesIgnored() {
  const code = [
    "const example = '// eslint-disable-next-line atb/no-silent-catch';",
    'const guide = "块注释示例 /* eslint-disable */ 不触发";',
    '// 说明注释：这里提到 eslint-disable-next-line 但不是指令开头',
    '// eslint disable：带空格不是指令文法',
    'const tail = 1;',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.messages, [], '字符串示例与说明注释不应被当作指令审查');
});

// ---------- SPEC-09：文档与接入示例 ----------

/** 场景：README 说明规则、集中登记与手动接入（REQ-20261215-002 SC-17，SPEC-09）。
 * 输入：仓库根真实 README.md（lite-fs mock 排除仓库根，读取透传真实文件），工厂入口真实可用。
 * 预期：README 收录规则名、工厂登记选项 eslintDisableEntries 及含真实案例（豁免 atb/no-silent-catch）
 * 的登记示例，并给出手动接入方式。 */
test('README 说明集中登记与手动接入', function testReadmeDocumentsRegistrationAndWiring() {
  i_createFixture({});
  try {
    assert.ok(Array.isArray(createConfig()), '接入说明所指向的工厂入口应真实可用');
    const readme = fs.readFileSync(new URL('../../../README.md', import.meta.url), 'utf8');
    assert.match(readme, /no-unregistered-eslint-disable/, 'README 应收录本规则说明');
    assert.match(readme, /eslintDisableEntries/, 'README 应说明工厂登记选项 eslintDisableEntries');
    assert.match(readme, /eslintDisableEntries[\s\S]{0,900}no-silent-catch/, '集中登记示例应含真实案例（setPointerCapture 预期释放豁免 no-silent-catch）的条目形态');
    assert.match(readme, /手动接入/, 'README 应给出手动接入方式');
  } finally { fs.t_unmock(); }
});
