// no-blacklist-module-imports 的 litenvi 测试文件例外用例（REQ-20261222-001 定名，BUG-20261224-002
// 同步命名翻转）：export 分区的原生模块豁免按「文件角色 + 命名约定」识别——lite-os 覆盖测试按
// 统一命名（以 .test.(ext) 结尾、后缀段可省，前缀 lite-os）授予 node:os；原生对照经
// i_isNativeReferenceGuardName 授予既有五模块集合（新形态 native-reference[-<后缀>].test.<ext>
// 与过渡期旧形态 native-reference-<后缀>-test.<ext> / native-reference.test.mjs 并放），不再写死
// 唯一文件名；旧连字符形态（-test.、-tests.）不构成统一命名、不获角色豁免；生产文件的精确路径
// 豁免与包身份校验保持不变。夹具全部落入 lite-fs 内存卷，经真实 Linter.verify 执行，每例独立
// 路径并在 finally 复位；样例源码不执行。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { Linter } from 'eslint';
import plugin from 'atb-eslint-plugin';
import { i_createFixture } from '../lint-fixture.mjs';

// 私有：litenvi 测试文件例外用例的统一入口——夹具落内存卷，identity 为 'litenvi' 时生成内置包
// 清单（包身份校验三要素），否则生成普通项目清单；真实 Linter 按单一规则检查夹具源码。
function f_moduleMessages(code, { filename = 'scripts/main.mjs', identity = 'litenvi' } = {}) {
  const root = i_createFixture({
    'package.json': JSON.stringify(identity === 'litenvi'
      ? { name: 'litenvi-node', type: 'module', exports: { './lite-*.mjs': './scripts/lite-*.mjs' } }
      : { name: 'fixture' }),
  });
  try {
    const config = [{ files: ['**/*.mjs'], plugins: { atb: plugin }, rules: { 'atb/no-blacklist-module-imports': 'error' } }];
    return new Linter({ cwd: root }).verify(code, config, { filename: path.join(root, filename) });
  } finally { fs.t_unmock(); }
}

/**
 * 场景：litenvi 包 export 分区按统一命名（前缀 lite-os + 非空后缀）的覆盖测试可直接加载 node:os，
 * 豁免不再依赖写死的文件名（从 no-blacklist-module-imports 规则的模块加载检查触发）。
 * 输入：litenvi 身份夹具的 scripts/tests/export/lite-os-core.test.mjs 静态导入 node:os。
 * 预期：恰好 0 条诊断——前缀等于入口名 lite-os 的覆盖测试按「文件角色 + 命名约定」获得 node:os 豁免。
 * 单号：REQ-20261222-001
 */
test('新命名 lite-os 覆盖测试可加载 node:os', function testLiteOsCoverTestLoadsOsByRole() {
  // 输入：litenvi 夹具的 export 分区文件 lite-os-core.test.mjs 导入 node:os
  const actual = f_moduleMessages("import os from 'node:os';", { filename: 'scripts/tests/export/lite-os-core.test.mjs' });
  // 预期 1：角色豁免生效，不报 deniedModule
  assert.deepEqual(actual.map(item => item.messageId), [], 'lite-os 前缀的统一命名覆盖测试应按角色获得 node:os 豁免');
});

/**
 * 场景：同一 lite-os 前缀改任意非空后缀仍按角色豁免，识别锚在前缀而非完整文件名（从模块加载
 * 检查触发）。
 * 输入：litenvi 身份夹具的 scripts/tests/export/lite-os-other.test.mjs 静态导入 node:os。
 * 预期：恰好 0 条诊断——后缀不参与豁免判定，改后缀不失效。
 * 单号：REQ-20261222-001
 */
test('lite-os 前缀改后缀仍豁免', function testLiteOsPrefixAnySuffixAllowed() {
  // 输入：改后缀后的 lite-os-other.test.mjs 导入 node:os
  const actual = f_moduleMessages("import os from 'node:os';", { filename: 'scripts/tests/export/lite-os-other.test.mjs' });
  // 预期 1：改后缀不失去豁免
  assert.deepEqual(actual.map(item => item.messageId), [], 'lite-os 前缀改后缀后应仍获得 node:os 豁免');
});

/**
 * 场景：export 分区内前缀不是 lite-os 的覆盖测试照报，角色豁免不按目录扩大（从模块加载检查
 * 触发）。
 * 输入：litenvi 身份夹具的 scripts/tests/export/other-core-test.mjs 静态导入 node:os。
 * 预期：恰好 1 条 deniedModule——前缀不等于任何登记角色时无豁免。
 * 单号：REQ-20261222-001
 */
test('非 lite-os 前缀的 export 测试照报', function testNonLiteOsPrefixStillReported() {
  // 输入：非角色前缀的 other-core-test.mjs 导入 node:os
  const actual = f_moduleMessages("import os from 'node:os';", { filename: 'scripts/tests/export/other-core-test.mjs' });
  // 预期 1：无角色即无豁免
  assert.deepEqual(actual.map(item => item.messageId), ['deniedModule'], '非 lite-os 前缀的覆盖测试加载 node:os 应报告');
});

/**
 * 场景：lite-os 前缀只授予 node:os，不连带扩大到其他原生模块（从模块加载检查触发）。
 * 输入：litenvi 身份夹具的 scripts/tests/export/lite-os-core.test.mjs 静态导入 node:fs。
 * 预期：恰好 1 条 deniedModule——角色条目按登记的模块集合精确授权。
 * 单号：REQ-20261222-001
 */
test('lite-os 覆盖测试不获得 os 之外的模块', function testLiteOsRoleDoesNotWidenModules() {
  // 输入：lite-os 角色文件导入 node:fs
  const actual = f_moduleMessages("import fs from 'node:fs';", { filename: 'scripts/tests/export/lite-os-core.test.mjs' });
  // 预期 1：node:fs 不在 lite-os 角色的授权集合内
  assert.deepEqual(actual.map(item => item.messageId), ['deniedModule'], 'lite-os 角色不得扩大到 node:fs');
});

/**
 * 场景：原生对照角色（前缀 native-reference）的统一命名覆盖测试获得既有五模块集合
 * node:child_process / node:fs / node:http / node:net / node:os（从模块加载检查触发）。
 * 输入：litenvi 身份夹具的 scripts/tests/export/native-reference-core.test.mjs 逐一静态导入五个模块。
 * 预期：5 例均恰好 0 条诊断——集合与原精确路径登记完全一致。
 * 单号：REQ-20261222-001
 */
test('原生对照前缀覆盖测试获得既有模块集合', function testNativeReferenceRoleKeepsModuleSet() {
  // 输入：统一命名的 native-reference 覆盖测试逐一导入五个原生模块
  const modules = ['node:child_process', 'node:fs', 'node:http', 'node:net', 'node:os'];
  for (const specifier of modules) {
    const actual = f_moduleMessages(`import '${specifier}';`, { filename: 'scripts/tests/export/native-reference-core.test.mjs' });
    // 预期 1：五模块逐一保留豁免
    assert.deepEqual(actual.map(item => item.messageId), [], `native-reference 前缀的覆盖测试应保留 ${specifier} 豁免`);
  }
});

/**
 * 场景：原生对照旧守护名（native-reference.test.mjs，入口纪律规则现有测试文件身份）在改名前
 * 保持授权，识别不再依赖它是表里唯一写法（从模块加载检查触发）。
 * 输入：litenvi 身份夹具的 scripts/tests/export/native-reference.test.mjs 静态导入 node:child_process。
 * 预期：恰好 0 条诊断——旧形态与统一命名并行识别。
 * 单号：REQ-20261222-001
 */
test('原生对照旧守护名保持授权', function testNativeReferenceLegacyNameStillAllowed() {
  // 输入：旧守护名 native-reference.test.mjs 导入 node:child_process
  const actual = f_moduleMessages("import cp from 'node:child_process';", { filename: 'scripts/tests/export/native-reference.test.mjs' });
  // 预期 1：旧对照文件在改名前不失去授权
  assert.deepEqual(actual.map(item => item.messageId), [], '旧守护名的原生对照文件应保持既有授权');
});

/**
 * 场景：旧连字符命名的 lite-os 文件（-test. 形态）不构成统一命名的覆盖测试，不获角色豁免
 *（BUG-20261224-002 命名翻转后统一命名以 .test.(ext) 结尾，点分 lite-os.test.mjs 即新统一命名
 * 已获豁免；本护栏改由旧连字符形态承担，从模块加载检查触发）。
 * 输入：litenvi 身份夹具的 scripts/tests/export/lite-os-core-test.mjs 静态导入 node:os。
 * 预期：恰好 1 条 deniedModule——lite-os 角色只认统一命名，旧连字符形态不豁免。
 * 单号：REQ-20261222-001
 */
test('旧点分命名的 lite-os 文件不再豁免', function testLegacyDotNameLosesExemption() {
  // 输入：旧连字符命名的 lite-os-core-test.mjs 导入 node:os
  const actual = f_moduleMessages("import os from 'node:os';", { filename: 'scripts/tests/export/lite-os-core-test.mjs' });
  // 预期 1：lite-os 的旧连字符形态不获得豁免
  assert.deepEqual(actual.map(item => item.messageId), ['deniedModule'], '旧连字符命名的 lite-os 文件不应获得豁免');
});

/**
 * 场景：旧连字符形态（lite-os-test.mjs，REQ-20261214-003 旧约定的空后缀段形态）不构成统一命名
 * 的覆盖测试，同样不豁免（BUG-20261224-002 起判定依据是旧连字符形态本身，从模块加载检查触发）。
 * 输入：litenvi 身份夹具的 scripts/tests/export/lite-os-test.mjs 静态导入 node:os。
 * 预期：恰好 1 条 deniedModule——旧连字符形态不是覆盖测试，无角色豁免。
 * 单号：REQ-20261222-001
 */
test('空后缀段的 lite-os 文件不豁免', function testEmptySuffixNotExempted() {
  // 输入：旧连字符形态的 lite-os-test.mjs 导入 node:os
  const actual = f_moduleMessages("import os from 'node:os';", { filename: 'scripts/tests/export/lite-os-test.mjs' });
  // 预期 1：旧连字符形态不构成覆盖测试，不豁免
  assert.deepEqual(actual.map(item => item.messageId), ['deniedModule'], '旧连字符形态的 lite-os 文件不应获得豁免');
});

/**
 * 场景：普通项目同名同前缀的覆盖测试不放行，包身份校验对角色条目同样生效（从模块加载检查
 * 触发）。
 * 输入：普通项目夹具（包名 fixture）的 scripts/tests/export/lite-os-core.test.mjs 静态导入 node:os。
 * 预期：恰好 1 条 deniedModule——角色豁免只在真实 litenvi-node 包内生效，同名文件不能借用。
 * 单号：REQ-20261222-001
 */
test('普通项目同名 lite-os 覆盖测试不放行', function testOrdinaryProjectSamePrefixNotExempted() {
  // 输入：普通项目的同名前缀文件导入 node:os
  const actual = f_moduleMessages("import os from 'node:os';", { filename: 'scripts/tests/export/lite-os-core.test.mjs', identity: 'ordinary' });
  // 预期 1：包身份校验拦截借用
  assert.deepEqual(actual.map(item => item.messageId), ['deniedModule'], '普通项目同名前缀文件不能借用 litenvi 角色豁免');
});

/**
 * 场景：生产文件的精确路径豁免保持不变，不随测试文件的角色化一并改动（从模块加载检查触发）。
 * 输入：litenvi 身份夹具的 scripts/lite-os.mjs 静态导入 node:os。
 * 预期：恰好 0 条诊断——生产文件仍按精确路径授权。
 * 单号：REQ-20261222-001
 */
test('生产文件精确路径豁免保持不变', function testProductionExactPathUnchanged() {
  // 输入：生产门面文件 scripts/lite-os.mjs 导入 node:os
  const actual = f_moduleMessages("import os from 'node:os';", { filename: 'scripts/lite-os.mjs' });
  // 预期 1：精确路径豁免不受本单改动影响
  assert.deepEqual(actual.map(item => item.messageId), [], '生产文件的精确路径豁免应保持不变');
});
