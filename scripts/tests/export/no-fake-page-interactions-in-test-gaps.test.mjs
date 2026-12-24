// no-fake-page-interactions-in-test 漏报补齐用例（REQ-20261208-005）：夹具句柄形态的页面
//（如 lite-board 返回的 f.page）此前不被识别，evaluate 内的写请求与合成点击全部漏报；
// 补齐后按同一口径命中，同时钉住「只读 fetch 与非 click 事件放行」的既定设计。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { Linter } from 'eslint';
import fakePage from 'atb-eslint-plugin/rules/no-fake-page-interactions-in-test.mjs';
import fixedSleep from 'atb-eslint-plugin/rules/no-fixed-sleep-in-test.mjs';
import { i_createFixture } from '../lint-fixture.mjs';

const f_RUNNER = "import { test } from 'node:test';\n";
const f_CASES = [
  ['evaluate 内只读 fetch 放行', f_RUNNER + 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(async () => (await fetch("/api/list")).json()); });', []],
  ['locator.click 真实点击放行', f_RUNNER + 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.locator("#btn").click(); });', []],
  ['夹具 page 字符串 evaluate 写请求报告', f_RUNNER + 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(`fetch("/api/batch/create", { method: "POST", body: "{}" })`); });', ['fetchWrite']],
  ['夹具 page 回调内写请求报告', f_RUNNER + 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(() => { fetch("/api/save", { method: "POST", body: "{}" }); }); });', ['fetchWrite']],
  ['夹具 page 回调内 MouseEvent click 合成报告', f_RUNNER + 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(() => { panel.dispatchEvent(new MouseEvent("click")); }); });', ['syntheticClick']],
  ['evaluate 内 DOM 元素 click 合成报告', f_RUNNER + 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(() => { const go = document.querySelector("#go"); go.click(); }); });', ['syntheticClick']],
  ['evaluate 内 DOM 元素 dispatchEvent click 合成报告', f_RUNNER + 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(() => { document.getElementById("box").dispatchEvent("click"); }); });', ['syntheticClick']],
  ['夹具 page 回调内 Event click 合成报告', f_RUNNER + 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(() => { document.dispatchEvent(new Event("click")); }); });', ['syntheticClick']],
  ['夹具 page route 伪响应报告', f_RUNNER + 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.route("**/api/list", route => route.fulfill({ body: "{}" })); });', ['routeStub']],
  ['夹具 page 强制点击报告', f_RUNNER + 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.locator("#btn").click({ force: true }); });', ['forcedInteraction']],
  ['非 click 字面量的事件放行（既定设计）', f_RUNNER + 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(() => { panel.dispatchEvent(new Event("input")); }); });', []],
  ['evaluate 内普通函数调用不受点击禁令影响', f_RUNNER + 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f.page.evaluate(() => { document.body.focus(); window.scrollBy(0, 10); }); });', []],
  ['lite-browser t_page 句柄的 evaluate 写请求报告', f_RUNNER + 'import liteBrowser from \'litenvi-node/lite-browser.mjs\';\n' + 'test("示例", async function test_x(t) { const page = await liteBrowser.t_page();\n  await page.evaluate(`fetch("/api/save", { method: "POST", body: "{}" })`); });', ['fetchWrite']],
  ['lite-browser t_open 解构句柄的 evaluate 写请求报告', f_RUNNER + 'import liteBrowser from \'litenvi-node/lite-browser.mjs\';\n' + 'test("示例", async function test_x(t) { const { page } = await liteBrowser.t_open({ url: "/" });\n  await page.evaluate(() => { fetch("/api/save", { method: "POST", body: "{}" }); }); });', ['fetchWrite']],
  ['lite-browser t_page 句柄的 evaluate 合成点击报告', f_RUNNER + 'import liteBrowser from \'litenvi-node/lite-browser.mjs\';\n' + 'test("示例", async function test_x(t) { const page = await liteBrowser.t_page();\n  await page.evaluate(() => { const go = document.querySelector("#go"); go.click(); }); });', ['syntheticClick']],
  ['lite-browser t_page 句柄真实 locator 点击放行', f_RUNNER + 'import liteBrowser from \'litenvi-node/lite-browser.mjs\';\n' + 'test("示例", async function test_x(t) { const page = await liteBrowser.t_page();\n  await page.locator("#btn").click(); });', []],
  ['helper 页面形参的 evaluate 写请求报告', f_RUNNER + 'import liteBrowser from \'litenvi-node/lite-browser.mjs\';\n' + 'async function f_post(page) { await page.evaluate(() => { fetch("/api/save", { method: "POST", body: "{}" }); }); }\n'
    + 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f_post(f.page); });', ['fetchWrite']],
  ['helper 页面形参的合成点击报告', f_RUNNER + 'import liteBrowser from \'litenvi-node/lite-browser.mjs\';\n' + 'async function f_click(page) { await page.evaluate(() => { document.querySelector("#go").click(); }); }\n'
    + 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f_click(f.page); });', ['syntheticClick']],
  ['helper 页面形参的固定等待报告', f_RUNNER + 'import liteBrowser from \'litenvi-node/lite-browser.mjs\';\n' + 'async function f_wait(page) { await page.waitForTimeout(500); }\n'
    + 'test("示例", async function test_x(t) { const f = await i_open(t);\n  await f_wait(f.page); });', ['fixedSleep']],
];

for (const [name, code, expected] of f_CASES) {
  /** 场景：夹具句柄形态的页面同样按真实交互契约检查。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
  test(name, function test_fake_page_interactions_gap_name() {
    const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
    try {
      const actual = new Linter({ cwd: root }).verify(code, [{
        files: ['**/*.mjs'],
        plugins: { atb: { rules: { fake: fakePage, fixed: fixedSleep } } },
        rules: { 'atb/fake': ['error', { banDirectHttp: true }], 'atb/fixed': 'error' },
      }], { filename: path.join(root, 'scripts/tests/ui/sample.test.mjs') });
      assert.deepEqual(actual.map(message => message.messageId), expected, `${name}：应按交互真实性判定：${JSON.stringify(actual)}`);
    } finally { fs.t_unmock(); }
  });
}
