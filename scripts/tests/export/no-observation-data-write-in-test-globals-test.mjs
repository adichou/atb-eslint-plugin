// 页面只读诊断出口（window.boardPerf）按观察数据同口径只读：读取放行，修改报告。
// 登记面见 readonly-observations.mjs 的页面只读诊断全局清单。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { Linter } from 'eslint';
import boundaries from 'atb-eslint-plugin/rules/no-observation-data-write-in-test.mjs';
import { i_createFixture } from '../lint-fixture.mjs';

const f_CASES = [
  ['读取登记的页面诊断出口放行', 'const records = window.boardPerf; console.log(records.length, records.map(item => item.path));', false],
  ['解构与别名读取放行', 'const [last] = window.boardPerf.slice(-1); const alias = window.boardPerf; console.log(alias[0]?.path, last);', false],
  ['map 产生独立数据可写', 'const names = window.boardPerf.map(item => item.path); names.sort();', false],
  ['slice 的新容器可写', 'const copy = window.boardPerf.slice(); copy.pop();', false],
  ['未登记的 window 属性不是观察数据', 'window.otherThing.push(1);', false],
  ['window 上登记名以外的赋值不受本规则管', 'window.state = {};', false],
  ['push 诊断记录', 'window.boardPerf.push({ path: "/x", ms: 1 });', true],
  ['pop 与 sort 诊断记录', 'window.boardPerf.pop(); window.boardPerf.sort();', ['observationMutation', 'observationMutation']],
  ['修改诊断记录字段', 'window.boardPerf[0].ms = 0;', true],
  ['别名修改诊断记录', 'const records = window.boardPerf; records[0].path = "x";', true],
  ['splice 诊断记录', 'window.boardPerf.splice(0, 1);', true],
];

for (const [name, code, invalid] of f_CASES) {
  /** 场景：登记的页面只读诊断出口按观察数据同口径判读写。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
  test(name, function test_page_published_globals_name() {
    const root = i_createFixture({ 'package.json': '{"name":"fixture","type":"module"}' });
    try {
      const actual = new Linter({ cwd: root }).verify(code, [{
        files: ['**/*.mjs'],
        plugins: { atb: { rules: { boundaries } } },
        rules: { 'atb/boundaries': 'error' },
      }], { filename: path.join(root, 'scripts/tests/export/perf.test.mjs') });
      assert.deepEqual(actual.map(message => message.messageId), Array.isArray(invalid) ? invalid : invalid ? ['observationMutation'] : [], name + '应按登记出口判读写：' + JSON.stringify(actual));
    } finally { fs.t_unmock(); }
  });
}
