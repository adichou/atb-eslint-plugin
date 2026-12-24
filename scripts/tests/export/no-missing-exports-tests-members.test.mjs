// no-missing-exports-tests 访问级别区分用例（REQ-20261222-001）：入口成员识别时按
// naming-conventions 的 i_accessLevelOf 前缀分类——i_ 包内协作成员不要求测试证据也不报错
//（按访问级别纪律，测试本就不得调用生产侧 i_），f_ 越级导出归 no-wrong-access-level 等规则
// 处理、本规则不重复报告；无前缀公开成员与 t_ 测试专用成员仍要求实际调用证据。夹具全部落入
// lite-fs 内存卷，经真实 Linter.verify 执行，每例独立路径并在 finally 复位；静态分析不执行受检模块。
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

// 入口样本：无前缀公开函数 create、包内协作函数 i_helper、测试专用函数 t_mock 三级并存。
const f_ENTRY = 'export function create() {\n  return 1;\n}\n\nexport function i_helper() {\n  return 2;\n}\n\nexport function t_mock() {\n  return 3;\n}\n';
// 覆盖样本：用例内实际调用 t_mock（i_ 与 create 均不调用）。
const f_COVER = "import { test } from 'node:test';\nimport { t_mock } from '../../../lib/entry.mjs';\n\ntest('t_mock 被调用', function testCallsMock() {\n  t_mock();\n});\n";

/**
 * 场景：同一入口的无前缀公开成员缺证据照报，i_ 包内成员不再要求证据，t_ 测试专用成员有实际
 * 调用即放行——只报真实缺口（从 no-missing-exports-tests 规则的公开入口覆盖核对触发）。
 * 输入：入口同时导出 create（无覆盖）、i_helper（无覆盖）、t_mock（有覆盖），覆盖文件只调用 t_mock。
 * 预期：恰好 1 条 missingExportsMethod 且点名 create——i_ 与已覆盖的 t_mock 均不报告。
 * 单号：REQ-20261222-001
 */
test('混合级别只报无前缀真实缺口', function testMixedLevelsReportOnlyRealGap() {
  // 输入：三级成员并存的入口 + 只覆盖 t_mock 的约定命名用例
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': f_ENTRY,
    'scripts/tests/export/entry-core.test.mjs': f_COVER,
  });
  try {
    const messages = f_lint(dir);
    // 预期 1：只报 create 一条缺失
    assert.equal(messages.length, 1, '应恰好报告 create 一条缺失');
    assert.equal(messages[0].messageId, 'missingExportsMethod', 'messageId 应为 missingExportsMethod');
    assert.match(messages[0].message, /'create'/, '报告应指出 create');
    // 预期 2：i_ 与已覆盖的 t_ 成员不出现在报告中
    assert.doesNotMatch(messages[0].message, /i_helper|t_mock/, 'i_ 与已覆盖的 t_ 成员不应出现在报告中');
  } finally { fs.t_unmock(); }
});

/**
 * 场景：i_ 包内成员单独导出且无任何覆盖时不报缺证据——测试按纪律不得调用生产侧 i_，不应
 * 制造永远无法合规的缺口（从公开入口覆盖核对触发）。
 * 输入：入口只导出 i_helper，无覆盖文件。
 * 预期：恰好 0 条诊断。
 * 单号：REQ-20261222-001
 */
test('i_ 成员无覆盖不报', function testInternalMemberWithoutCoverNotReported() {
  // 输入：只导出 i_helper 的入口，export 分区没有任何覆盖文件
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export function i_helper() {\n  return 2;\n}\n',
  });
  try {
    // 预期 1：i_ 成员不产生缺证据诊断
    assert.deepEqual(f_lint(dir), [], 'i_ 成员不应要求测试证据');
  } finally { fs.t_unmock(); }
});

/**
 * 场景：t_ 测试专用成员缺实际调用证据时照报——t_ 理应有用例实际用到（从公开入口覆盖核对
 * 触发）。
 * 输入：入口只导出 t_mock，无覆盖文件。
 * 预期：恰好 1 条 missingExportsMethod 且点名 t_mock。
 * 单号：REQ-20261222-001
 */
test('t_ 成员缺证据照报', function testTestOnlyMemberStillRequiresEvidence() {
  // 输入：只导出 t_mock 的入口，无覆盖文件
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export function t_mock() {\n  return 3;\n}\n',
  });
  try {
    const messages = f_lint(dir);
    // 预期 1：t_mock 缺证据照报
    assert.equal(messages.length, 1, '应恰好报告 t_mock 一条缺失');
    assert.equal(messages[0].messageId, 'missingExportsMethod', 'messageId 应为 missingExportsMethod');
    assert.match(messages[0].message, /'t_mock'/, '报告应指出 t_mock');
  } finally { fs.t_unmock(); }
});

/**
 * 场景：f_ 文件私有成员被导出时不由本规则报告——越级导出归 no-wrong-access-level 等规则
 * 处理，本规则不重复报告（从公开入口覆盖核对触发）。
 * 输入：入口只导出 f_build，无覆盖文件。
 * 预期：恰好 0 条本规则诊断。
 * 单号：REQ-20261222-001
 */
test('f_ 导出成员不在本规则范围', function testFilePrivateExportOutOfScope() {
  // 输入：只导出 f_build 的入口，无覆盖文件
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export function f_build() {\n  return 4;\n}\n',
  });
  try {
    // 预期 1：f_ 导出成员不产生本规则诊断
    assert.deepEqual(f_lint(dir), [], 'f_ 导出成员不应由 no-missing-exports-tests 报告');
  } finally { fs.t_unmock(); }
});

/**
 * 场景：默认导出对象字面量的成员与具名导出同口径——i_ 成员不报、t_ 缺证据照报、已覆盖的
 * 无前缀成员放行（从公开入口覆盖核对触发）。
 * 输入：默认导出对象含 known（有覆盖）、i_helper（无覆盖）、t_reset（无覆盖），覆盖文件只调用 known。
 * 预期：恰好 1 条 missingExportsMethod 且点名 t_reset。
 * 单号：REQ-20261222-001
 */
test('默认导出对象成员同口径', function testDefaultObjectMembersSameRule() {
  // 输入：默认导出对象三级成员并存 + 只覆盖 known 的约定命名用例
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export default {\n  known() {\n    return 1;\n  },\n  i_helper() {\n    return 2;\n  },\n  t_reset() {\n    return 3;\n  },\n};\n',
    'scripts/tests/export/entry-core.test.mjs': "import { test } from 'node:test';\nimport entry from '../../../lib/entry.mjs';\n\ntest('known 被调用', function testCallsKnown() {\n  entry.known();\n});\n",
  });
  try {
    const messages = f_lint(dir);
    // 预期 1：只报 t_reset 一条缺失
    assert.equal(messages.length, 1, '应恰好报告 t_reset 一条缺失');
    assert.equal(messages[0].messageId, 'missingExportsMethod', 'messageId 应为 missingExportsMethod');
    assert.match(messages[0].message, /'t_reset'/, '报告应指出 t_reset');
    // 预期 2：i_ 与已覆盖成员不出现在报告中
    assert.doesNotMatch(messages[0].message, /i_helper|known/, 'i_ 与已覆盖成员不应出现在报告中');
  } finally { fs.t_unmock(); }
});
