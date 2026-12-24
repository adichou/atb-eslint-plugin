// no-missing-config-tests 技能目录（skillsDir）用例（BUG-20261224-001 定名，BUG-20261224-002
// 同步命名翻转）：启用 skillsDir 后按技能目录名前缀命名的点分守护测试（skills/atb-req/SKILL.md
// → config/atb-req-skill.test.mjs，后缀段可省）计为该技能的守护候选；统一命名翻转后分区命名
// 校验只判旧连字符形态（-test.、-tests.），点分文件（含未启用 skillsDir 时的技能名前缀文件）
// 一律放行；技能条目保持 guard:false 语义——不强制每个技能都有守护测试。工厂接线与缺省参数
// 形态见 config-hooks.test.mjs 与 config-core.test.mjs 的同名场景。夹具全部落入 lite-fs 内存卷，
// 经真实 Linter.verify 执行，每例独立项目路径并在 finally 复位内存卷；守护证据分析不执行受检
// 配置或测试代码。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'litenvi-node/lite-fs.mjs';
import path from 'node:path';
import { Linter } from 'eslint';
import missingConfigTests from 'atb-eslint-plugin/rules/no-missing-config-tests.mjs';
import { i_createFixture } from '../lint-fixture.mjs';

// 驱动真实 ESLint：受检目标是根配置 eslint.config.mjs（内容任意，规则不解析其内容）。
async function f_lint(dir, options = {}) {
 const linter = new Linter({ cwd: dir });
 const config = [{
  files: ['**/*.mjs'],
  languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  plugins: { atb: { rules: { 'no-missing-config-tests': missingConfigTests } } },
  rules: { 'atb/no-missing-config-tests': ['error', options] },
 }];
 const messages = linter.verify('export default [];\n', config, { filename: path.resolve(dir, 'eslint.config.mjs') });
 return messages;
}

const f_MANIFEST = JSON.stringify({ name: 'fixture', type: 'module' });
// 守护测试样本：清单全证据（URL 真实读取 + name/exports 断言）、根配置全证据（import 说明符
// 读取 + plugins 字段断言）、技能守护样本（读取 SKILL.md 原文并断言，形态与 README 约定一致）、
// 错名占位（命名校验按文件名判定，内容形态不影响诊断）。
const f_PKG_GUARD = "import assert from 'node:assert/strict';\nimport fs from 'node:fs';\nconst m = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));\nassert.equal(m.name, 'fixture');\nassert.ok(Object.hasOwn(m.exports, 'x'));\n";
const f_LINT_GUARD = "import assert from 'node:assert/strict';\nimport cfg from '../../../eslint.config.mjs';\nassert.ok(cfg.plugins !== undefined, 'plugins 在位');\n";
const f_SKILL_GUARD = "import assert from 'node:assert/strict';\nimport fs from 'node:fs';\nconst skill = fs.readFileSync(new URL('../../../skills/atb-req/SKILL.md', import.meta.url), 'utf8');\nassert.match(skill, /code-ref-js/);\n";
const f_PLACEHOLDER = "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\ntest('占位', function testPlaceholderMention() {\n  assert.ok(true, '错名文件内容不参与命名校验');\n});\n";

// 私有：双配置守护齐备 + 两个技能（atb-req / atb-dev）与按技能目录名命名的点分守护文件的公共夹具。
function f_skillsFixture() {
 return i_createFixture({
  'package.json': f_MANIFEST,
  'eslint.config.mjs': 'export default [];\n',
  'skills/atb-req/SKILL.md': '# 需求技能\n用 code-ref-js 登记用例。\n',
  'skills/atb-dev/SKILL.md': '# 开发技能\n',
  'scripts/tests/config/package-fields.test.mjs': f_PKG_GUARD,
  'scripts/tests/config/eslint.config-rules.test.mjs': f_LINT_GUARD,
  'scripts/tests/config/atb-req-skill.test.mjs': f_SKILL_GUARD,
  'scripts/tests/config/atb-dev-skill.test.mjs': f_SKILL_GUARD,
 });
}

/**
 * 场景：启用 skillsDir 后，config 分区内按技能目录名前缀命名的点分守护测试（atb-req-skill.test.mjs、
 * atb-dev-skill.test.mjs，后缀段可省）计为该技能的守护候选，不判错名（真实入口：规则在包根
 * eslint.config.mjs 的 Program 回调）。输入：双配置守护齐备 + 两个技能及其守护文件的内存夹具，
 * 规则选项 { skillsDir: 'skills' }。预期：零诊断——技能守护文件不计错名，其余命名校验与守护
 * 要求不受影响。
 * 单号：BUG-20261224-001
 */
test('valid：启用 skillsDir 后技能守护文件不再判错名', async function test_valid_启用_skillsDir_后技能守护文件不再判错名() {
 const dir = f_skillsFixture();
 try {
  // 输入：规则选项启用技能目录 skills，守护测试按技能目录名命名
  let failure = null, messages = [];
  try {
   messages = await f_lint(dir, { skillsDir: 'skills' });
  } catch (error) {
   failure = error;
  }
  // 预期 1：skillsDir 入参被规则接受，不发生选项或装配错误
  assert.equal(failure, null, `启用 skillsDir 不应被选项校验或装配拒绝：${failure && failure.message}`);
  // 预期 2：技能目录名计入守护锚定，整体零诊断
  assert.deepEqual(messages, [], '按技能目录名命名的守护文件不应判错名，守护齐备时应零诊断');
 } finally { fs.t_unmock(); }
});

/**
 * 场景：技能条目保持不强制守护的语义——启用 skillsDir 后没有任何技能守护文件，也不为技能报
 * 缺守护（真实入口：规则在包根 eslint.config.mjs 的 Program 回调）。输入：双配置守护齐备 +
 * 两个技能目录但无技能守护文件的内存夹具，规则选项 { skillsDir: 'skills' }。预期：零诊断——
 * 包清单与根配置的守护要求照常满足，技能条目不新增守护要求。
 * 单号：BUG-20261224-001
 */
test('valid：技能条目不强制守护测试', async function test_valid_技能条目不强制守护测试() {
 const dir = i_createFixture({
  'package.json': f_MANIFEST,
  'eslint.config.mjs': 'export default [];\n',
  'skills/atb-req/SKILL.md': '# 需求技能\n',
  'skills/atb-dev/SKILL.md': '# 开发技能\n',
  'scripts/tests/config/package-fields.test.mjs': f_PKG_GUARD,
  'scripts/tests/config/eslint.config-rules.test.mjs': f_LINT_GUARD,
 });
 try {
  // 输入：启用 skillsDir 但 config 分区没有任何技能守护文件
  let failure = null, messages = [];
  try {
   messages = await f_lint(dir, { skillsDir: 'skills' });
  } catch (error) {
   failure = error;
  }
  // 预期 1：skillsDir 入参被规则接受，不发生选项或装配错误
  assert.equal(failure, null, `启用 skillsDir 不应被选项校验或装配拒绝：${failure && failure.message}`);
  // 预期 2：技能不强制守护，双配置守护齐备时零诊断
  assert.deepEqual(messages, [], '无技能守护文件不应报缺守护（不强制每个技能都有守护测试）');
 } finally { fs.t_unmock(); }
});

/**
 * 场景：旧连字符形态的技能名守护文件判错名（护栏用例，BUG-20261224-002 起命名校验只判旧形态：
 * atb-req-skill-test.mjs、atb-dev-skill-test.mjs 属 -test. 旧连字符形态，无论是否启用 skillsDir
 * 都不再是守护候选并逐个判错名）。输入：双配置点分守护齐备 + 两个旧形态技能名守护文件的内存
 * 夹具，不传 skillsDir 选项。预期：恰好两条 configTestNaming 诊断且指向两个旧形态文件的仓库
 * 相对路径，双配置不报缺守护。
 * 单号：BUG-20261224-001
 */
test('invalid：未启用 skillsDir 时技能守护文件仍判错名', async function test_invalid_未启用_skillsDir_时技能守护文件仍判错名() {
 const dir = i_createFixture({
  'package.json': f_MANIFEST,
  'eslint.config.mjs': 'export default [];\n',
  'skills/atb-req/SKILL.md': '# 需求技能\n用 code-ref-js 登记用例。\n',
  'skills/atb-dev/SKILL.md': '# 开发技能\n',
  'scripts/tests/config/package-fields.test.mjs': f_PKG_GUARD,
  'scripts/tests/config/eslint.config-rules.test.mjs': f_LINT_GUARD,
  'scripts/tests/config/atb-req-skill-test.mjs': f_SKILL_GUARD,
  'scripts/tests/config/atb-dev-skill-test.mjs': f_SKILL_GUARD,
 });
 try {
  // 输入：不传 skillsDir，技能目录不在守护锚定范围；技能守护文件为旧连字符形态
  const messages = await f_lint(dir);
  // 预期 1：旧连字符形态逐文件报告错名
  assert.equal(messages.length, 2, '两个旧形态技能名守护文件应各一条错名诊断');
  assert.ok(messages.every((message) => message.messageId === 'configTestNaming'), '诊断应为命名错误');
  assert.ok(messages.some((message) => message.message.includes('scripts/tests/config/atb-req-skill-test.mjs')), '诊断应含 atb-req 守护文件相对路径');
  assert.ok(messages.some((message) => message.message.includes('scripts/tests/config/atb-dev-skill-test.mjs')), '诊断应含 atb-dev 守护文件相对路径');
  // 预期 2：双配置点分守护齐备，不报缺守护
  assert.ok(!messages.some((message) => message.messageId === 'missingConfigTestFile'), '双配置守护齐备，不应报缺守护');
 } finally { fs.t_unmock(); }
});

/**
 * 场景：启用 skillsDir 不放宽旧形态命名校验——旧连字符形态（-test.）的测试文件仍判错名
 * （护栏用例，BUG-20261224-002 起判定依据是旧连字符形态本身，与未知前缀无关；点分形态含未知
 * 前缀文件一律放行）。输入：技能放行用例的夹具另加一个旧形态占位文件，规则选项
 * { skillsDir: 'skills' }。预期：恰好一条 configTestNaming 诊断且只指向旧形态文件，技能点分
 * 守护文件不计错名。
 * 单号：BUG-20261224-001
 */
test('invalid：启用 skillsDir 后未知前缀仍判错名', async function test_invalid_启用_skillsDir_后未知前缀仍判错名() {
 const dir = i_createFixture({
  'package.json': f_MANIFEST,
  'eslint.config.mjs': 'export default [];\n',
  'skills/atb-req/SKILL.md': '# 需求技能\n',
  'scripts/tests/config/package-fields.test.mjs': f_PKG_GUARD,
  'scripts/tests/config/eslint.config-rules.test.mjs': f_LINT_GUARD,
  'scripts/tests/config/atb-req-skill.test.mjs': f_SKILL_GUARD,
  'scripts/tests/config/unknown-config-guard-test.mjs': f_PLACEHOLDER,
 });
 try {
  // 输入：启用 skillsDir，另有一个旧连字符形态的测试文件
  const messages = await f_lint(dir, { skillsDir: 'skills' });
  // 预期 1：旧连字符形态仍报告，技能点分守护文件放行
  assert.equal(messages.length, 1, '应恰好一条错名诊断');
  assert.equal(messages[0].messageId, 'configTestNaming', '诊断应为命名错误');
  assert.ok(messages[0].message.includes('scripts/tests/config/unknown-config-guard-test.mjs'), '诊断应指向旧形态文件的相对路径');
 } finally { fs.t_unmock(); }
});

/**
 * 场景：skillsDir 为绝对路径等非法值时按家族 fail-loud 口径抛错（护栏用例，复用配置登记的
 * 既有校验，与 hooksDir 同口径）。输入：双配置守护齐备的夹具，规则选项 { skillsDir: '/absolute/skills' }。
 * 预期：lint 以「技能目录」校验错误拒绝，不静默忽略非法值。
 * 单号：BUG-20261224-001
 */
test('invalid：非法 skillsDir 抛错', async function test_invalid_非法_skillsDir_抛错() {
 const dir = f_skillsFixture();
 try {
  // 输入：skillsDir 为绝对路径
  // 预期 1：绝对路径技能目录抛校验错误
  await assert.rejects(
   () => f_lint(dir, { skillsDir: '/absolute/skills' }),
   /技能目录/,
   '绝对路径 skillsDir 应抛错',
  );
 } finally { fs.t_unmock(); }
});

