// REQ-20261215-005 红灯用例：no-missing-test-comment 四要素逐项检查与 referencesDir 选项契约。
// 经公共工厂与真实 Linter 在夹具项目上验证（沿 config-item-number.test.mjs 的装配口径）：
// 缺单项/缺多项/无注释点名缺项、四要素齐全放行、文案自带写法与出处、referencesDir 默认值、
// 自定义值、非法值与缺省等价。实现前这些用例应红灯（SPEC-01～SPEC-03 尚未实现）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'litenvi-node/lite-fs.mjs';
import path from 'node:path';
import { Linter } from 'eslint';
import { createConfig } from 'atb-eslint-plugin/config.mjs';
import plugin from 'atb-eslint-plugin';
import { i_createFixture } from '../lint-fixture.mjs';

const f_RULE = 'atb/no-missing-test-comment';
const f_DEFAULT_DIR = 'agent-team-board/runtime/skills/references';
const f_CITATION = `见 ${f_DEFAULT_DIR}/test-comments.md › 写在哪、写什么`;

// 四要素齐全的夹具注释；某要素传 null 表示整行省略该要素，缺省键使用默认文本。
const f_comment = (parts = {}) => {
  const f_pick = (key, fallback) => (parts[key] === undefined ? fallback : parts[key]);
  const scenario = f_pick('scenario', '验证注释要素检查');
  const input = f_pick('input', '构造一个注册用例');
  const expectation = f_pick('expectation', '断言按预期通过');
  const itemNumber = f_pick('itemNumber', 'REQ-20261215-005');
  const lines = ['/**'];
  lines.push(` * 场景：${scenario}。`);
  if (input !== null) lines.push(` * 输入：${input}。`);
  if (expectation !== null) lines.push(` * 预期：${expectation}。`);
  if (itemNumber !== null) lines.push(` * 单号：${itemNumber}`);
  lines.push(' */');
  return lines.join('\n');
};

// 夹具用例代码：注释紧邻 test 注册，注释传空字符串表示完全无紧邻注释。
const f_code = (comment) => [
  "import { test } from 'node:test';",
  "import assert from 'node:assert/strict';",
  ...(comment ? [comment] : []),
  "test('夹具用例', function testFixtureSample() {",
  "  assert.ok(process.version, '夹具断言仅用于触发注释检查');",
  '});',
].join('\n') + '\n';

// 经工厂产出配置并只保留目标规则块，真实 Linter 执行（沿 config-item-number 的过滤口径）。
const f_verify = (root, code, options = {}) => {
  const config = createConfig(options).filter(block => block.plugins || block.rules?.[f_RULE]);
  return new Linter({ cwd: root }).verify(code, config, { filename: path.join(root, 'scripts/tests/export/sample.test.mjs') });
};

/** 场景：缺「输入：」单项时点名只缺输入，不点名已具备的场景与预期（SPEC-01）。
 * 输入：仅含场景与预期标记的紧邻注释。
 * 预期：missingElements 一条，缺少段只含「输入：」（SPEC-01）。 */
test('缺单项点名只缺输入', function testMissingInputElementNamed() {
  const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
  try {
    const messages = f_verify(root, f_code(f_comment({ input: null })));
    const found = messages.find(message => message.ruleId === f_RULE && message.messageId === 'missingElements');
    assert.ok(found, '缺输入要素应报 missingElements');
    assert.ok(found.message.includes('缺少：「输入：」'), `应点名缺失的输入要素，实际：${found.message}`);
    assert.ok(!found.message.includes('缺少：「场景：」') && !found.message.includes('缺少：「预期：」'), '已具备的要素不应被点名');
  } finally { fs.t_unmock(); }
});

/** 场景：缺「输入：」「预期：」两项时点名两项（SPEC-01）。
 * 输入：仅含场景标记的紧邻注释。
 * 预期：缺少段同时含「输入：」与「预期：」（SPEC-01）。 */
test('缺多项点名两项', function testMissingTwoElementsNamed() {
  const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
  try {
    const messages = f_verify(root, f_code(f_comment({ input: null, expectation: null })));
    const found = messages.find(message => message.ruleId === f_RULE && message.messageId === 'missingElements');
    assert.ok(found, '缺输入与预期应报 missingElements');
    assert.ok(found.message.includes('缺少：「输入：」、「预期：」'), `应同时点名两项缺失，实际：${found.message}`);
  } finally { fs.t_unmock(); }
});

/** 场景：完全没有紧邻注释视同三项全缺（SPEC-01）。
 * 输入：无任何紧邻注释的用例。
 * 预期：missingElements 一条，缺少段依次点名三项（SPEC-01）。 */
test('无注释点名全部三项', function testNoCommentAllElementsNamed() {
  const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
  try {
    const messages = f_verify(root, f_code(''));
    const found = messages.find(message => message.ruleId === f_RULE && message.messageId === 'missingElements');
    assert.ok(found, '无紧邻注释应报 missingElements 而非旧 missingScenario');
    assert.ok(found.message.includes('缺少：「场景：」、「输入：」、「预期：」'), `应点名全部三项，实际：${found.message}`);
  } finally { fs.t_unmock(); }
});

/** 场景：四要素齐全且单号在位时零诊断（护栏：现状与实现后均应绿，不登记红灯引用）。
 * 输入：场景/输入/预期/单号齐全的紧邻注释。
 * 预期：目标规则零诊断（SPEC-01）。 */
test('四要素齐全放行', function testCompleteElementsPass() {
  const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
  try {
    assert.deepEqual(f_verify(root, f_code(f_comment())), [], '四要素齐全应零诊断');
  } finally { fs.t_unmock(); }
});

/** 场景：四要素齐全但缺单号且开启 requireItemNumberInTest 时只报 missingItemNumber（护栏：单号沿用现状，不登记红灯引用）。
 * 输入：三要素齐全、无单号的注释，工厂开启单号要求。
 * 预期：仅 missingItemNumber 一条，不产生 missingElements（SPEC-01）。 */
test('单号开关沿用现状', function testItemNumberOptionKept() {
  const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
  try {
    const messages = f_verify(root, f_code(f_comment({ itemNumber: null })), { requireItemNumberInTest: true });
    assert.deepEqual(messages.map(message => message.messageId), ['missingItemNumber'], '三要素齐全缺单号应只报 missingItemNumber');
  } finally { fs.t_unmock(); }
});

/** 场景：missingElements 文案自带四要素写法与每项含义（SPEC-02）。
 * 输入：仅含场景与输入标记的紧邻注释（缺预期）。
 * 预期：文案依次说明场景/输入/预期/单号写什么（SPEC-02）。 */
test('缺要素文案自带四要素写法', function testMessageExplainsFourElements() {
  const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
  try {
    const messages = f_verify(root, f_code(f_comment({ expectation: null })));
    const found = messages.find(message => message.ruleId === f_RULE && message.messageId === 'missingElements');
    assert.ok(found, '缺预期要素应报 missingElements');
    for (const part of ['场景：验证什么', '输入：喂给', '预期：应观察到', '单号：归属的 REQ-/BUG- 编号', '无归属']) {
      assert.ok(found.message.includes(part), `文案应说明四要素写法（缺「${part}」），实际：${found.message}`);
    }
  } finally { fs.t_unmock(); }
});

/** 场景：missingItemNumber 文案自带单号写法格式与出处（SPEC-02）。
 * 输入：三要素齐全、无单号的注释，工厂开启单号要求。
 * 预期：文案含 REQ-YYYYMMDD-NNN 格式示例与 test-comments.md 出处（SPEC-02）。 */
test('缺单号文案自带单号写法', function testItemNumberMessageExplainsFormat() {
  const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
  try {
    const messages = f_verify(root, f_code(f_comment({ itemNumber: null })), { requireItemNumberInTest: true });
    const found = messages.find(message => message.ruleId === f_RULE && message.messageId === 'missingItemNumber');
    assert.ok(found, '开启单号要求缺单号应报 missingItemNumber');
    assert.ok(found.message.includes('REQ-YYYYMMDD-NNN'), `文案应给出单号格式示例，实际：${found.message}`);
    assert.ok(found.message.includes(f_CITATION), `文案应引用 test-comments.md 出处，实际：${found.message}`);
  } finally { fs.t_unmock(); }
});

/** 场景：工厂缺省 referencesDir 时文案引用默认路径（SPEC-03）。
 * 输入：无紧邻注释的用例，工厂不传 referencesDir。
 * 预期：文案含默认目录下的 test-comments.md 与章节名（SPEC-03）。 */
test('缺省引用默认文档路径', function testDefaultReferencesDirInMessage() {
  const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
  try {
    const messages = f_verify(root, f_code(''));
    const found = messages.find(message => message.ruleId === f_RULE);
    assert.ok(found, '无注释用例应产生诊断');
    assert.ok(found.message.includes(f_CITATION), `文案应含默认出处路径，实际：${found.message}`);
  } finally { fs.t_unmock(); }
});

/** 场景：自定义 referencesDir 时 no-missing-test-comment 文案路径跟随（SPEC-03）。
 * 输入：工厂传入 referencesDir 'docs/atb' 与无注释用例。
 * 预期：文案出处路径为 docs/atb/test-comments.md › 写在哪、写什么（SPEC-03）。 */
test('自定义文档路径跟随', function testCustomReferencesDirInMessage() {
  const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
  try {
    const config = createConfig({ referencesDir: 'docs/atb' }).filter(block => block.plugins || block.rules?.[f_RULE]);
    const messages = new Linter({ cwd: root }).verify(f_code(''), config, { filename: path.join(root, 'scripts/tests/export/sample.test.mjs') });
    const found = messages.find(message => message.ruleId === f_RULE);
    assert.ok(found, '自定义 referencesDir 应被工厂接受并产生诊断');
    assert.ok(found.message.includes('见 docs/atb/test-comments.md › 写在哪、写什么'), `文案应跟随自定义路径，实际：${found.message}`);
  } finally { fs.t_unmock(); }
});

/** 场景：自定义 referencesDir 透传到衍生规则 no-fixed-sleep-in-test（SPEC-03）。
 * 输入：工厂传入 referencesDir 'docs/atb'，夹具用例内调用 setTimeout。
 * 预期：realTimer 文案出处为 docs/atb/test-writing.md › 测试设计原则（SPEC-03）。 */
test('自定义文档路径透传衍生规则', function testCustomReferencesDirFlowsToDerivedRules() {
  const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
  try {
    const timerRule = 'atb/no-fixed-sleep-in-test';
    const config = createConfig({ referencesDir: 'docs/atb' }).filter(block => block.plugins || block.rules?.[timerRule]);
    const code = [
      "import { test } from 'node:test';",
      "test('夹具定时', function testFixtureTimer() {",
      '  setTimeout(() => {}, 10);',
      '});',
    ].join('\n') + '\n';
    const messages = new Linter({ cwd: root }).verify(code, config, { filename: path.join(root, 'scripts/tests/export/timer.test.mjs') });
    const found = messages.find(message => message.ruleId === timerRule && message.messageId === 'realTimer');
    assert.ok(found, '真实定时器应报 realTimer');
    assert.ok(found.message.includes('见 docs/atb/test-writing.md › 测试设计原则'), `文案应跟随自定义路径，实际：${found.message}`);
  } finally { fs.t_unmock(); }
});

/** 场景：非字符串或空字符串 referencesDir 明确报 TypeError（SPEC-03）。
 * 输入：空字符串、数字、null 三种非法值。
 * 预期：统一 TypeError 且文案说明参数含义与默认值（SPEC-03）。 */
test('非法文档路径明确报错', function testInvalidReferencesDirRejected() {
  for (const value of ['', 1, null]) {
    assert.throws(() => createConfig({ referencesDir: value }),
      { name: 'TypeError', message: 'referencesDir 必须为字符串（相对项目根的参考文档目录，缺省 agent-team-board/runtime/skills/references）' },
      `非法值 ${JSON.stringify(value)} 应明确报参数类型错误`);
  }
});

/** 场景：缺省与显式默认值产出一致，工厂行为兼容（SPEC-03）。
 * 输入：createConfig() 与 createConfig({ referencesDir: 默认值 })。
 * 预期：两份配置 deepEqual（SPEC-03）。 */
test('缺省与显式默认值等价', function testDefaultReferencesDirEquivalent() {
  const withDefault = createConfig({ referencesDir: f_DEFAULT_DIR });
  assert.deepEqual(createConfig(), withDefault, '缺省应与显式默认值产出一致');
});

/** 场景：规则脱离工厂独立注册时缺省同样引用默认路径（SPEC-03）。
 * 输入：手动注册插件的裸 'error' 规则与无注释用例。
 * 预期：文案含默认出处路径（SPEC-03）。 */
test('独立注册规则缺省引用默认路径', function testStandaloneRuleUsesDefaultDir() {
  const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
  try {
    const config = [{ files: ['**/*.mjs'], plugins: { atb: plugin }, rules: { [f_RULE]: 'error' } }];
    const messages = new Linter({ cwd: root }).verify(f_code(''), config, { filename: path.join(root, 'sample.test.mjs') });
    const found = messages.find(message => message.ruleId === f_RULE);
    assert.ok(found, '独立注册下无注释用例应产生诊断');
    assert.ok(found.message.includes(f_CITATION), `独立注册应按默认值引用出处，实际：${found.message}`);
  } finally { fs.t_unmock(); }
});
