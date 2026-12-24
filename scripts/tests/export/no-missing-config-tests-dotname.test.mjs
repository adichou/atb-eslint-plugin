// no-missing-config-tests 命名约定翻转红灯用例（BUG-20261224-002）：统一命名改为「以
// .test.(mjs|ts|mts|cts) 结尾、后缀段可省」，带后缀段与不带后缀段的点分新名都计为守护候选、
// 不再判错名；旧 -test. 与 -tests. 形态退出守护候选并判错名，缺守护照报；bin/export 分区与
// 入口规则的守护名识别同步。夹具全部落入 lite-fs 内存卷，经真实 Linter.verify 执行，每例独立
// 项目路径并在 finally 复位内存卷；守护证据分析不执行受检配置或测试代码。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'litenvi-node/lite-fs.mjs';
import path from 'node:path';
import { Linter } from 'eslint';
import { i_createFixture } from '../lint-fixture.mjs';
import missingConfigTests from 'atb-eslint-plugin/rules/no-missing-config-tests.mjs';
import missingExportsTests from 'atb-eslint-plugin/rules/no-missing-exports-tests.mjs';
import entryRule from 'atb-eslint-plugin/rules/no-undeclared-entry-in-test.mjs';

// 私有：驱动真实 ESLint（no-missing-config-tests / no-missing-exports-tests）：受检目标是根配置
// eslint.config.mjs（内容任意，规则不解析其内容）。
function f_lint(dir, ruleName, rule, options = {}, filePath = 'eslint.config.mjs') {
  const linter = new Linter({ cwd: dir });
  const config = [{
    files: ['**/*.mjs'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    plugins: { atb: { rules: { [ruleName]: rule } } },
    rules: { [`atb/${ruleName}`]: ['error', options] },
  }];
  return linter.verify('export default [];\n', config, { filename: path.resolve(dir, filePath) });
}

// 私有：驱动真实入口规则（no-undeclared-entry-in-test 的 config 分区守护名认定）。
function f_checkEntry(code, filename) {
  const root = i_createFixture({ 'package.json': '{"name":"fixture"}', 'eslint.config.mjs': 'export default [{rules:{}}];' });
  try {
    const linter = new Linter({ cwd: root });
    return linter.verify(code, [{ files: ['**/*.mjs'], plugins: { atb: { rules: { entry: entryRule } } }, rules: { 'atb/entry': 'error' } }], { filename: path.join(root, 'scripts/tests/config', filename) }).map((message) => message.messageId);
  } finally { fs.t_unmock(); }
}

const f_MANIFEST = JSON.stringify({ name: 'fixture', type: 'module' });
// 守护测试样本：清单全证据（URL 真实读取 + name/exports 断言）、根配置全证据（import 说明符读取 + plugins 字段断言）。
const f_PKG_GUARD = "import assert from 'node:assert/strict';\nimport fs from 'node:fs';\nconst m = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));\nassert.equal(m.name, 'fixture');\nassert.ok(Object.hasOwn(m.exports, 'x'));\n";
const f_LINT_GUARD = "import assert from 'node:assert/strict';\nimport cfg from '../../../eslint.config.mjs';\nassert.ok(cfg.plugins !== undefined, 'plugins 在位');\n";
// 错名/占位文件样本：命名校验按文件名判定，内容形态不影响诊断。
const f_PLACEHOLDER = "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\ntest('占位', function testPlaceholderMention() {\n  assert.ok(true, '错名文件内容不参与命名校验');\n});\n";
// 入口规则 config 分区样本：真实读取清单并断言 name 字段（证据齐备的守护用例形态）。
const f_ENTRY_READ_ASSERT = "import assert from 'node:assert/strict';\nimport fs from 'litenvi-node/lite-fs.mjs';\nconst config = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));\nassert.equal(config.name, 'fixture');\n";
// export 分区样本：入口命名函数 create + 默认导出对象方法 build，覆盖用例实际调用两成员。
const f_EXPORTS_MANIFEST = JSON.stringify({ name: 'fixture', type: 'module', exports: { '.': './lib/entry.mjs' } });
const f_ENTRY = 'export function create() {\n  return 1;\n}\n\nexport default {\n  build() {\n    return 2;\n  },\n};\n';
const f_COVER = "import { test } from 'node:test';\nimport entry, { create } from '../../../lib/entry.mjs';\n\ntest('create 与 build 均被调用', function testCallsCreateAndBuild() {\n  create();\n  entry.build();\n});\n";

/** 场景：config 分区放带后缀段的点分新名守护文件（package-fields.test.mjs、eslint.config-rules.test.mjs，真实读取 + 关键字段断言齐备）——新命名计为守护候选且不再判错名，零诊断。 输入：用例内登记的夹具与给定输入。预期：真实 Linter.verify 无任何诊断。 单号：BUG-20261224-002 */
test('带后缀段点分新名计为守护不再判错名', function test_带后缀段点分新名计为守护不再判错名() {
  // 输入：证据齐备的 <配置主干>-<后缀段>.test.mjs 双守护文件
  const dir = i_createFixture({
    'package.json': f_MANIFEST,
    'eslint.config.mjs': 'export default [];\n',
    'scripts/tests/config/package-fields.test.mjs': f_PKG_GUARD,
    'scripts/tests/config/eslint.config-rules.test.mjs': f_LINT_GUARD,
  });
  try {
    const messages = f_lint(dir, 'no-missing-config-tests', missingConfigTests);
    // 预期 1：守护成立且命名合规，不应有任何诊断（现状误报 configTestNaming + missingConfigTestFile，红灯）
    assert.deepEqual(messages.map((message) => message.messageId), [], `带后缀段点分新名应为合规守护名，实得：${JSON.stringify(messages.map((message) => message.messageId))}`);
  } finally { fs.t_unmock(); }
});

/** 场景：config 分区放不带后缀段的点分新名守护文件（package.test.mjs、eslint.config.test.mjs，证据齐备）——后缀段可省，同样计为守护候选，零诊断。 输入：用例内登记的夹具与给定输入。预期：真实 Linter.verify 无任何诊断。 单号：BUG-20261224-002 */
test('无后缀段点分新名计为守护不再判错名', function test_无后缀段点分新名计为守护不再判错名() {
  // 输入：证据齐备的 <配置主干>.test.mjs 双守护文件（无后缀段）
  const dir = i_createFixture({
    'package.json': f_MANIFEST,
    'eslint.config.mjs': 'export default [];\n',
    'scripts/tests/config/package.test.mjs': f_PKG_GUARD,
    'scripts/tests/config/eslint.config.test.mjs': f_LINT_GUARD,
  });
  try {
    const messages = f_lint(dir, 'no-missing-config-tests', missingConfigTests);
    // 预期 1：后缀段省略不碍守护成立，不应有任何诊断（现状按空后缀判错名，红灯）
    assert.deepEqual(messages.map((message) => message.messageId), [], `无后缀段点分新名应为合规守护名，实得：${JSON.stringify(messages.map((message) => message.messageId))}`);
  } finally { fs.t_unmock(); }
});

/** 场景：config 分区只有旧连字符形态守护文件（package-fields-test.mjs、eslint.config-rules-test.mjs，证据齐备）——旧形态退出守护候选，双配置按缺守护报告，同时旧形态文件判错名。 输入：用例内登记的夹具与给定输入。预期：两条 missingConfigTestFile 与两条 configTestNaming。 单号：BUG-20261224-002 */
test('旧连字符守护名退出候选缺守护照报', function test_旧连字符守护名退出候选缺守护照报() {
  // 输入：证据齐备但为旧 -test.mjs 形态的双守护文件
  const dir = i_createFixture({
    'package.json': f_MANIFEST,
    'eslint.config.mjs': 'export default [];\n',
    'scripts/tests/config/package-fields-test.mjs': f_PKG_GUARD,
    'scripts/tests/config/eslint.config-rules-test.mjs': f_LINT_GUARD,
  });
  try {
    const messages = f_lint(dir, 'no-missing-config-tests', missingConfigTests);
    const missing = messages.filter((message) => message.messageId === 'missingConfigTestFile');
    const naming = messages.filter((message) => message.messageId === 'configTestNaming');
    // 预期 1：双配置各报一条缺守护（旧形态不再计入守护；现状零诊断，红灯）
    assert.equal(missing.length, 2, `双配置应各报一条缺守护，实得：${JSON.stringify(messages.map((message) => message.messageId))}`);
    assert.ok(missing.some((message) => message.message.includes('package.json')), '缺守护诊断应点名 package.json');
    assert.ok(missing.some((message) => message.message.includes('eslint.config.mjs')), '缺守护诊断应点名 eslint.config.mjs');
    // 预期 2：两个旧形态文件各报一条错名（命名校验只判旧形态）
    assert.equal(naming.length, 2, `两个旧形态文件应各报一条错名，实得：${JSON.stringify(messages.map((message) => message.messageId))}`);
    assert.ok(naming.some((message) => message.message.includes('scripts/tests/config/package-fields-test.mjs')), '错名诊断应含清单守护旧名相对路径');
    assert.ok(naming.some((message) => message.message.includes('scripts/tests/config/eslint.config-rules-test.mjs')), '错名诊断应含根配置守护旧名相对路径');
  } finally { fs.t_unmock(); }
});

/** 场景：config 分区混放点分新名（守护名 package-fields.test.mjs 与非守护名 helper-note.test.mjs）与旧形态（deep/legacy-tests.mjs、manifest-fields-test.mjs）——命名校验只对旧形态判错名，非守护名点分文件放行；仅 eslint.config.mjs 缺守护。 输入：用例内登记的夹具与给定输入。预期：两条 configTestNaming（旧形态）加一条 missingConfigTestFile（eslint.config.mjs）。 单号：BUG-20261224-002 */
test('分区命名校验只判旧连字符形态错名', function test_分区命名校验只判旧连字符形态错名() {
  // 输入：守护名点分文件 + 非守护名点分文件 + 两种旧形态文件
  const dir = i_createFixture({
    'package.json': f_MANIFEST,
    'eslint.config.mjs': 'export default [];\n',
    'scripts/tests/config/package-fields.test.mjs': f_PKG_GUARD,
    'scripts/tests/config/helper-note.test.mjs': f_PLACEHOLDER,
    'scripts/tests/config/deep/legacy-tests.mjs': f_PLACEHOLDER,
    'scripts/tests/config/manifest-fields-test.mjs': f_PLACEHOLDER,
  });
  try {
    const messages = f_lint(dir, 'no-missing-config-tests', missingConfigTests);
    const naming = messages.filter((message) => message.messageId === 'configTestNaming');
    const missing = messages.filter((message) => message.messageId === 'missingConfigTestFile');
    // 预期 1：命名诊断恰好两条且都指向旧形态文件（现状把两个点分文件也判错名，红灯）
    assert.equal(naming.length, 2, `只应对两个旧形态文件报错名，实得：${JSON.stringify(messages.map((message) => `${message.messageId} ${message.message}`))}`);
    assert.ok(naming.some((message) => message.message.includes('scripts/tests/config/deep/legacy-tests.mjs')), '连字符复数旧名应判错名');
    assert.ok(naming.some((message) => message.message.includes('scripts/tests/config/manifest-fields-test.mjs')), '连字符单数旧名应判错名');
    // 预期 2：非守护名点分文件不再判错名
    assert.ok(!messages.some((message) => message.message.includes('helper-note.test.mjs')), '非守护名点分文件不应判错名');
    // 预期 3：清单由 package-fields.test.mjs 守护，仅根配置缺守护
    assert.equal(missing.length, 1, `只应报 eslint.config.mjs 缺守护，实得：${JSON.stringify(messages.map((message) => message.messageId))}`);
    assert.ok(missing[0] && missing[0].message.includes('eslint.config.mjs'), '缺守护诊断应点名 eslint.config.mjs');
  } finally { fs.t_unmock(); }
});

/** 场景：export 分区放点分覆盖名 entry-core.test.mjs（实际调用入口两方法）、旧连字符名 entry-legacy-test.mjs 与非守护名 helper-note.test.mjs——覆盖定位认点分新名，命名校验只判旧形态，入口方法不报缺失。 输入：用例内登记的夹具与给定输入。预期：恰一条 configTestNaming 对应 exportsTestNaming 指向旧形态文件，无 missingExportsMethod。 单号：BUG-20261224-002 */
test('export分区命名同步只判旧形态错名', function test_export分区命名同步只判旧形态错名() {
  // 输入：点分覆盖文件（证据齐备）+ 旧形态占位文件 + 非守护名点分占位文件
  const dir = i_createFixture({
    'package.json': f_EXPORTS_MANIFEST,
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': f_ENTRY,
    'scripts/tests/export/entry-core.test.mjs': f_COVER,
    'scripts/tests/export/entry-legacy-test.mjs': f_PLACEHOLDER,
    'scripts/tests/export/helper-note.test.mjs': f_PLACEHOLDER,
  });
  try {
    const messages = f_lint(dir, 'no-missing-exports-tests', missingExportsTests);
    const naming = messages.filter((message) => message.messageId === 'exportsTestNaming');
    // 预期 1：命名诊断恰好一条且指向旧连字符文件（现状把两个点分文件判错名，红灯）
    assert.equal(naming.length, 1, `只应对旧连字符文件报错名，实得：${JSON.stringify(messages.map((message) => `${message.messageId} ${message.message}`))}`);
    assert.ok(naming[0] && naming[0].message.includes('scripts/tests/export/entry-legacy-test.mjs'), '错名诊断应含旧形态文件相对路径');
    // 预期 2：点分覆盖文件证据被采纳，入口两方法不报缺失；非守护名点分文件放行
    assert.ok(!messages.some((message) => message.messageId === 'missingExportsMethod'), '入口方法已由点分覆盖文件实际调用，不应报缺失');
    assert.ok(!messages.some((message) => message.message.includes('helper-note.test.mjs')), '非守护名点分文件不应判错名');
  } finally { fs.t_unmock(); }
});

/** 场景：入口规则（no-undeclared-entry-in-test）的 config 分区遇到带后缀段点分新名守护文件（package-fields.test.mjs，真实读取 + 断言齐备）——守护名识别扩到新名族，不报 undeclaredConfigTest。 输入：文件名 package-fields.test.mjs 与证据齐备的读取断言代码。预期：messageId 空数组。 单号：BUG-20261224-002 */
test('入口规则按新名族认定config守护文件', function test_入口规则按新名族认定config守护文件() {
  // 输入：config 分区文件 package-fields.test.mjs，真实读取清单并断言 name 字段
  const messageIds = f_checkEntry(f_ENTRY_READ_ASSERT, 'package-fields.test.mjs');
  // 预期 1：新名族被认定为已登记配置的守护文件，不报未登记（现状报 undeclaredConfigTest，红灯）
  assert.deepEqual(messageIds, [], `带后缀段点分新名应被入口规则认定为守护文件，实得：${JSON.stringify(messageIds)}`);
});
