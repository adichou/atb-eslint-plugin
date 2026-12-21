// 页面回调名字来源用例：page.evaluate 等回调只允许浏览器内置全局、回调内声明与已登记观察来源
//（REQ-20261208-005 SPEC-04）。本规则只判名字来源，不判行为性质（合成点击等由
// no-fake-page-interactions-in-test 负责）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { Linter } from 'eslint';
import scope from 'atb-eslint-plugin/rules/no-external-reference-in-page-evaluate.mjs';
import { i_createFixture } from '../lint-fixture.mjs';

const f_PRELUDE = "import { test } from 'node:test';\nimport liteBrowser from 'litenvi-node/lite-browser.mjs';\nimport { i_SEL } from './selectors.mjs';\nconst f_TIMEOUT = 1000;\nlet seen = false;\n";
const f_CASES = [
  ['读计算样式、滚动尺寸、焦点与存储放行', 'test("示例", async function test_x(t) { const f = await i_open(t);\n  const result = await f.page.evaluate(() => {\n    const body = document.body;\n    const style = getComputedStyle(body);\n    const overflow = document.documentElement.scrollHeight > window.innerHeight;\n    const focused = document.activeElement === body;\n    sessionStorage.setItem("k", "v");\n    return { width: style.width, overflow, focused };\n  });\n  console.log(result);\n});', []],
  ['回调参数传入的数据放行', 'test("示例", async function test_x(t) { const f = await i_open(t);\n  const text = await f.page.evaluate(id => document.getElementById(id).textContent, "title");\n  console.log(text);\n});', []],
  ['已登记观察来源放行', 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(() => { console.log(liteBrowser.events.t_calls().length); });\n});', []],
  ['locator.evaluate 与 $eval 回调同样只放行浏览器内置', 'test("示例", async function test_x(t) { const f = await i_open(t);\n  const open = await f.page.locator("details").evaluate(el => el.open);\n  const label = await f.page.$eval("#item", el => el.textContent);\n  console.log(open, label);\n});', []],
  ['字符串形式与无回调不在本规则范围', 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate("document.title");\n  await f.page.evaluate(`state.length`);\n});', []],
  ['用浏览器公开接口准备前置状态放行', 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(() => {\n    const range = document.createRange();\n    range.selectNodeContents(document.body);\n    window.getSelection().addRange(range);\n  });\n});', []],
  ['回调内声明的函数与闭包放行', 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(() => {\n    function f_pick(el) { return el.textContent; }\n    const items = [...document.querySelectorAll("li")].map(f_pick);\n    return items;\n  });\n});', []],
  ['测试外不检查页面回调', 'await f.page.evaluate(() => state.length);', ['SKIP']],
  ['页面内部名字报告', 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(() => ({ count: state.length, drawer: f_renderDrawer() }));\n});', ['unknownName', 'unknownName']],
  ['测试导入的辅助模块在回调里报告', 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(() => document.querySelector(i_SEL.item));\n});', ['outerName']],
  ['外层顶层变量在回调里报告', 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(() => window.setTimeout(check, f_TIMEOUT));\n});', ['unknownName', 'outerName']],
  ['回调写外层变量报告', 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(() => { seen = true; });\n});', ['outerName']],
  ['navigator.clipboard 读取报告', 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(() => navigator.clipboard.readText());\n});', ['clipboardFacade']],
  ['navigator.clipboard 写入与间接使用只报一次', 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(() => { const c = navigator.clipboard; return c.writeText("x"); });\n});', ['clipboardFacade']],
  ['window 页面属性报告', 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(() => window.ATBActions.fetch("x"));\n});', ['windowProperty']],
  ['window 深层页面属性链只报一次', 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(box => window.ATBI18N.translateTree(box), {});\n});', ['windowProperty']],
  ['window 计算字符串键的页面属性报告', 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(() => window["__qaCtxPrevented"]);\n});', ['windowProperty']],
  ['locator.evaluate 回调外层名字报告', 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.locator("#row").evaluate(el => el.closest(i_SEL.row));\n});', ['outerName']],
  ['evaluateHandle 回调同样受检', 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluateHandle(() => state);\n});', ['unknownName']],
  ['lite-browser t_open 解构的 page 句柄受检', 'test("示例", async function test_x(t) { const { page } = await liteBrowser.t_open({ url: "/" });\n  await page.evaluate(() => { window.__qaCtxPrevented.state = 1; });\n});', ['windowProperty']],
  ['lite-browser t_page 句柄受检', 'test("示例", async function test_x(t) { const page = await liteBrowser.t_page();\n  await page.evaluate(() => navigator.clipboard.readText());\n});', ['clipboardFacade']],
  ['lite-browser t_context 链的 newPage 句柄受检', 'test("示例", async function test_x(t) { const page = await liteBrowser.t_context().newPage();\n  await page.evaluate(() => state.length);\n});', ['unknownName']],
  ['t_open 返回对象上解构改名的 page 键同样识别', 'test("示例", async function test_x(t) { const { page: board } = await liteBrowser.t_open({ url: "/" });\n  await board.evaluate(() => window.__atbSummaryMarker);\n});', ['windowProperty']],
  ['helper 页面形参沿实参传播受检', 'test("示例", async function test_x(t) {\n  async function f_seed(page) { await page.evaluate(() => navigator.clipboard.readText()); }\n  const f = await i_open(t);\n  await f_seed(f.page);\n});', ['clipboardFacade']],
  ['登记的页面只读诊断出口放行', 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(() => { const records = window.boardPerf; return records.map(item => item.path); });\n});', []],
  ['别名读取登记出口放行而未登记照报', 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(() => { const marker = window.boardPerf; return marker.length; });\n  await f.page.evaluate(() => window.__atbSc39Seen.length);\n});', ['windowProperty']],
];

const f_check = (code, filename) => {
  const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
  try {
    return new Linter({ cwd: root }).verify(f_PRELUDE + code, [{
      files: ['**/*.mjs'],
      plugins: { atb: { rules: { scope } } },
      rules: { 'atb/scope': 'error' },
    }], { filename: path.join(root, filename) }).map(message => message.messageId);
  } finally { fs.t_unmock(); }
};

for (const [name, code, expected] of f_CASES) {
  /** 场景：页面回调按名字来源判定，浏览器世界之外的名字报告。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
  test(name, function test_page_evaluate_scope_name() {
    const actual = f_check(code, expected[0] === 'SKIP'
      ? 'scripts/web/app.mjs' : 'scripts/tests/ui/sample.test.mjs');
    assert.deepEqual(actual, expected[0] === 'SKIP' ? [] : expected, `${name}：应按名字来源判定：${JSON.stringify(actual)}`);
  });
}
