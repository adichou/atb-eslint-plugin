// lite-browser 观察接口按契约标为只读；真实 Linter 分析代码，不执行业务字符串或修改真实账本。
// 登记面：litenvi-node/lite-browser.mjs 默认导出下 t_clipboard.t_calls（{ method, text }[]）与
// t_events.t_calls（{ type, defaultPrevented }[]），以及页面端 lite-browser-clipboard /
// lite-browser-events 模块默认导出的同名 t_calls（形状一致），与其他 lite 门面观察接口同口径。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { Linter } from 'eslint';
import boundaries from 'atb-eslint-plugin/rules/no-observation-data-write-in-test.mjs';
import { i_createFixture } from '../lint-fixture.mjs';

const f_IMPORTS = "import liteBrowser from 'litenvi-node/lite-browser.mjs'; import pageClipboard from 'litenvi-node/lite-browser-clipboard.mjs'; import pageEvents from 'litenvi-node/lite-browser-events.mjs';\n";
const f_CASES = [
  ['读取门面剪贴板记录', 'const calls = liteBrowser.t_clipboard.t_calls(); console.log(calls.length, calls[0]?.method, calls[0]?.text);', false],
  ['读取门面事件记录与页面端模块', 'console.log(liteBrowser.t_events.t_calls()[0]?.type, liteBrowser.t_events.t_calls()[0]?.defaultPrevented, pageClipboard.t_calls().length, pageEvents.t_calls().length);', false],
  ['普通同名接口不冒认', 'const fake = { t_calls() { return []; } }; fake.t_calls().pop();', false],
  ['未登记模块不冒认观察接口', 'import other from "other"; other.t_calls().pop();', false],
  ['map 产生独立数据', 'const methods = liteBrowser.t_clipboard.t_calls().map(item => item.method); methods.sort();', false],
  ['structuredClone 复制的新数据可写', 'const copy = structuredClone(liteBrowser.t_events.t_calls()); copy.pop(); copy.push({ type: "click" });', false],
  ['参数与环境装配输入保持可写', 'const preset = ["x"]; liteBrowser.t_clipboard.t_mock({ text: preset.join("") }); preset.push("y");', false],
  ['push 门面剪贴板记录', 'liteBrowser.t_clipboard.t_calls().push({ method: "writeText", text: "fake" });', true],
  ['pop 门面事件记录', 'liteBrowser.t_events.t_calls().pop();', true],
  ['修改剪贴板记录字段', 'liteBrowser.t_clipboard.t_calls()[0].text = "fake";', true],
  ['修改事件记录字段', 'liteBrowser.t_events.t_calls()[0].defaultPrevented = true;', true],
  ['排序观察数据', 'liteBrowser.t_events.t_calls().sort();', true],
  ['页面端剪贴板模块记录只读', 'pageClipboard.t_calls().splice(0, 1);', true],
  ['页面端事件模块记录只读', 'pageEvents.t_calls().reverse();', true],
  ['普通别名仍只读', 'const records = liteBrowser.t_clipboard.t_calls(); const alias = records; alias[0].method = "fake";', true],
  ['门面装配返回公共门面仍可追踪', 'liteBrowser.t_clipboard.t_mock().t_calls().pop();', true],
  ['数组解构记录仍只读', 'const [first] = liteBrowser.t_events.t_calls(); first.type = "fake";', true],
  ['filter 后共享记录仍只读', 'const filtered = liteBrowser.t_clipboard.t_calls().filter(item => item.method === "writeText"); filtered[0].text = "fake";', true],
  ['未知嵌套字段仍共享只读引用', 'liteBrowser.t_events.t_calls()[0].target.depth = 1;', true],
  ['Object 写入方法修改观察对象', 'Object.assign(liteBrowser.t_clipboard.t_calls()[0], { text: "fake" });', true],
  ['for of 元素仍只读', 'for (const item of pageEvents.t_calls()) { item.defaultPrevented = true; }', true],
];

for (const [name, code, invalid] of f_CASES) {
  /** 场景：按登记来源追踪 lite-browser 共享观察数据，仅阻止对该数据的修改。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
  test(name, function test_lite_browser_observations_name() {
    const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
    try {
      const actual = new Linter({ cwd: root }).verify(f_IMPORTS + code, [{
        files: ['**/*.mjs'],
        plugins: { atb: { rules: { boundaries } } },
        rules: { 'atb/boundaries': 'error' },
      }], { filename: path.join(root, 'scripts/tests/export/browser.test.mjs') });
      assert.deepEqual(actual.map(message => message.messageId), invalid ? ['observationMutation'] : [], name + '应按契约和共享关系判断：' + JSON.stringify(actual));
      for (const message of actual) assert.ok(message.line > 0 && message.column > 0, '诊断应定位到实际修改操作');
    } finally { fs.t_unmock(); }
  });
}
