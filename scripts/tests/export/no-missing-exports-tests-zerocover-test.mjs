// no-missing-exports-tests 规则回归用例：入口没有合规覆盖文件（export 分区只有旧命名 -tests.
// 文件，错名不计入覆盖）且入口默认导出对象含访问器（get）时，零覆盖分支的 covered 对象缺
// readNames，规则曾抛 TypeError（Cannot read properties of undefined (reading 'has')）导致整仓
// lint 以退出码 2 崩溃（BUG-20261222-001，引入来源 REQ-20261222-002）。
// 夹具全部落入 lite-fs 内存卷，经真实 Linter.verify 执行，每例独立路径并复位。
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

/**
 * 场景：入口零合规覆盖（export 分区只有旧命名 -tests. 文件）且入口默认导出对象含访问器（get）
 * 与方法——规则正常完成不抛 TypeError，命名诊断与缺证据诊断照常报出（BUG-20261222-001 回归）。
 * 输入：清单 exports 声明一个入口（./lib/entry.mjs），其默认导出对象含 get pid 访问器与 create
 * 方法；export 分区只放一个旧命名文件 entry-core-tests.mjs（内容实际调用了 create 并读取 pid，
 * 但错名不计入覆盖）。
 * 预期：无 fatal 消息（不抛 TypeError）；旧命名文件照报 exportsTestNaming；可调用成员 create 与
 * 只读成员 pid 各照报一条 missingExportsMethod。
 * 单号：BUG-20261222-001
 */
test('invalid：入口零合规覆盖且含访问器不崩溃照报', function testZeroCoverEntryWithAccessorReportsWithoutCrash() {
  const dir = i_createFixture({
    'package.json': f_manifest({ '.': './lib/entry.mjs' }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export default {\n  get pid() {\n    return 1;\n  },\n  create() {\n    return 2;\n  },\n};\n',
    'scripts/tests/export/entry-core-tests.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport entry from '../../../lib/entry.mjs';\n\ntest('调用 create 并读取 pid', function testCallsCreateAndReadsPid() {\n  entry.create();\n  assert.equal(entry.pid, 1, 'pid 应为 1');\n});\n",
  });
  try {
    // 输入：入口零合规覆盖（仅旧命名文件）+ 默认导出对象含访问器 get pid 与方法 create
    const messages = f_lint(dir);

    // 预期 1：规则正常完成，无 fatal 消息（修复前：Cannot read properties of undefined (reading 'has')）
    assert.ok(messages.every((message) => !message.fatal), '零覆盖分支不应抛 TypeError 崩溃');

    // 预期 2：旧命名文件照报 exportsTestNaming（错名不计入覆盖）
    assert.ok(messages.some((message) => message.messageId === 'exportsTestNaming'
      && message.message.includes('scripts/tests/export/entry-core-tests.mjs')), '旧命名文件应照报命名诊断');

    // 预期 3：可调用成员 create 与只读成员 pid 各照报一条缺证据诊断
    const missing = messages.filter((message) => message.messageId === 'missingExportsMethod');
    assert.equal(missing.length, 2, 'create 与 pid 应各报一条缺证据诊断');
    assert.ok(missing.some((message) => message.message.includes("'create'")), '缺证据诊断应指出 create');
    assert.ok(missing.some((message) => message.message.includes("'pid'")), '缺证据诊断应指出访问器 pid');
  } finally { fs.t_unmock(); }
});
