// REQ-20261215-005 红灯用例：SPEC-04 七条衍生规则报错文案末尾的文档出处。
// 每条规则取一个真实可触发的代表诊断，断言文案含「见 <referencesDir>/<文档>.md › <章节>」；
// 路径为缺省 referencesDir（自定义路径跟随由 test-comment-elements.test.mjs 覆盖）。
// 实现前这些用例应红灯：现行文案不含出处段。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'litenvi-node/lite-fs.mjs';
import path from 'node:path';
import { Linter } from 'eslint';
import { createConfig } from 'atb-eslint-plugin/config.mjs';
import { i_createFixture } from '../lint-fixture.mjs';

const f_DEFAULT_DIR = 'agent-team-board/runtime/skills/references';

// 经工厂产出配置并只保留目标规则块，真实 Linter 执行指定夹具文件。
const f_verify = (root, code, ruleId, filename) => {
  const config = createConfig().filter(block => block.plugins || block.rules?.[ruleId]);
  return new Linter({ cwd: root }).verify(code, config, { filename: path.join(root, filename) });
};

/** 场景：no-wrong-access-level 报错文案引用 access-levels.md 的「四个级别」章节（SPEC-04）。
 * 输入：生产文件内未导出且无 f_ 前缀的函数。
 * 预期：notFilePrivate 文案末尾含 access-levels.md 出处（SPEC-04）。 */
test('访问级别规则引用访问级别文档', function testAccessLevelRuleCitesAccessLevelsDoc() {
  const root = i_createFixture({
    'package.json': '{"name":"fixture","type":"module"}',
    'src/tool.mjs': 'export function build() {\n  return 1;\n}\n\nfunction pack() {\n  return build();\n}\n\npack();\n',
  });
  try {
    const messages = f_verify(root, fs.readFileSync(path.join(root, 'src/tool.mjs'), 'utf8'),
      'atb/no-wrong-access-level', 'src/tool.mjs');
    const found = messages.find(message => message.ruleId === 'atb/no-wrong-access-level' && message.messageId === 'notFilePrivate');
    assert.ok(found, '未导出函数缺 f_ 前缀应报 notFilePrivate');
    assert.ok(found.message.includes(`见 ${f_DEFAULT_DIR}/access-levels.md › 四个级别`), `文案应引用 access-levels.md 出处，实际：${found.message}`);
  } finally { fs.t_unmock(); }
});

/** 场景：no-out-of-level-access 报错文案引用 access-levels.md 的「测试访问业务接口与 helper 接口的边界」章节（SPEC-04）。
 * 输入：测试文件导入生产侧 i_ 接口并调用。
 * 预期：testInternalAccess 文案末尾含 access-levels.md 出处（SPEC-04）。 */
test('越级访问规则引用访问级别文档', function testOutOfLevelRuleCitesAccessLevelsDoc() {
  const root = i_createFixture({
    'package.json': '{"name":"fixture","type":"module"}',
    'src/api.mjs': 'export function i_collect() {\n  return 1;\n}\n',
    'scripts/tests/export/probe.test.mjs': [
      "import { i_collect } from '../../src/api.mjs';",
      "import { test } from 'node:test';",
      "import assert from 'node:assert/strict';",
      "test('采集', function testProbeCollect() {",
      "  assert.equal(i_collect(), 1, '应返回 1');",
      '});',
    ].join('\n') + '\n',
  });
  try {
    const messages = f_verify(root, fs.readFileSync(path.join(root, 'scripts/tests/export/probe.test.mjs'), 'utf8'),
      'atb/no-out-of-level-access', 'scripts/tests/export/probe.test.mjs');
    const found = messages.find(message => message.ruleId === 'atb/no-out-of-level-access' && message.messageId === 'testInternalAccess');
    assert.ok(found, '测试访问生产侧 i_ 应报 testInternalAccess');
    assert.ok(found.message.includes(`见 ${f_DEFAULT_DIR}/access-levels.md › 测试访问业务接口与 helper 接口的边界`), `文案应引用 access-levels.md 出处，实际：${found.message}`);
  } finally { fs.t_unmock(); }
});

/** 场景：no-undeclared-entry-in-test 报错文案引用 test-entry.md 的「入口从哪里读取」章节（SPEC-04）。
 * 输入：export 分区测试仅导入并使用声明面之外的模块。
 * 预期：missingExportEntry 文案末尾含 test-entry.md 出处（SPEC-04）。 */
test('入口规则引用测试入口文档', function testEntryRuleCitesTestEntryDoc() {
  const root = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', type: 'module', exports: { '.': './scripts/plugin.mjs' } }),
    'scripts/plugin.mjs': 'export function rules() { return {}; }\n',
    'src/helper.mjs': 'export function helper() {}\n',
    'scripts/tests/export/off-face.test.mjs': [
      "import { helper } from '../../src/helper.mjs';",
      "import { test } from 'node:test';",
      "test('调用', function testOffFaceCall() {",
      '  helper();',
      '});',
    ].join('\n') + '\n',
  });
  try {
    const messages = f_verify(root, fs.readFileSync(path.join(root, 'scripts/tests/export/off-face.test.mjs'), 'utf8'),
      'atb/no-undeclared-entry-in-test', 'scripts/tests/export/off-face.test.mjs');
    const found = messages.find(message => message.ruleId === 'atb/no-undeclared-entry-in-test' && message.messageId === 'missingExportEntry');
    assert.ok(found, '用例仅使用声明面之外模块应报 missingExportEntry');
    assert.ok(found.message.includes(`见 ${f_DEFAULT_DIR}/test-entry.md › 入口从哪里读取`), `文案应引用 test-entry.md 出处，实际：${found.message}`);
  } finally { fs.t_unmock(); }
});

/** 场景：no-missing-bin-tests 报错文案引用 test-entry.md 的「入口从哪里读取」章节（SPEC-04）。
 * 输入：清单 bin 声明 cli 命令且入口文件存在，bin 分区无对应守护用例；受检目标为根配置。
 * 预期：missingBinTestFile 文案末尾含 test-entry.md 出处（SPEC-04）。 */
test('清单命令守护规则引用测试入口文档', function testMissingBinRuleCitesTestEntryDoc() {
  const root = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', bin: { cli: 'scripts/cli.mjs' } }),
    'eslint.config.mjs': 'export default [];\n',
    'scripts/cli.mjs': 'console.log("cli");\n',
  });
  try {
    const messages = f_verify(root, 'export default [];\n', 'atb/no-missing-bin-tests', 'eslint.config.mjs');
    const found = messages.find(message => message.ruleId === 'atb/no-missing-bin-tests' && message.messageId === 'missingBinTestFile');
    assert.ok(found, 'bin 命令缺守护用例应报 missingBinTestFile');
    assert.ok(found.message.includes(`见 ${f_DEFAULT_DIR}/test-entry.md › 入口从哪里读取`), `文案应引用 test-entry.md 出处，实际：${found.message}`);
  } finally { fs.t_unmock(); }
});

/** 场景：no-fixed-sleep-in-test 报错文案引用 test-writing.md 的「测试设计原则」章节（SPEC-04）。
 * 输入：测试文件内直接调用 setTimeout。
 * 预期：realTimer 文案末尾含 test-writing.md 出处（SPEC-04）。 */
test('固定睡眠规则引用测试写作文档', function testFixedSleepRuleCitesTestWritingDoc() {
  const root = i_createFixture({
    'package.json': '{"name":"fixture","type":"module"}',
    'scripts/tests/export/timer.test.mjs': [
      "import { test } from 'node:test';",
      "test('夹具定时', function testFixtureTimer() {",
      '  setTimeout(() => {}, 10);',
      '});',
    ].join('\n') + '\n',
  });
  try {
    const messages = f_verify(root, fs.readFileSync(path.join(root, 'scripts/tests/export/timer.test.mjs'), 'utf8'),
      'atb/no-fixed-sleep-in-test', 'scripts/tests/export/timer.test.mjs');
    const found = messages.find(message => message.ruleId === 'atb/no-fixed-sleep-in-test' && message.messageId === 'realTimer');
    assert.ok(found, '真实定时器应报 realTimer');
    assert.ok(found.message.includes(`见 ${f_DEFAULT_DIR}/test-writing.md › 测试设计原则`), `文案应引用 test-writing.md 出处，实际：${found.message}`);
  } finally { fs.t_unmock(); }
});

/** 场景：no-invalid-test-assertions 报错文案引用 test-writing.md 的「断言规则」章节（SPEC-04）。
 * 输入：断言缺诊断消息的夹具用例。
 * 预期：missingAssertMessage 文案末尾含 test-writing.md 出处（SPEC-04）。 */
test('断言规则引用测试写作文档', function testInvalidAssertionsRuleCitesTestWritingDoc() {
  const root = i_createFixture({
    'package.json': '{"name":"fixture","type":"module"}',
    'scripts/tests/export/loose.test.mjs': [
      "import { test } from 'node:test';",
      "import assert from 'node:assert/strict';",
      "test('夹具断言', function testFixtureLooseAssert() {",
      '  const value = 1;',
      '  assert.equal(value, 1);',
      '});',
    ].join('\n') + '\n',
  });
  try {
    const messages = f_verify(root, fs.readFileSync(path.join(root, 'scripts/tests/export/loose.test.mjs'), 'utf8'),
      'atb/no-invalid-test-assertions', 'scripts/tests/export/loose.test.mjs');
    const found = messages.find(message => message.ruleId === 'atb/no-invalid-test-assertions' && message.messageId === 'missingAssertMessage');
    assert.ok(found, '断言缺诊断消息应报 missingAssertMessage');
    assert.ok(found.message.includes(`见 ${f_DEFAULT_DIR}/test-writing.md › 断言规则`), `文案应引用 test-writing.md 出处，实际：${found.message}`);
  } finally { fs.t_unmock(); }
});
