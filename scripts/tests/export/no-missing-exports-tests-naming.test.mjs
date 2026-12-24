// no-missing-exports-tests 统一命名校验用例（REQ-20261214-003 定名，BUG-20261224-002 翻转判定
// 方向）：export 分区递归命名扫描、旧命名形态（-test.、-tests. 连字符形态）测试文件逐个报告
// 相对路径、点分命名（含错误前缀与无后缀段）一律放行不再核前缀。夹具全部落入 lite-fs 内存卷，
// 经真实 Linter.verify 执行，每例独立路径并在 finally 复位内存卷；静态分析不执行受检模块。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'litenvi-node/lite-fs.mjs';
import path from 'node:path';
import { Linter } from 'eslint';
import { i_createFixture } from '../lint-fixture.mjs';
import missingExportsTests from 'atb-eslint-plugin/rules/no-missing-exports-tests.mjs';

// 驱动真实 ESLint：受检目标是包根 eslint.config.mjs（内容任意，规则不解析其内容）。
function f_lint(dir, options = {}, filePath = 'eslint.config.mjs') {
  const linter = new Linter({ cwd: dir });
  const config = [{
    files: ['**/*.mjs'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    plugins: { atb: { rules: { 'no-missing-exports-tests': missingExportsTests } } },
    rules: { 'atb/no-missing-exports-tests': ['error', options] },
  }];
  return linter.verify('export default [];\n', config, { filename: path.resolve(dir, filePath) });
}

const f_manifest = (exports) => JSON.stringify({ name: 'fixture', type: 'module', exports });

// 入口样本：命名函数 create + 默认导出对象方法 build。
const f_ENTRY = 'export function create() {\n  return 1;\n}\n\nexport default {\n  build() {\n    return 2;\n  },\n};\n';
// 覆盖样本：用例内实际调用 create 与 build（默认导出对象方法）。
const f_COVER = "import { test } from 'node:test';\nimport entry, { create } from '../../../lib/entry.mjs';\n\ntest('create 与 build 均被调用', function testCallsCreateAndBuild() {\n  create();\n  entry.build();\n});\n";
// 错名文件样本：命名校验按文件名判定，内容形态不影响诊断。
const f_PLACEHOLDER = "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\ntest('占位', function testPlaceholderMention() {\n  assert.ok(true, '错名文件内容不参与命名校验');\n});\n";

/** 场景：export 分区根目录与子目录各有一个旧命名形态错名测试文件（-tests. 连字符复数；统一命名点分覆盖用例在位）——每个旧形态文件独立报告命名诊断，诊断含各自相对仓库根的相对路径。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：根分区与子目录错名文件逐个报告', function test_invalid_根分区与子目录错名文件逐个报告() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': f_ENTRY,
    'scripts/tests/export/entry-core.test.mjs': f_COVER,
    'scripts/tests/export/legacy-tests.mjs': f_PLACEHOLDER,
    'scripts/tests/export/nested/old-form-tests.mjs': f_PLACEHOLDER,
  });
  try {
    const messages = f_lint(dir);
    assert.equal(messages.length, 2, '两个旧形态错名文件应各一条命名诊断');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/export/legacy-tests.mjs')), '根分区旧形态文件诊断应含其相对路径');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/export/nested/old-form-tests.mjs')), '子目录旧形态文件诊断应含其相对路径');
    assert.ok(!messages.some((message) => message.messageId === 'missingExportsMethod'), '入口两方法已由点分覆盖用例实际调用，不应再报缺失');
  } finally { fs.t_unmock(); }
});

/** 场景：旧命名形态（-test. 连字符单数，含错误前缀样式的 unknown-helper-test.mjs 与无后缀段样式的 entry-test.mjs）与旧复数命名（entry-core-tests.mjs）各一个文件（点分覆盖用例在位）——只对旧连字符形态判错名并各自报告相对路径（BUG-20261224-002 起不再核前缀与后缀段），点分形态放行，入口方法不报缺失。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：错误前缀与空后缀与旧命名判错名', function test_invalid_错误前缀与空后缀与旧命名判错名() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': f_ENTRY,
    'scripts/tests/export/entry-core.test.mjs': f_COVER,
    'scripts/tests/export/unknown-helper.test.mjs': f_PLACEHOLDER,
    'scripts/tests/export/unknown-helper-test.mjs': f_PLACEHOLDER,
    'scripts/tests/export/entry-test.mjs': f_PLACEHOLDER,
    'scripts/tests/export/entry-core-tests.mjs': f_COVER,
  });
  try {
    const messages = f_lint(dir);
    // 预期 1：只对三个旧连字符形态文件各报一条命名诊断
    assert.equal(messages.length, 3, '三个旧形态错名文件应各一条命名诊断');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/export/unknown-helper-test.mjs')), '旧连字符单数文件诊断应含其相对路径');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/export/entry-test.mjs')), '旧连字符单数文件诊断应含其相对路径');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/export/entry-core-tests.mjs')), '旧连字符复数文件诊断应含其相对路径');
    // 预期 2：点分形态（含错误前缀 unknown-helper.test.mjs）放行
    assert.ok(!messages.some((message) => message.message.includes('scripts/tests/export/unknown-helper.test.mjs')), '错误前缀点分文件不应判错名');
    // 预期 3：入口两方法已由点分覆盖用例实际调用，不应再报缺失
    assert.ok(!messages.some((message) => message.messageId === 'missingExportsMethod'), '入口两方法已由合规命名用例实际调用，不应再报缺失');
  } finally { fs.t_unmock(); }
});

// ---- litenvi-node 身份的原生对照守护名豁免（REQ-20261222-002 SPEC-03、BUG-20261224-002）----
// 包身份与模块豁免侧同一套校验（name litenvi-node、type module、exports['./lite-*.mjs'] 形状一致），
// 守护名识别与角色授权同一口径：新形态 native-reference[-<后缀>].test.<ext>（与统一命名同族）+
// 过渡期并放的两种旧形态（旧统一命名 native-reference-<后缀>-test.<ext> 与旧点分
// native-reference.test.<ext>）。

// litenvi-node 身份夹具样本：exports 形状与下游一致，入口对象无公开成员（不引入缺失方法诊断）。
const f_LITENVI_MANIFEST = JSON.stringify({ name: 'litenvi-node', type: 'module', exports: { './lite-*.mjs': './scripts/lite-*.mjs' } });
const f_LITENVI_ENTRY = 'export default {};\n';

/** 场景：litenvi-node 身份夹具的 export 分区放旧守护名 native-reference.test.mjs——与模块豁免侧同一识别，不判错名。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：litenvi 身份旧守护名不判错名', function testLitenviNativeReferenceLegacyNameAllowed() {
  const dir = i_createFixture({
    'package.json': f_LITENVI_MANIFEST,
    'eslint.config.mjs': 'export default [];\n',
    'scripts/lite-timer.mjs': f_LITENVI_ENTRY,
    'scripts/tests/export/native-reference.test.mjs': f_PLACEHOLDER,
  });
  try {
    const messages = f_lint(dir);
    assert.equal(messages.filter((message) => message.messageId === 'exportsTestNaming').length, 0, 'litenvi-node 身份的旧守护名不应判错名');
  } finally { fs.t_unmock(); }
});

/** 场景：litenvi-node 身份夹具的原生对照按统一命名（native-reference 前缀 + 非空后缀）改名——与角色授权同一口径，不判错名。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：litenvi 身份统一命名对照不判错名', function testLitenviNativeReferenceUnifiedNameAllowed() {
  const dir = i_createFixture({
    'package.json': f_LITENVI_MANIFEST,
    'eslint.config.mjs': 'export default [];\n',
    'scripts/lite-timer.mjs': f_LITENVI_ENTRY,
    'scripts/tests/export/native-reference-core.test.mjs': f_PLACEHOLDER,
  });
  try {
    const messages = f_lint(dir);
    assert.equal(messages.filter((message) => message.messageId === 'exportsTestNaming').length, 0, 'litenvi-node 身份的统一命名对照不应判错名');
  } finally { fs.t_unmock(); }
});

/** 场景：非 litenvi-node 身份夹具的同名旧守护名照报错名（豁免不开放给其他项目；旧统一命名 -test. 形态判旧形态错名）。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：非 litenvi 身份旧守护名照报', function testNonLitenviNativeReferenceStillReported() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': f_ENTRY,
    'scripts/tests/export/entry-core.test.mjs': f_COVER,
    'scripts/tests/export/native-reference-core-test.mjs': f_PLACEHOLDER,
  });
  try {
    const messages = f_lint(dir);
    assert.equal(messages.filter((message) => message.messageId === 'exportsTestNaming').length, 1, '非 litenvi-node 身份的旧守护名应照报错名');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/export/native-reference-core-test.mjs')), '命名诊断应含旧守护名相对路径');
  } finally { fs.t_unmock(); }
});

/** 场景：litenvi-node 身份下非守护名的旧形态文件（other-note-test.mjs）照报错名——豁免只认 native-reference 守护名，其余旧连字符形态照判错名。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：litenvi 身份非守护名照报', function testLitenviOtherDotNameStillReported() {
  const dir = i_createFixture({
    'package.json': f_LITENVI_MANIFEST,
    'eslint.config.mjs': 'export default [];\n',
    'scripts/lite-timer.mjs': f_LITENVI_ENTRY,
    'scripts/tests/export/other-note-test.mjs': f_PLACEHOLDER,
  });
  try {
    const messages = f_lint(dir);
    assert.equal(messages.filter((message) => message.messageId === 'exportsTestNaming').length, 1, 'litenvi-node 身份的非守护名旧形态文件应照报错名');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/export/other-note-test.mjs')), '命名诊断应含该文件相对路径');
  } finally { fs.t_unmock(); }
});
