// no-missing-exports-tests 统一命名校验用例（REQ-20261214-003）：export 分区递归命名扫描、
// 错名测试文件逐个报告相对路径、错误前缀/空后缀/旧命名判错名。夹具全部落入 lite-fs 内存卷，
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

/** 场景：export 分区根目录与子目录各有一个错名测试文件（统一命名覆盖用例在位）——每个错名文件独立报告命名诊断，诊断含各自相对仓库根的相对路径。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：根分区与子目录错名文件逐个报告', function test_invalid_根分区与子目录错名文件逐个报告() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': f_ENTRY,
    'scripts/tests/export/entry-core-test.mjs': f_COVER,
    'scripts/tests/export/legacy-tests.mjs': f_PLACEHOLDER,
    'scripts/tests/export/nested/old-form-tests.mjs': f_PLACEHOLDER,
  });
  try {
    const messages = f_lint(dir);
    assert.equal(messages.length, 2, '两个错名文件应各一条命名诊断');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/export/legacy-tests.mjs')), '根分区错名文件诊断应含其相对路径');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/export/nested/old-form-tests.mjs')), '子目录错名文件诊断应含其相对路径');
  } finally { fs.t_unmock(); }
});

/** 场景：错误前缀（unknown-helper 非入口名）、空后缀（entry-test.mjs）、旧命名（entry-core-tests.mjs）各一个文件（统一命名覆盖用例在位）——三类都判错名并各自报告相对路径，入口方法不报缺失。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：错误前缀与空后缀与旧命名判错名', function test_invalid_错误前缀与空后缀与旧命名判错名() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': f_ENTRY,
    'scripts/tests/export/entry-core-test.mjs': f_COVER,
    'scripts/tests/export/unknown-helper-test.mjs': f_PLACEHOLDER,
    'scripts/tests/export/entry-test.mjs': f_PLACEHOLDER,
    'scripts/tests/export/entry-core-tests.mjs': f_COVER,
  });
  try {
    const messages = f_lint(dir);
    assert.equal(messages.length, 3, '三类错名文件应各一条命名诊断');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/export/unknown-helper-test.mjs')), '错误前缀文件诊断应含其相对路径');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/export/entry-test.mjs')), '空后缀文件诊断应含其相对路径');
    assert.ok(messages.some((message) => message.message.includes('scripts/tests/export/entry-core-tests.mjs')), '旧命名文件诊断应含其相对路径');
    assert.ok(!messages.some((message) => message.messageId === 'missingExportsMethod'), '入口两方法已由合规命名用例实际调用，不应再报缺失');
  } finally { fs.t_unmock(); }
});
