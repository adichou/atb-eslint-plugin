// lite-browser 页面创建入口（t_page / t_open 解构与成员）的 ui 入口识别用例：入口规则据此
// 认可页面证据，导航缺失的对照用例仍照报。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { Linter } from 'eslint';
import plugin from 'atb-eslint-plugin';
import { i_createFixture } from '../lint-fixture.mjs';

const f_RUNNER = "import { test } from 'node:test';\nimport cp from 'node:child_process';\nimport liteBrowser from 'litenvi-node/lite-browser.mjs';\n";
const f_CASES = [
  { name: 't_page 取页认可启动与导航入口', code: f_RUNNER + "test('A', async function test_a(t) {\n  cp.spawn('cli', ['--serve']);\n  const page = await liteBrowser.t_page();\n  await page.goto('http://127.0.0.1:4173/');\n  await page.getByRole('heading').click(); });", errors: [] },
  { name: 't_open 解构 page 认可入口', code: f_RUNNER + "test('A', async function test_a(t) {\n  cp.spawn('cli', ['--serve']);\n  const { page } = await liteBrowser.t_open({ url: '/' });\n  await page.goto('http://127.0.0.1:4173/');\n  await page.getByRole('heading').click(); });", errors: [] },
  { name: 't_open 成员 page 认可入口', code: f_RUNNER + "test('A', async function test_a(t) {\n  cp.spawn('cli', ['--serve']);\n  const f = await liteBrowser.t_open({ url: '/' });\n  await f.page.goto('http://127.0.0.1:4173/');\n  await f.page.getByRole('heading').click(); });", errors: [] },
  { name: '无导航仍报缺失导航（识别不能代替证据）', code: f_RUNNER + "test('A', async function test_a(t) {\n  cp.spawn('cli', ['--serve']);\n  const page = await liteBrowser.t_page();\n  await page.getByRole('heading').click(); });", errors: ['missingIndexNavigation'] },
];

for (const entry of f_CASES) {
  /** 场景：lite-browser 改名后的页面创建形态按入口证据识别，导航缺失照报。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
  test(entry.name, function test_lite_browser_entry_name() {
    const file = 'scripts/tests/ui/sample.test.mjs';
    const root = i_createFixture({ 'package.json': JSON.stringify({ name: 'fixture', type: 'module', bin: { cli: 'src/cli.mjs' } }), 'src/cli.mjs': '', [file]: entry.code });
    try {
      const actual = new Linter({ cwd: root }).verify(entry.code, [{ plugins: { atb: plugin }, rules: { 'atb/no-undeclared-entry-in-test': ['error', { uiTest: { startup: 'cli --serve', enabled: true, index: '/' } }] } }], { filename: path.join(root, file) });
      assert.deepEqual(actual.map(message => message.messageId), entry.errors, `${entry.name}：应按页面来源判定入口证据：${JSON.stringify(actual)}`);
    } finally { fs.t_unmock(); }
  });
}
