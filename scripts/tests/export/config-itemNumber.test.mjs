// 经公共工厂与真实 Linter 验证条目编号开关，沿用工厂产出的测试范围和规则选项。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { Linter } from 'eslint';
import { createConfig } from 'atb-eslint-plugin/config.mjs';
import { i_createFixture } from '../lint-fixture.mjs';

const f_RULE = 'atb/no-missing-test-comment';
const f_CASES = [
  ['默认不要求条目编号', {}, '验证正常行为', []],
  ['显式关闭不要求条目编号', {requireItemNumberInTest: false}, '验证正常行为', []],
  ['开启后缺少编号报告错误', {requireItemNumberInTest: true}, '验证正常行为', ['missingItemNumber']],
  ['开启后接受需求编号', {requireItemNumberInTest: true}, 'REQ-20261127-001 验证正常行为', []],
  ['开启后接受 Bug 编号', {requireItemNumberInTest: true}, 'BUG-20261127-001 验证正常行为', []],
  ['关闭编号检查仍要求非空注释', {requireItemNumberInTest: false}, '', ['missingElements']],
  ['自定义测试目录内同样要求编号', {testDir: 'custom/tests', requireItemNumberInTest: true}, '验证正常行为', ['missingItemNumber'], 'custom/tests/export/sample.test.mjs'],
  ['自定义目录不会把旧目录继续纳入', {testDir: 'custom/tests', requireItemNumberInTest: true}, '验证正常行为', [], 'scripts/tests/export/sample.test.mjs'],
];

for (const [name, options, comment, expected, relative = 'scripts/tests/export/sample.test.mjs'] of f_CASES) {
  /** 场景：工厂参数决定真实注释规则是否检查编号，测试目录范围仍由工厂统一提供。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
  test(name, function testFactoryItemNumberBehavior() {
    const root = i_createFixture({'package.json': '{"name":"fixture","type":"module"}'});
    try {
      const config = createConfig(options).filter(block => block.plugins || block.rules?.[f_RULE]);
      const code = "import {test} from 'node:test'; import assert from 'node:assert/strict';\n" + (comment ? `/**\n * 场景：${comment}。\n * 输入：构造示例用例注册。\n * 预期：按工厂开关与注释要素产生诊断。\n */\n` : '')
        + "test('验证行为', function testBehavior() {assert.ok(process.version, '应可读取运行时版本');});";
      const actual = new Linter({cwd: root}).verify(code, config, {filename: path.join(root, relative)});
      assert.deepEqual(actual.map(message => [message.ruleId, message.messageId, message.severity]),
        expected.map(message => [f_RULE, message, 2]), `${name}：应按工厂开关与范围生成诊断`);
    } finally { fs.t_unmock(); }
  });
}

/** 场景：省略参数与显式 false 保持同样配置，现有消费项目无需迁移。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
test('条目编号默认配置保持兼容', function testFactoryItemNumberDefault() {
  assert.deepEqual(createConfig(), createConfig({requireItemNumberInTest: false}), '未配置时应保持显式关闭的行为');
});

for (const option of ['true', 1, null, {}, []]) {
  /** 场景：拒绝非布尔的编号开关，避免字符串或数字意外开启检查。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
  test(`拒绝非布尔编号开关 ${JSON.stringify(option)}`, function testFactoryItemNumberInvalidOption() {
    assert.throws(() => createConfig({requireItemNumberInTest: option}),
      {name: 'TypeError', message: 'requireItemNumberInTest 必须为布尔值'}, '非法开关应明确指出参数类型错误');
  });
}
