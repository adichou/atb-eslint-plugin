// REQ-20261217-003：经公开注册面与真实 Linter 检查页面用例「点击后缺少结果断言」，
// 覆盖范围边界、覆盖口径、helper 归因、相邻规则分工与工厂接线；夹具源码不执行。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { Linter } from 'eslint';
import plugin from 'atb-eslint-plugin';
import { createConfig } from 'atb-eslint-plugin/config.mjs';
import { i_createFixture } from '../lint-fixture.mjs';

const RULE_ID = 'atb/no-unasserted-page-click-in-test';
// 夹具公共前缀：runner 注册与断言库导入，供规则按绑定识别用例注册与断言 API。
const f_RUNNER = "import { test, after } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { expect } from '@playwright/test';\n";

// 私有：取本单规则的公开注册面；实现合入前为 undefined，各用例在此断言红灯。
function f_rule() {
  const rule = plugin.rules['no-unasserted-page-click-in-test'];
  assert.ok(rule, '规则 atb/no-unasserted-page-click-in-test 尚未在插件注册面实现');
  return rule;
}

// 私有：内存夹具 + 真实 Linter，按本单规则检查页面测试样例（只做静态检查，不执行受检代码）。
function f_verify(code, { filename = 'scripts/tests/ui/sample.test.mjs' } = {}) {
  const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
  try {
    const config = [{
      files: ['**/*.mjs'],
      plugins: { atb: { rules: { 'no-unasserted-page-click-in-test': f_rule() } } },
      rules: { [RULE_ID]: 'error' },
    }];
    return new Linter({ cwd: root }).verify(code, config, { filename: path.join(root, filename) });
  } finally { fs.t_unmock(); }
}

/** 场景：经真实页面句柄发出的点击属于检查范围（REQ-20261217-003 SC-01，SPEC-01）。
 * 输入：夹具 page 定位器 #save 的 click，之后同用例无任何断言。
 * 预期：恰好 1 条消息，ruleId 为 atb/no-unasserted-page-click-in-test，
 * messageId 为 unassertedPageClick。 */
test('页面句柄的点击属于检查范围', function testPageHandleClickChecked() {
  const code = f_RUNNER + [
    'test("示例", async function test_x(t) {',
    '  const f = await i_open(t);',
    '  await f.page.locator("#save").click();',
    '});',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => [item.ruleId, item.messageId]),
    [[RULE_ID, 'unassertedPageClick']],
    '夹具页面句柄上的点击无后续断言应报一条 unassertedPageClick');
});

/** 场景：钩子、evaluate 合成点击、非页面句柄与 hover 不在检查范围（REQ-20261217-003
 * SC-02，SPEC-01）。输入：after 钩子里夹具 page 的 click、evaluate 回调内元素 .click()、
 * 普通对象 .click()、page.hover，均无后续断言。
 * 预期：恰好 0 条消息——四类形态都不受检。 */
test('范围外点击操作不检查', function testOutOfScopeClicksAllowed() {
  const code = f_RUNNER + [
    'test("示例", async function test_x(t) {',
    '  const f = await i_open(t);',
    '  await f.page.evaluate(() => { document.querySelector("#go").click(); });',
    '  await f.page.hover("#tip");',
    '  const fake = { click() {} };',
    '  fake.click();',
    '});',
    'after(function test_cleanup() {',
    '  f_board.page.click("#dialog");',
    '});',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => item.messageId), [],
    '钩子点击、evaluate 合成点击、普通对象 click 与 hover 均不应报告');
});

/** 场景：点击类操作清单逐个受检（REQ-20261217-003 SC-03，SPEC-01）。
 * 输入：同一用例内 click、dblclick、tap、check、uncheck、setChecked、fill、selectOption
 * 八种操作依次执行，之后无任何断言。
 * 预期：恰好 8 条 unassertedPageClick——清单上每种操作各报一条。 */
test('八种点击类操作逐个受检', function testClickVerbListChecked() {
  const code = f_RUNNER + [
    'test("示例", async function test_x(t) {',
    '  const f = await i_open(t);',
    '  await f.page.locator("#a").click();',
    '  await f.page.locator("#b").dblclick();',
    '  await f.page.locator("#c").tap();',
    '  await f.page.locator("#d").check();',
    '  await f.page.locator("#e").uncheck();',
    '  await f.page.locator("#f").setChecked(true);',
    '  await f.page.locator("#g").fill("scripts/tests");',
    '  await f.page.locator("#h").selectOption("1");',
    '});',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => item.messageId),
    Array.from({ length: 8 }, () => 'unassertedPageClick'),
    '点击清单上的八种操作无后续断言应各报一条 unassertedPageClick');
});

/** 场景：诊断定位在点击调用处且消息可定位元素（REQ-20261217-003 SC-04，SPEC-02）。
 * 输入：夹具 page 定位器 #save 的 click 收尾（f_RUNNER 三行导入后用例体内第 3 行，即
 * 整个样例第 6 行）。
 * 预期：恰好 1 条 unassertedPageClick，行号落在点击调用行，消息含「点击后缺少结果断言」
 * 与元素描述 #save。 */
test('报错定位在点击处且消息含元素描述', function testDiagnosticPointsAtClick() {
  const code = f_RUNNER + [
    'test("示例", async function test_x(t) {',
    '  const f = await i_open(t);',
    '  await f.page.locator("#save").click();',
    '});',
  ].join('\n');
  const actual = f_verify(code);
  assert.equal(actual.length, 1, '无断言的点击应恰好报告一条');
  assert.equal(actual[0].line, 6, '诊断应定位在点击调用行（导入三行后的用例体第 3 行）');
  assert.match(actual[0].message, /点击后缺少结果断言/, '消息应包含「点击后缺少结果断言」');
  assert.match(actual[0].message, /#save/, '消息应携带点击的元素描述');
});

/** 场景：断言全部在点击之前时点击仍报错（REQ-20261217-003 SC-05，SPEC-02）。
 * 输入：用例先断言打开结果，再点击 #save 收尾，其后无断言。
 * 预期：恰好 1 条 unassertedPageClick 且消息含 #save——点击之前的断言不算覆盖。 */
test('断言全部在点击之前时点击报错', function testAssertionsBeforeClickReported() {
  const code = f_RUNNER + [
    'test("示例", async function test_x(t) {',
    '  const f = await i_open(t);',
    '  assert.equal(i_read(f).status, "open", "打开结果应可读");',
    '  await f.page.locator("#save").click();',
    '});',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => item.messageId), ['unassertedPageClick'],
    '点击之前执行的断言不能覆盖点击，收尾点击应报告');
  assert.match(actual[0].message, /#save/, '消息应携带点击的元素描述');
});

/** 场景：点击后有结果断言的用例放行（REQ-20261217-003 SC-06，SPEC-02）。
 * 输入：assert.equal 形态与 expect 链形态各一例，断言均位于点击之后。
 * 预期：恰好 0 条消息——两种断言口径都算点击后的结果断言。 */
test('点击后有结果断言的用例放行', function testAssertionsAfterClickAllowed() {
  const code = f_RUNNER + [
    'test("示例一", async function test_assert_after_click(t) {',
    '  const f = await i_open(t);',
    '  await f.page.locator("#save").click();',
    '  assert.equal(i_read(f).status, "saved", "保存结果应落盘");',
    '});',
    'test("示例二", async function test_expect_after_click(t) {',
    '  const f = await i_open(t);',
    '  await f.page.getByRole("button", { name: "保存" }).click();',
    '  await expect(f.page.locator("#done")).toBeVisible();',
    '});',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => item.messageId), [],
    '点击后有 assert 或 expect 断言的用例不应报告');
});

/** 场景：前置性点击由后续断言覆盖，只有其后再无断言的点击报错（REQ-20261217-003
 * SC-07，SPEC-02）。输入：点设置页签后断言切换结果，再点 #save 收尾无断言。
 * 预期：恰好 1 条 unassertedPageClick 且消息含 #save——页签点击被覆盖，只报收尾点击。 */
test('前置性点击被覆盖只报最后一次点击', function testLeadingClickCoveredLastClickReported() {
  const code = f_RUNNER + [
    'test("示例", async function test_x(t) {',
    '  const f = await i_open(t);',
    '  await f.page.getByRole("tab", { name: "设置" }).click();',
    '  assert.equal(i_read(f).panel, "settings", "页签应切到设置");',
    '  await f.page.locator("#save").click();',
    '});',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => item.messageId), ['unassertedPageClick'],
    '前置页签点击应由后续断言覆盖，仅收尾的无断言点击报告');
  assert.match(actual[0].message, /#save/, '报告的应是收尾的保存点击');
});

/** 场景：多次点击由其后一次断言一并覆盖（REQ-20261217-003 SC-08，SPEC-02；对应
 * agent-team-board 保存按钮场景形态）。输入：点页签、填目录、点保存，最后一条断言核对落盘结果。
 * 预期：恰好 0 条消息——三次点击其后都有断言，无需逐点击断言。 */
test('多次点击由其后一次断言一并覆盖', function testMultipleClicksCoveredByTrailingAssertion() {
  const code = f_RUNNER + [
    'test("示例", async function test_x(t) {',
    '  const f = await i_open(t);',
    '  await f.page.getByRole("tab", { name: "测试" }).click();',
    '  await f.page.locator("#dir").fill("scripts/tests");',
    '  await f.page.locator("#save").click();',
    '  assert.equal(i_read(f).status, "saved", "保存结果应落盘");',
    '});',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => item.messageId), [],
    '多次点击共享的收尾断言应覆盖全部前置点击');
});

/** 场景：helper 内点击沿本文件调用点归属用例（REQ-20261217-003 SC-09，SPEC-03）。
 * 输入：成员形态 helper f_clickSave(f) 与页面形参形态 helper f_click(page)，f_clickSave
 * 被两个用例共用（一个调用后无断言、一个调用后有断言），f_click 被一个无断言用例调用。
 * 预期：恰好 2 条 unassertedPageClick——归属无断言的两个用例各一条，有断言的用例放行。 */
test('helper 内点击按调用点归属用例', function testHelperClicksAttributedToCallers() {
  const code = f_RUNNER + [
    'async function f_clickSave(f) { await f.page.locator("#save").click(); }',
    'async function f_click(page) { await page.locator("#save").click(); }',
    'test("示例一", async function test_helper_no_assert(t) {',
    '  const f = await i_open(t);',
    '  await f_clickSave(f);',
    '});',
    'test("示例二", async function test_helper_with_assert(t) {',
    '  const f = await i_open(t);',
    '  await f_clickSave(f);',
    '  assert.equal(i_read(f).status, "saved", "保存结果应落盘");',
    '});',
    'test("示例三", async function test_helper_page_param(t) {',
    '  const f = await i_open(t);',
    '  await f_click(f.page);',
    '});',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => item.messageId),
    ['unassertedPageClick', 'unassertedPageClick'],
    'helper 内点击应归属调用用例：无断言的两例各报一条，有断言一例放行');
});

/** 场景：未被任何用例调用的 helper 内点击不检查（REQ-20261217-003 SC-10，SPEC-03）。
 * 输入：模块级 helper 含页面点击但无调用点；唯一用例点击后自带 expect 断言。
 * 预期：恰好 0 条消息。 */
test('未被调用的 helper 内点击不报', function testUncalledHelperIgnored() {
  const code = f_RUNNER + [
    'async function f_neverCalled(f) { await f.page.locator("#save").click(); }',
    'test("示例", async function test_x(t) {',
    '  const f = await i_open(t);',
    '  await expect(f.page.locator("#done")).toBeVisible();',
    '});',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => item.messageId), [],
    '无调用点的 helper 点击与有断言的用例均不应报告');
});

/** 场景：断言质量与点击真假不属本规则管辖（REQ-20261217-003 SC-11，SPEC-04）。
 * 输入：force 强制点击后跟一条非常量 assert.ok。
 * 预期：恰好 0 条消息——本规则只认「点击后有断言」这一事实，force 归
 * no-fake-page-interactions-in-test，断言质量归 no-invalid-test-assertions。 */
test('断言质量与点击真假不属本规则', function testAssertionQualityAndForceNotOurScope() {
  const code = f_RUNNER + [
    'test("示例", async function test_x(t) {',
    '  const f = await i_open(t);',
    '  await f.page.locator("#btn").click({ force: true });',
    '  assert.ok(f.ready, "点击后页面应就绪");',
    '});',
  ].join('\n');
  const actual = f_verify(code);
  assert.deepEqual(actual.map(item => item.messageId), [],
    'force 点击与断言质量由相邻规则把关，本规则不应报告');
});

/** 场景：规则注册到插件注册面并被配置工厂接线（REQ-20261217-003 SC-12，SPEC-05）。
 * 输入：plugin.rules 注册面查找与无参 createConfig 产出。
 * 预期：规则在注册面可用；JS 测试块覆盖 scripts/tests 下 .mjs、TS 测试块覆盖 .ts，
 * 两块均为本规则的 error 裸接线。 */
test('插件注册面与配置工厂接线', function testPluginAndFactoryWiring() {
  assert.ok(plugin.rules['no-unasserted-page-click-in-test'],
    '规则应在插件注册面按 no-unasserted-page-click-in-test 取用');
  const wired = createConfig();
  const jsBlock = wired.find(item => (item.files || []).includes('scripts/tests/**/*.mjs') && item.rules && item.rules[RULE_ID]);
  assert.ok(jsBlock, 'JS 测试家族块应接线本规则');
  assert.deepEqual(jsBlock.rules[RULE_ID], 'error', 'JS 测试家族块应以 error 裸接线（无规则选项）');
  const tsBlock = wired.find(item => (item.files || []).includes('scripts/tests/**/*.ts') && item.rules && item.rules[RULE_ID]);
  assert.ok(tsBlock, 'TS 测试家族块应接线本规则');
  assert.deepEqual(tsBlock.rules[RULE_ID], 'error', 'TS 测试家族块应以 error 裸接线（无规则选项）');
});

/** 场景：README 规则一览收录本规则（REQ-20261217-003 SC-13，SPEC-05）。
 * 输入：仓库根真实 README.md（lite-fs mock 排除仓库根，读取透传真实文件）。
 * 预期：README 收录规则名 no-unasserted-page-click-in-test，并说明「点击后必须有结果断言」
 * 的检查目的。 */
test('README 收录规则说明', function testReadmeDocumentsRule() {
  i_createFixture({});
  try {
    assert.ok(Array.isArray(createConfig()), '接入说明所指向的工厂入口应真实可用');
    const readme = fs.readFileSync(new URL('../../../README.md', import.meta.url), 'utf8');
    assert.match(readme, /no-unasserted-page-click-in-test/, 'README 规则一览应收录本规则');
    assert.match(readme, /点击后缺少结果断言|点击后的结果断言|点击后必须有结果断言/,
      'README 应说明「点击后必须有结果断言」的检查目的');
  } finally { fs.t_unmock(); }
});
