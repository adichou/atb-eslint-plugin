// lite-browser 子对象装配的逐例清理用例：配对区分到子对象（t_clipboard / t_events / t_timer），
// 卸载一个子对象不能顶替另一个；清理须发生在清理阶段（finally / t.after / afterEach 等同生命
// 周期钩子），兄弟用例与文件级 after 不能代替本例清理；helper 间接装配按既有调用链追踪。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { Linter } from 'eslint';
import plugin from 'atb-eslint-plugin';
import { i_createFixture } from '../lint-fixture.mjs';

const f_IMPORTS = "import { test, after, afterEach } from 'node:test';\nimport liteBrowser from 'litenvi-node/lite-browser.mjs';\n";
const f_CASES = [
  { name: '剪贴板装配在本例 finally 复位不报', code: "test('A',function a(){liteBrowser.t_clipboard.t_mock();try{liteBrowser.t_clipboard.t_calls();}finally{liteBrowser.t_clipboard.t_unmock();}});", errors: [] },
  { name: '事件观察经 t.after 停止不报', code: "test('A',function a(t){liteBrowser.t_events.t_watch();t.after(()=>liteBrowser.t_events.t_unwatch());});", errors: [] },
  { name: '定时器装配由 afterEach 复位不报', code: "afterEach(()=>liteBrowser.t_timer.t_unmock());test('A',function a(){liteBrowser.t_timer.t_mock();});", errors: [] },
  { name: 'helper 内装配并在 t.after 复位不报', code: "import {i_setup} from './helper.mjs';test('A',function a(t){i_setup(t);});", helper: "import liteBrowser from 'litenvi-node/lite-browser.mjs';export function i_setup(t){liteBrowser.t_clipboard.t_mock();t.after(()=>liteBrowser.t_clipboard.t_unmock());}", errors: [] },
  { name: '剪贴板与事件都装配并各自复位不报', code: "test('A',function a(){liteBrowser.t_clipboard.t_mock();liteBrowser.t_events.t_watch();try{liteBrowser.t_events.t_calls();}finally{liteBrowser.t_clipboard.t_unmock();liteBrowser.t_events.t_unwatch();}});", errors: [] },
  { name: '剪贴板装配后漏清报错', code: "test('A',function a(){liteBrowser.t_clipboard.t_mock();liteBrowser.t_clipboard.t_calls();});", errors: ['unregisteredAssembly'] },
  { name: '事件观察后漏停报错', code: "test('A',function a(){liteBrowser.t_events.t_watch();});", errors: ['unregisteredAssembly'] },
  { name: '定时器装配后漏清报错', code: "test('A',function a(){liteBrowser.t_timer.t_mock();});", errors: ['unregisteredAssembly'] },
  { name: '只清了剪贴板、没停事件观察要报错', code: "test('A',function a(){liteBrowser.t_clipboard.t_mock();liteBrowser.t_events.t_watch();try{}finally{liteBrowser.t_clipboard.t_unmock();}});", errors: ['unregisteredAssembly'] },
  { name: '跨子对象的清理方法不能顶替', code: "test('A',function a(){liteBrowser.t_clipboard.t_mock();try{}finally{liteBrowser.t_timer.t_unmock();}});", errors: ['unregisteredAssembly'] },
  { name: '兄弟用例的清理不能代替本例', code: "test('A',function a(){liteBrowser.t_clipboard.t_mock();});test('B',function b(){try{}finally{liteBrowser.t_clipboard.t_unmock();}});", errors: ['unregisteredAssembly'] },
  { name: '文件级 after 不能代替本例清理', code: "after(()=>liteBrowser.t_clipboard.t_unmock());test('A',function a(){liteBrowser.t_clipboard.t_mock();});", errors: ['unregisteredAssembly'] },
  { name: 'helper 装配但全程未清理报错', code: "import {i_setup} from './helper.mjs';test('A',function a(){i_setup(t);});", helper: "import liteBrowser from 'litenvi-node/lite-browser.mjs';export function i_setup(t){liteBrowser.t_clipboard.t_mock();}", errors: ['unregisteredAssembly'] },
  { name: '用例体内顺序调用不算清理（须清理阶段）', code: "test('A',function a(){liteBrowser.t_events.t_watch();liteBrowser.t_events.t_unwatch();});", errors: ['unregisteredAssembly'] },
  { name: '从未调用的清理函数不顶替', code: "test('A',function a(){liteBrowser.t_events.t_watch();const off=()=>liteBrowser.t_events.t_unwatch();});", errors: ['unregisteredAssembly'] },
  { name: '条件装配且登记了同生命周期清理不报', code: "test('A',async function a(t){const options={timerMock:true};t.after(async()=>{await liteBrowser.t_timer.t_unmock();});if(options.timerMock)await liteBrowser.t_timer.t_mock({});});", errors: [] },
  { name: '条件装配但无清理仍报', code: "test('A',async function a(){const options={timerMock:true};if(options.timerMock)await liteBrowser.t_timer.t_mock({});});", errors: ['unregisteredAssembly'] },
  { name: '循环变量遮蔽 t 不影响 helper 装配的归账', code: "import {i_setup} from './helper.mjs';test('A',async function a(t){await i_setup(t);for(const t of ['x']){}});", helper: "import liteBrowser from 'litenvi-node/lite-browser.mjs';export async function i_setup(t){liteBrowser.t_events.t_watch();t.after(()=>liteBrowser.t_events.t_unwatch());}", errors: [] },
  { name: '遮蔽时不清理仍逐例报错', code: "import {i_setup} from './helper.mjs';test('A',async function a(t){await i_setup(t);for(const t of ['x']){}});", helper: "import liteBrowser from 'litenvi-node/lite-browser.mjs';export async function i_setup(t){liteBrowser.t_events.t_watch();}", errors: ['unregisteredAssembly'] },
];

for (const entry of f_CASES) {
  /** 场景：lite-browser 子对象装配按登记配对逐例核对清理，配对区分到子对象且只认可清理阶段。 */
  test(entry.name, function test_lite_browser_cleanup_name() {
    const file = 'scripts/tests/bin/sample.test.mjs';
    const code = f_IMPORTS + entry.code;
    const root = i_createFixture({ 'package.json': JSON.stringify({ name: 'fixture', type: 'module', bin: { cli: 'src/cli.mjs' } }), 'src/cli.mjs': '', [file]: code,
      'scripts/tests/bin/helper.mjs': entry.helper ?? '' });
    try {
      const actual = new Linter({ cwd: root }).verify(code, [{ plugins: { atb: plugin }, rules: { 'atb/no-uncleanup-injection-in-test': 'error' } }], { filename: path.join(root, file) });
      assert.deepEqual(actual.map(message => message.messageId), entry.errors, `${entry.name}：应按登记配对逐例核对：${JSON.stringify(actual)}`);
    } finally { fs.t_unmock(); }
  });
}
