// no-missing-config-tests 统一命名校验用例（REQ-20261214-003 定名，BUG-20261224-002 翻转判定
// 方向）：config 分区递归命名扫描、旧命名形态（-test.、-tests. 连字符形态）逐个报告相对路径、
// 点分命名（配置名.test.mjs，含非守护名文件）一律放行。夹具全部落入 lite-fs 内存卷，经真实
// Linter.verify 执行，每例独立项目路径并在 finally 复位内存卷；守护证据分析不执行受检配置或
// 测试代码。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'litenvi-node/lite-fs.mjs';
import path from 'node:path';
import { Linter } from 'eslint';
import { i_createFixture } from '../lint-fixture.mjs';
import missingConfigTests from 'atb-eslint-plugin/rules/no-missing-config-tests.mjs';

// 驱动真实 ESLint：受检目标是根配置 eslint.config.mjs（内容任意，规则不解析其内容）。
async function f_lint(dir, options = {}, filePath = 'eslint.config.mjs') {
  const linter = new Linter({ cwd: dir });
  const config = [{
    files: ['**/*.mjs'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    plugins: { atb: { rules: { 'no-missing-config-tests': missingConfigTests } } },
    rules: { 'atb/no-missing-config-tests': ['error', options] },
  }];
  const messages = linter.verify('export default [];\n', config, { filename: path.resolve(dir, filePath) });
  return messages;
}

const f_MANIFEST = JSON.stringify({ name: 'fixture', type: 'module' });
// 守护测试样本：清单全证据（URL 真实读取 + name/exports 断言）、根配置全证据（import 说明符读取 + plugins 字段断言）。
const f_PKG_GUARD = "import assert from 'node:assert/strict';\nimport fs from 'node:fs';\nconst m = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));\nassert.equal(m.name, 'fixture');\nassert.ok(Object.hasOwn(m.exports, 'x'));\n";
const f_LINT_GUARD = "import assert from 'node:assert/strict';\nimport cfg from '../../../eslint.config.mjs';\nassert.ok(cfg.plugins !== undefined, 'plugins 在位');\n";
// 错名文件样本：命名校验按文件名判定，内容形态不影响诊断。
const f_PLACEHOLDER = "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\ntest('占位', function testPlaceholderMention() {\n  assert.ok(true, '错名文件内容不参与命名校验');\n});\n";

/** 场景：config 分区根目录与子目录各有一个旧命名形态错名测试文件（-test. 连字符单数与 -tests. 连字符复数，统一命名守护齐备）——两种旧连字符形态逐个独立报告，诊断含各自相对仓库根的相对路径；点分形态文件（含非守护名）不判错名。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：根分区与子目录错名文件逐个报告', async function test_invalid_根分区与子目录错名文件逐个报告() {
  const dir = i_createFixture({
    'package.json': f_MANIFEST,
    'eslint.config.mjs': 'export default [];\n',
    'scripts/tests/config/package-fields.test.mjs': f_PKG_GUARD,
    'scripts/tests/config/eslint.config-rules.test.mjs': f_LINT_GUARD,
    'scripts/tests/config/helper-note.test.mjs': f_PLACEHOLDER,
    'scripts/tests/config/manifest-fields-test.mjs': f_PLACEHOLDER,
    'scripts/tests/config/deep/legacy-tests.mjs': f_PLACEHOLDER,
  });
  try {
    const messages = await f_lint(dir);
    // 预期 1：两个旧连字符形态文件各一条命名诊断
    assert.equal(messages.length, 2, '两个旧形态错名文件应各一条命名诊断');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/config/manifest-fields-test.mjs')), '旧连字符单数文件诊断应含其相对路径');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/config/deep/legacy-tests.mjs')), '深层子目录旧连字符复数文件诊断应含其相对路径');
    // 预期 2：点分形态文件（非守护名）放行，不判错名
    assert.ok(!messages.some((message) => message.message.includes('helper-note.test.mjs')), '点分形态非守护名文件不应判错名');
    // 预期 3：统一命名守护齐备，双配置不报缺守护
    assert.ok(!messages.some((message) => message.messageId === 'missingConfigTestFile'), '双配置守护齐备，不应报缺守护');
  } finally { fs.t_unmock(); }
});

/** 场景：两个旧命名形态文件（-test. 连字符单数，如错误前缀样式的 manifest-fields-test.mjs 与无后缀段样式的 package-test.mjs；统一命名守护齐备）——判定依据是旧连字符形态本身（BUG-20261224-002 起不再核前缀与后缀段），两类都判错名并各自报告相对路径，双配置不报覆盖问题。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：错误前缀与空后缀判错名', async function test_invalid_错误前缀与空后缀判错名() {
  const dir = i_createFixture({
    'package.json': f_MANIFEST,
    'eslint.config.mjs': 'export default [];\n',
    'scripts/tests/config/package-fields.test.mjs': f_PKG_GUARD,
    'scripts/tests/config/eslint.config-rules.test.mjs': f_LINT_GUARD,
    'scripts/tests/config/manifest-fields-test.mjs': f_PLACEHOLDER,
    'scripts/tests/config/package-test.mjs': f_PLACEHOLDER,
  });
  try {
    const messages = await f_lint(dir);
    // 预期 1：两个旧连字符形态文件各一条命名诊断
    assert.equal(messages.length, 2, '两类旧形态错名文件应各一条命名诊断');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/config/manifest-fields-test.mjs')), '旧连字符形态文件诊断应含其相对路径');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/config/package-test.mjs')), '旧连字符形态文件诊断应含其相对路径');
    assert.ok(!messages.some((message) => message.messageId === 'missingConfigTestFile'), '双配置守护齐备，不应再报缺守护');
  } finally { fs.t_unmock(); }
});
