// createConfig 配置工厂用例：结构断言与真实 ESLint 行为验证双口径。
// 用例标题以 valid（期望放行 / 形态正确）/ invalid（期望抛错 / 命中报告）区分两类用例，
// valid 组声明在前先执行，invalid 组在后。工厂为纯函数（无 fs / 无命令面），结构面直接
// 断言规则接线、作用范围与选项契约，不固定配置块数量；行为面经真实 ESLint 类（lintText + overrideConfig）
// 执行，保留 ESLint 对忽略文件与文件角色的处理；项目清单与源文件在 lite-fs 内存卷装配。
// 每例独立项目并复位，验证通配符导入禁令、finally 安全与内置忽略层生效。
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'litenvi-node/lite-fs.mjs';
import path from 'node:path';
import { ESLint, Linter } from 'eslint';
import createConfigDefault, { createConfig } from 'atb-eslint-plugin/config.mjs';
import atbRules from 'atb-eslint-plugin/plugin.mjs';
import { i_createFixture } from '../lint-fixture.mjs';
import { i_QUALITY_RULES, i_BOUNDARY_RULES } from '../rule-groups.mjs';

// REQ-20261215-005 SPEC-03/04：三条质量规则（注释四要素、断言检查、固定睡眠）的报错文案自带
// 参考文档出处，工厂按缺省目录为其接线 referencesDir；断言形态随该契约更新。
const f_DEFAULT_REFERENCES_DIR = 'agent-team-board/runtime/skills/references';
const f_CITED_QUALITY_RULES = ['no-missing-test-comment', 'no-invalid-test-assertions', 'no-fixed-sleep-in-test'];
const f_qualitySetting = name => f_CITED_QUALITY_RULES.includes(name)
  ? ['error', { referencesDir: f_DEFAULT_REFERENCES_DIR }]
  : 'error';

let repoRoot;

// 工厂与 ESLint 保持真实实现；清单、依赖消费证据和配置守护证据由内存项目提供。
beforeEach(() => {
  repoRoot = i_createFixture({
    'package.json': JSON.stringify({
      name: 'atb-eslint-plugin',
      type: 'module',
      exports: { '.': './scripts/plugin.mjs' },
      dependencies: { 'litenvi-node': '1.0.0' },
      devDependencies: { eslint: '9.39.4' },
    }),
    'scripts/atb.mjs': 'export const thing = 1;',
    'scripts/plugin.mjs': "import fs from 'litenvi-node/lite-fs.mjs';\nexport default { rules: {} };\n",
    'scripts/lib/attributions.mjs': 'export function i_minimatch() {}\n',
    'eslint.config.mjs': 'export default [];\n',
    'scripts/tests/export/plugin-core.test.mjs': "const f_configs = ['package.json', 'eslint.config.mjs'];\n",
    // 配置守护规则的证据面：假仓库作为「最佳模板仓库」自带两个守护测试（真实读取 + 字段断言），
    // 依赖链用例不被配置守护块干扰。
    'scripts/tests/config/package-fields.test.mjs': "import assert from 'node:assert/strict';\nimport fs from 'node:fs';\nconst m = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));\nassert.equal(m.name, 'atb-eslint-plugin');\nassert.ok(Object.hasOwn(m.exports, '.'));\n",
    'scripts/tests/config/eslint.config-rules.test.mjs': "import assert from 'node:assert/strict';\nimport cfg from '../../../eslint.config.mjs';\nassert.ok(cfg.plugins !== undefined, 'plugins 在位');\n",
  });
});

afterEach(() => { fs.t_unmock(); });
// 内置忽略层的完整模式清单（八层语义展开为 10 条 glob）。
const BUILTIN_IGNORES = [
  'node_modules/**', '**/.*', '**/.*/**', '**/temp/**', '**/tmp/**',
  '**/coverage/**', '**/output/**', '**/*.min.js', 'image/**', 'agent-team-board/**',
];
// 真实 ESLint 实例装配：overrideConfig 注入工厂产出（overrides 覆盖布局选项），忽略豁免由 ESLint 文件面判定。
const f_eslint = (overrides = {}, extraConfig = []) => new ESLint({
  overrideConfigFile: true,
  overrideConfig: [...createConfig(overrides), ...extraConfig],
  cwd: repoRoot,
});

const LIB_BOUNDARY = [{
  files: ['scripts/lib/**/*.{js,mjs,cjs}'],
  rules: { 'atb/no-business-imports-in-lib': ['error', { libDir: 'scripts/lib' }] },
}];

// 配置分组可调整顺序，按规则身份定位待验证的作用范围与选项。
const f_ruleBlock = (config, id) => config.find(block => Object.hasOwn(block.rules || {}, id));
// JS 受管块定位：受管面扩大后（REQ-20261215-003 SPEC-01）ts/tsx 由独立解析面的规则块覆盖，
// js/mjs/cjs 块保持三扩展名与既有解析面不变（SPEC-06）；带 files 范围断言的查找按 JS 扩展名
// 锚定到 JS 块，消除 TS 块插入位置对 first-match 的影响，断言强度不变。
const f_jsRuleBlock = (config, id, probe = '**/*.js') => config.find(block => Object.hasOwn(block.rules || {}, id) && (block.files || []).includes(probe));

// ---------- valid：期望放行 / 形态正确 ----------

/** 场景：无需传入根目录，无参数与空对象使用相同默认配置。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：无参数与空对象生成相同配置', function test_valid_无参数与空对象生成相同配置() {
  assert.deepEqual(createConfig(), createConfig({}), '默认配置不应依赖多余的根目录参数');
});

/** 场景：默认配置和可选规则块中的所有诊断均为 error。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：配置工厂声明的所有规则均为 error', function test_valid_配置工厂声明的所有规则均为_error() {
  const variants = [
    {},
    { browserDir: 'scripts/web', uiTest: { startup: 'node scripts/atb.mjs serve' }, requireItemNumberInTest: true },
  ];
  for (const options of variants) {
    const config = createConfig(options);
    const rules = config.flatMap(block => Object.entries(block.rules ?? {}));
    assert.ok(rules.length > 0, '配置工厂应至少声明一条规则');
    for (const [id, setting] of rules) {
      const severity = Array.isArray(setting) ? setting[0] : setting;
      assert.ok(severity === 'error' || severity === 2, `${id} 的严重级别应为 error，实际为 ${severity}`);
    }
  }
});

/** 场景：最佳模板形态无需参数，默认包含 JSON 清单检查及原有 JS 规则。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：最佳模板默认包含清单检查', function test_valid_最佳模板默认包含清单检查() {
  const config = createConfig();
  assert.ok(Array.isArray(config), '产出应为 flat config 数组');
  const ruleIds = config.flatMap(block => Object.keys(block.rules || {}));
  // 规则 ID 无覆盖语义（REQ-20261215-003 SPEC-01 修订）：JS 与 TS 两个文件家族以独立解析面块
  // 覆盖同一批规则，同名块按家族分列——同名块的 files 无交集即天然隔离；有交集时（基线与
  // 浏览器目录覆盖块）交集必须被其中一块的 ignores 全量豁免，保证任何文件上同名规则只生效一次。
  const blocksById = new Map();
  for (const block of config) {
    for (const id of Object.keys(block.rules || {})) {
      blocksById.set(id, [...(blocksById.get(id) || []), block]);
    }
  }
  assert.ok(ruleIds.length > 0, '配置工厂应声明规则');
  for (const [id, blocks] of blocksById) {
    for (let i = 0; i < blocks.length; i += 1) {
      for (let j = i + 1; j < blocks.length; j += 1) {
        const shared = (blocks[i].files || []).filter(file => (blocks[j].files || []).includes(file));
        const exempted = shared.every(file => (blocks[i].ignores || []).includes(file) || (blocks[j].ignores || []).includes(file));
        assert.ok(shared.length === 0 || exempted, `${id} 的同名规则块对同一文件不得产生覆盖语义（块 ${i} 与块 ${j} files 交集未被 ignores 隔离）`);
      }
    }
  }
  for (const name of [...i_QUALITY_RULES, ...i_BOUNDARY_RULES, 'no-unmocked-litenvi-in-test']) {
    const id = `atb/${name}`, block = f_jsRuleBlock(config, id, 'scripts/tests/**/*.js');
    assert.ok(block, `${id}应在默认配置中启用`);
    assert.deepEqual(block.files, ['scripts/tests/**/*.js', 'scripts/tests/**/*.mjs', 'scripts/tests/**/*.cjs'], `${id}应仅检查测试目录的三种 JS 扩展名`);
    assert.deepEqual(block.languageOptions, { ecmaVersion: 'latest' }, `${id}应保持统一解析配置`);
    assert.deepEqual(block.rules[id], i_BOUNDARY_RULES.includes(name) ? ['error', { testDir: 'scripts/tests' }] : f_qualitySetting(name), `${id}应保持原有级别和参数`);
  }
  assert.deepEqual(Object.keys(config[0]), ['ignores'], '首块应为纯忽略层');
  assert.deepEqual(Object.keys(config[1]), ['plugins'], '次块应为插件注册');
  assert.deepEqual(config[1].plugins, { atb: atbRules }, '缺省仅注册 atb 规则集');
  assert.deepEqual(f_jsRuleBlock(config, 'no-restricted-syntax').files, ['**/*.js', '**/*.mjs', '**/*.cjs'], 'JS 规则块应统一覆盖三扩展名');
  assert.deepEqual(f_jsRuleBlock(config, 'no-restricted-syntax').languageOptions, { ecmaVersion: 'latest' }, '解析面不锁 sourceType');
  assert.deepEqual(f_jsRuleBlock(config, 'no-restricted-syntax').rules['no-restricted-syntax'], ['error', {
    selector: 'ImportNamespaceSpecifier',
    message: "禁止 'import * as' 通配符导入：按实际使用的公共导出写具名导入",
  }], '通配符导入禁令块形态精确');
  assert.deepEqual(f_jsRuleBlock(config, 'no-unsafe-finally').files, ['**/*.js', '**/*.mjs', '**/*.cjs'], 'finally 安全块统一覆盖 JS 三扩展名');
  assert.deepEqual(f_jsRuleBlock(config, 'no-unsafe-finally').languageOptions, { ecmaVersion: 'latest' }, '解析面不锁 sourceType');
  assert.equal(f_jsRuleBlock(config, 'no-unsafe-finally').rules['no-unsafe-finally'], 'error', 'finally 安全规则为内置基线');
  assert.deepEqual(f_jsRuleBlock(config, 'atb/no-silent-catch').files, ['**/*.js', '**/*.mjs', '**/*.cjs'], '吞错检查块统一覆盖 JS 三扩展名');
  assert.deepEqual(f_jsRuleBlock(config, 'atb/no-silent-catch').languageOptions, { ecmaVersion: 'latest' }, '解析面不锁 sourceType');
  assert.equal(f_jsRuleBlock(config, 'atb/no-silent-catch').rules['atb/no-silent-catch'], 'error', '吞错检查应作为内置基线启用');
  assert.deepEqual(f_jsRuleBlock(config, 'atb/no-undeclared-dependencies-imports').files, ['**/*.js', '**/*.mjs', '**/*.cjs'], '依赖三级链块统一覆盖 JS 三扩展名');
  assert.deepEqual(f_jsRuleBlock(config, 'atb/no-undeclared-dependencies-imports').languageOptions, { ecmaVersion: 'latest' }, '解析面不锁 sourceType');
  assert.deepEqual(f_jsRuleBlock(config, 'atb/no-undeclared-dependencies-imports').rules['atb/no-undeclared-dependencies-imports'], ['error', { testDir: 'scripts/tests', buildToolDir: '' }],
    '依赖三级链：testDir 同名桥接（根配置 eslint.config.mjs 由规则内置识别，不经参数）');
  assert.deepEqual(f_ruleBlock(config, 'atb/no-unused-exports').rules['atb/no-unused-exports'], ['error', { testDir: 'scripts/tests' }], '死导出检查应保持测试目录参数');
  assert.equal(f_ruleBlock(config, 'atb/no-unused-file-private-codes').rules['atb/no-unused-file-private-codes'], 'error', '文件私有死代码检查应启用');
  assert.equal(f_ruleBlock(config, 'atb/no-unused-imports').rules['atb/no-unused-imports'], 'error', '死导入检查应启用');
  assert.deepEqual(f_jsRuleBlock(config, 'atb/no-wrong-access-level').files, ['**/*.js', '**/*.mjs', '**/*.cjs'], '访问级别分级块统一覆盖 JS 三扩展名');
  assert.deepEqual(f_jsRuleBlock(config, 'atb/no-wrong-access-level').languageOptions, { ecmaVersion: 'latest' }, '解析面不锁 sourceType');
  assert.deepEqual(f_jsRuleBlock(config, 'atb/no-wrong-access-level').rules['atb/no-wrong-access-level'], ['error', { testDir: 'scripts/tests', referencesDir: f_DEFAULT_REFERENCES_DIR }], '访问级别分级规则应原样透传 testDir 并带出处目录缺省接线');
  assert.deepEqual(f_jsRuleBlock(config, 'atb/no-out-of-level-access').files, ['**/*.js', '**/*.mjs', '**/*.cjs'], '越级访问块统一覆盖 JS 三扩展名');
  assert.deepEqual(f_jsRuleBlock(config, 'atb/no-out-of-level-access').languageOptions, { ecmaVersion: 'latest' }, '解析面不锁 sourceType');
  assert.deepEqual(f_jsRuleBlock(config, 'atb/no-out-of-level-access').rules['atb/no-out-of-level-access'], ['error', { testDir: 'scripts/tests', referencesDir: f_DEFAULT_REFERENCES_DIR }], '越级访问规则应原样透传 testDir 并带出处目录缺省接线');
  assert.equal(f_ruleBlock(config, 'atb/no-business-imports-in-lib'), undefined, '公共配置应由项目自行启用内部库边界');
  assert.deepEqual(f_jsRuleBlock(config, 'atb/no-import-cycles').files, ['**/*.js', '**/*.mjs', '**/*.cjs'], '循环导入块统一覆盖 JS 三扩展名');
  assert.equal(f_ruleBlock(config, 'atb/no-import-cycles').rules['atb/no-import-cycles'], 'error', '循环导入规则应默认启用');
  assert.deepEqual(f_jsRuleBlock(config, 'atb/no-blacklist-module-imports').files, ['**/*.js', '**/*.mjs', '**/*.cjs'], '原生环境模块约束覆盖全部 JS 代码');
  assert.deepEqual(f_jsRuleBlock(config, 'atb/no-blacklist-module-imports').rules['atb/no-blacklist-module-imports'], ['error', {
    deniedModules: ['node:fs', 'node:http', 'node:https', 'node:child_process', 'node:process'],
  }], '环境模块黑名单应保持缺省环境组（playwright 由规则固定组承担，不再进工厂缺省值）');
  assert.deepEqual(f_ruleBlock(config, 'atb/no-missing-config-tests').files, ['eslint.config.mjs', 'eslint.config.ts'], '配置测试守护块锚定根配置文件双形态');
  assert.deepEqual(f_ruleBlock(config, 'atb/no-missing-config-tests').rules['atb/no-missing-config-tests'], ['error', { testDir: 'scripts/tests', packageJsonPath: 'package.json', hooksDir: '', skillsDir: '' }], '配置测试守护应保持目录、清单、hook 与技能目录参数');
});

/** 场景：八层内置忽略逐层在位且精确，缺省无调用方追加。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：内置忽略层精确形态', function test_valid_内置忽略层精确形态() {
  const config = createConfig();
  assert.deepEqual(config[0].ignores, BUILTIN_IGNORES, '缺省忽略层应为完整内置清单');
  for (const name of i_QUALITY_RULES) assert.deepEqual(config.find(block => block.rules?.[`atb/${name}`]).rules[`atb/${name}`], f_qualitySetting(name), `${name}必须默认启用（出处规则带 referencesDir 缺省接线），且不提供文件例外`);
});

/** 场景：工厂不再接受自由追加忽略范围，旧入参必须明确拒绝。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：拒绝已删除的 ignores 入参', function test_invalid_拒绝已删除的_ignores_入参() {
  assert.throws(() => createConfig({ ignores: ['vendor/**'] }), /不支持.*ignores/, '旧 ignores 入参不能静默生效或被忽略');
});

/** 场景：清单面三件默认接线，真实 ESLint 不需要调用方提供 parser。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：清单面默认使用内置 parser', async function test_valid_清单面默认使用内置_parser() {
  const withParser = createConfig();
  assert.deepEqual(f_ruleBlock(withParser, 'atb/no-wrong-exports-in-package').files, ['package.json'], 'packageJson 面以清单文件为目标');
  for (const id of ['atb/no-unused-runtime-dependencies-in-package', 'atb/no-wrong-exports-in-package', 'atb/no-loose-dependency-specs']) {
    assert.deepEqual(f_ruleBlock(withParser, id).files, ['package.json'], `${id}应检查清单文件`);
  }
  assert.equal(f_ruleBlock(withParser, 'atb/no-unused-runtime-dependencies-in-package').rules['atb/no-unused-runtime-dependencies-in-package'], 'error', '清单无用依赖检查应启用');
  assert.deepEqual(f_ruleBlock(withParser, 'atb/no-wrong-exports-in-package').rules['atb/no-wrong-exports-in-package'], ['error', { testDir: 'scripts/tests', buildToolDir: '' }], '清单入口检查应保持目录参数');
  assert.equal(f_ruleBlock(withParser, 'atb/no-loose-dependency-specs').rules['atb/no-loose-dependency-specs'], 'error', '清单版本约束应启用');
  // 行为：真实 ESLint 执行——内存项目的运行时依赖被源文件导入，清单放行。
  const eslint = new ESLint({ overrideConfigFile: true, cwd: repoRoot, overrideConfig: withParser });
  const [result] = await eslint.lintText(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'), { filePath: 'package.json' });
  assert.deepEqual(result.messages, [], '被导入的运行时依赖应放行');
});

/**
 * 场景：清单本地 file: 来源维持放行——版本范围政策接线不得误伤开发分支联调形态。
 * 输入：内存项目清单，devDependencies 的 eslint 写成 file:../eslint，其余依赖保持精确版本。
 * 预期：清单面零诊断——atb 浮动标签规则与接线的范围政策规则均不报告本地来源。
 * 单号：REQ-20261215-001 SPEC-01。
 */
test('valid：清单本地来源范围政策放行', async function test_valid_清单本地来源范围政策放行() {
  const baseline = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
  const manifest = { ...baseline, devDependencies: { ...baseline.devDependencies, eslint: 'file:../eslint' } };
  const [result] = await f_eslint().lintText(JSON.stringify(manifest, null, 2), { filePath: 'package.json' });
  assert.deepEqual(result.messages, [], '本地 file: 来源不应产生任何清单诊断');
});

/** 场景：无参工厂的三条清单规则实际报告违规，不因遗漏 parser 静默关闭。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：默认清单检查真实生效', async function test_invalid_默认清单检查真实生效() {
  const baseline = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
  const cases = [
    { name: '无用运行依赖', value: { ...baseline, dependencies: { ...baseline.dependencies, unused: '1.0.0' } }, rule: 'atb/no-unused-runtime-dependencies-in-package' },
    { name: '测试文件作为 bin', value: { ...baseline, bin: { fixture: './scripts/tests/export/package.test.mjs' } }, rule: 'atb/no-wrong-exports-in-package' },
    { name: '浮动版本标签', value: { ...baseline, dependencies: { ...baseline.dependencies, 'litenvi-node': 'latest' } }, rule: 'atb/no-loose-dependency-specs' },
  ];
  for (const scenario of cases) {
    const [result] = await f_eslint().lintText(JSON.stringify(scenario.value), { filePath: 'package.json' });
    assert.ok(result.messages.some(message => message.ruleId === scenario.rule), `${scenario.name}必须由默认清单规则报告`);
  }
});

/**
 * 场景：默认工厂检查清单时，dependencies 的 caret 范围必须由范围政策规则报告——^1.1.0 不再静默通过。
 * 输入：内存项目清单，把被源码导入的 litenvi-node 版本写成 ^1.1.0，其余依赖保持精确版本。
 * 预期：恰好一条诊断且 ruleId 为 package-json/restrict-dependency-ranges，文案指明只接受 pin；
 *       atb/no-loose-dependency-specs 不重复报告（caret 不属于 dist-tag，总诊断数锁定为 1）。
 * 单号：REQ-20261215-001 SPEC-01 / SPEC-02。
 */
test('invalid：清单 caret 范围命中范围政策', async function test_invalid_清单_caret_范围命中范围政策() {
  const baseline = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
  const manifest = { ...baseline, dependencies: { ...baseline.dependencies, 'litenvi-node': '^1.1.0' } };
  const [result] = await f_eslint().lintText(JSON.stringify(manifest, null, 2), { filePath: 'package.json' });
  assert.equal(result.messages.length, 1, 'caret 范围应恰好报告一条，范围政策未接线（或空选项静默）时为零条');
  assert.equal(result.messages[0].ruleId, 'package-json/restrict-dependency-ranges', '命中规则应为接线的范围政策规则');
  assert.match(result.messages[0].message, /pin/, '诊断应指明只接受精确版本（pin）');
});

/**
 * 场景：默认工厂检查清单时，devDependencies 的 tilde 范围必须由范围政策规则报告——~1.1.0 不再静默通过。
 * 输入：内存项目清单，devDependencies 的 eslint 写成 ~1.1.0，其余依赖保持精确版本（dev 组不检使用，无其他噪声）。
 * 预期：恰好一条诊断且 ruleId 为 package-json/restrict-dependency-ranges，文案指明只接受 pin，dev 组同受管辖。
 * 单号：REQ-20261215-001 SPEC-01 / SPEC-02。
 */
test('invalid：清单 tilde 范围命中范围政策', async function test_invalid_清单_tilde_范围命中范围政策() {
  const baseline = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
  const manifest = { ...baseline, devDependencies: { ...baseline.devDependencies, eslint: '~1.1.0' } };
  const [result] = await f_eslint().lintText(JSON.stringify(manifest, null, 2), { filePath: 'package.json' });
  assert.equal(result.messages.length, 1, 'tilde 范围应恰好报告一条，devDependencies 同受范围政策管辖');
  assert.equal(result.messages[0].ruleId, 'package-json/restrict-dependency-ranges', '命中规则应为接线的范围政策规则');
  assert.match(result.messages[0].message, /pin/, '诊断应指明只接受精确版本（pin）');
});

/**
 * 场景：范围政策在工厂产出的接线形态——第三方 restrict-dependency-ranges 规则须在清单块以 error 级别在位。
 * 输入：无参 createConfig() 的产出配置数组。
 * 预期：规则 ID package-json/restrict-dependency-ranges 存在于工厂产出，files 恰为清单目标 package.json，
 *       严重级别为 error；选项载荷（rangeType: pin）由 SC-01/SC-02 行为断言锁定，此处不重复钉死。
 * 单号：REQ-20261215-001 SPEC-03。
 */
test('invalid：清单范围政策接线形态', function test_invalid_清单范围政策接线形态() {
  const id = 'package-json/restrict-dependency-ranges';
  const block = f_ruleBlock(createConfig(), id);
  assert.ok(block, '范围政策规则应在工厂产出的清单块接线（当前未接线）');
  assert.deepEqual(block.files, ['package.json'], '范围政策应锚定清单目标 packageJsonPath');
  const setting = block.rules[id];
  assert.equal(Array.isArray(setting) ? setting[0] : setting, 'error', '范围政策应为 error 级别');
});

/** 场景：清单目标可定制，已删除的 parser 接线参数不能覆盖内置策略。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：拒绝旧 packageJson 参数并保留目标配置', function test_invalid_拒绝旧_packageJson_参数并保留目标配置() {
  assert.throws(() => createConfig({ packageJson: {} }), /不支持.*packageJson/, '旧 parser 配置参数应明确拒绝');
  const config = createConfig({ packageJsonPath: 'manifest.json' });
  assert.deepEqual(f_ruleBlock(config, 'atb/no-wrong-exports-in-package').files, ['manifest.json'], '清单文件名仍应可配置');
});

/** 场景：depsDir 覆盖第一层依赖忽略，缺省为 node_modules。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：depsDir 覆盖依赖忽略层', function test_valid_depsDir_覆盖依赖忽略层() {
  const custom = createConfig({ depsDir: 'vendor' });
  assert.ok(custom[0].ignores.includes('vendor/**'), '自定义依赖目录应进入忽略层');
  assert.ok(!custom[0].ignores.includes('node_modules/**'), '缺省依赖目录不应残留');
  assert.ok(createConfig()[0].ignores.includes('node_modules/**'), '缺省依赖目录为 node_modules');
});

/** 场景：工厂固定注册自身规则，不接受额外插件入参。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：拒绝已删除的 plugins 入参', function test_invalid_拒绝已删除的_plugins_入参() {
  assert.throws(() => createConfig({ plugins: { custom: { rules: {} } } }), /不支持.*plugins/, '旧 plugins 入参应明确拒绝');
  assert.deepEqual(createConfig()[1].plugins, { atb: atbRules }, '内置 atb 插件注册必须保留');
});

/** 场景：原生对照只从模块例外登记授权，不再接受独立入参。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：拒绝已删除的 nativeProcessTests 入参', function test_invalid_拒绝已删除的_nativeProcessTests_入参() {
  assert.throws(() => createConfig({ nativeProcessTests: [] }), /不支持.*nativeProcessTests/, '旧原生对照入参应明确拒绝');
});

/** 场景：默认导出与具名导出为同一工厂。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：默认导出同一性', function test_valid_默认导出同一性() {
  assert.equal(createConfigDefault, createConfig, 'default 导出应与具名导出同一');
});

/** 场景：布局选项按块启用状态回归——testDir 经启用的分级块与依赖三级链块联动，libDir/buildToolDir 缺省不扰产出。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：布局选项按块启用状态回归', function test_valid_布局选项按块启用状态回归() {
  const withTestDir = createConfig({ testDir: 'tests' });
  assert.deepEqual(f_ruleBlock(withTestDir, 'atb/no-wrong-access-level').rules['atb/no-wrong-access-level'][1].testDir, 'tests',
    'testDir 覆盖应经启用的访问级别分级块原样透传');
  assert.deepEqual(f_ruleBlock(withTestDir, 'atb/no-undeclared-dependencies-imports').rules['atb/no-undeclared-dependencies-imports'][1].testDir, 'tests',
    'testDir 同名桥接进依赖三级链块');
  assert.deepEqual(f_ruleBlock(withTestDir, 'atb/no-unused-exports').rules['atb/no-unused-exports'][1].testDir, 'tests',
    'testDir 同名桥接进死导出块');
  const withBuildTool = createConfig({ buildToolDir: 'tools' });
  assert.deepEqual(f_ruleBlock(withBuildTool, 'atb/no-undeclared-dependencies-imports').rules['atb/no-undeclared-dependencies-imports'][1],
    { testDir: 'scripts/tests', buildToolDir: 'tools' }, 'buildToolDir 同名桥接进依赖三级链块');
  assert.deepEqual(createConfig({ libDir: 'src/lib' }), createConfig(), '旧 libDir 参数兼容保留，规则范围由项目配置');
  assert.deepEqual(f_ruleBlock(createConfig(), 'atb/no-undeclared-dependencies-imports').rules['atb/no-undeclared-dependencies-imports'][1],
    { testDir: 'scripts/tests', buildToolDir: '' }, 'buildToolDir 缺省为空（不启用）');
});

/** 场景：公共工厂拒绝项目例外，同名原生对照文件不会得到 litenvi 身份。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：项目不能配置原生模块例外或冒用对照文件名', async function test_valid_项目不能配置原生模块例外或冒用对照文件名() {
  assert.throws(() => createConfig({ exceptionFilesAllowModules: [] }), /不支持.*exceptionFilesAllowModules/, '工厂不再开放例外参数');
  const eslint = f_eslint();
  const code = "import plugin from 'atb-eslint-plugin'; import { spawn } from 'node:child_process'; console.log(plugin.rules); spawn(process.execPath, ['-e', '']);\n";
  const [result] = await eslint.lintText(code, { filePath: 'scripts/tests/export/native-reference.test.mjs' });
  assert.ok(result.messages.some(message => message.ruleId === 'atb/no-blacklist-module-imports' && message.messageId === 'deniedModule'), '普通包即使采用同名文件，也应报告原生模块导入');
  assert.ok(result.messages.some(message => message.messageId === 'spawnInExportPartition'), '普通包仍须遵守进程分区限制');
});

/** 场景：真实 ESLint 以产出配置执行——具名导入按禁令意图放行。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：真实 ESLint 具名导入放行', async function test_valid_真实_ESLint_具名导入放行() {
  const eslint = f_eslint();
  const results = await eslint.lintText("import { parse } from 'node:util';\nparse('x');\n", { filePath: 'src/app.mjs' });
  assert.deepEqual(results[0].messages, [], '具名导入应放行');
});

/** 场景：依赖三级链真实执行——根配置引用 devDependencies 放行（规则内置识别，非整文件豁免）。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：真实 ESLint 根配置 devDependencies 放行', async function test_valid_真实_ESLint_根配置_devDependencies_放行() {
  const eslint = f_eslint();
  const results = await eslint.lintText("import { RuleTester } from 'eslint';\nRuleTester;\n", { filePath: 'eslint.config.mjs' });
  assert.deepEqual(results[0].messages, [], '根配置引用 devDependencies 应经规则内置识别放行');
});

/** 场景：lib 单向分层真实执行——依赖包（清单声明）、node: 内建与 lib 内相对引用放行。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：真实 ESLint lib 引依赖包与内建放行', async function test_valid_真实_ESLint_lib_引依赖包与内建放行() {
  const eslint = f_eslint({}, LIB_BOUNDARY);
  const code = "import fs from 'litenvi-node/lite-fs.mjs';\nimport path from 'node:path';\nimport { i_minimatch } from './attributions.mjs';\nfunction f_probe() { return [fs, path, i_minimatch]; }\nf_probe();\n";
  const results = await eslint.lintText(code, { filePath: 'scripts/lib/probe.mjs' });
  assert.deepEqual(results[0].messages, [], '依赖包子路径 / node: 内建 / lib 内相对引用应放行');
});

/** 场景：lib 单向分层真实执行——静态上溯业务代码命中内部库边界。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：真实 ESLint lib 静态上溯命中', async function test_invalid_真实_ESLint_lib_静态上溯命中() {
  const eslint = f_eslint({}, LIB_BOUNDARY);
  const [result] = await eslint.lintText("import { thing } from '../atb.mjs';\nfunction f_x() { return thing; }\nf_x();\n", { filePath: 'scripts/lib/probe.mjs' });
  assert.equal(result.messages.length, 1, '静态上溯应命中一条');
  assert.equal(result.messages[0].ruleId, 'atb/no-business-imports-in-lib', '静态上溯应由内部库边界规则报告');
  assert.equal(result.messages[0].messageId, 'outsideLib', '实际目标位于内部库外应报告越界');
});

/** 场景：lib 单向分层真实执行——动态 import 上溯仍按实际目标报告越界。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：真实 ESLint lib 动态上溯命中', async function test_invalid_真实_ESLint_lib_动态上溯命中() {
  const eslint = f_eslint({}, LIB_BOUNDARY);
  const [result] = await eslint.lintText("const m = await import('../atb.mjs');\nfunction f_x() { return m; }\nf_x();\n", { filePath: 'scripts/lib/probe.mjs' });
  assert.equal(result.messages.length, 1, '动态上溯应命中一条');
  assert.equal(result.messages[0].ruleId, 'atb/no-business-imports-in-lib', '动态上溯与静态上溯使用同一规则');
  assert.equal(result.messages[0].messageId, 'outsideLib', '应禁止库外目标，而非全面禁止动态导入');
});

/** 场景：内部库边界独立后，内部库仍继承全局通配符禁令。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：真实 ESLint lib 通配符导入禁令不失守', async function test_invalid_真实_ESLint_lib_通配符导入禁令不失守() {
  const eslint = f_eslint();
  const [result] = await eslint.lintText("import * as util from 'node:util';\nfunction f_x() { return util.format('x'); }\nf_x();\n", { filePath: 'scripts/lib/probe.mjs' });
  assert.equal(result.messages.length, 1, 'lib 文件通配符导入应命中一条');
  assert.equal(result.messages[0].ruleId, 'no-restricted-syntax', '命中规则应为 no-restricted-syntax');
  assert.match(result.messages[0].message, /通配符导入/, '内部库应继承全局通配符禁令');
});


/** 场景：内部库内的固定动态加载与声明依赖允许，未知目标仍明确拒绝。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：真实 ESLint 内部库动态加载按目标判断', async function test_valid_真实_ESLint_内部库动态加载按目标判断() {
  const eslint = f_eslint({}, LIB_BOUNDARY);
  const code = "const modules = await Promise.all([import('./attributions.mjs'), import('node:path'), import('litenvi-node/lite-fs.mjs')]); console.log(modules);";
  const [allowed] = await eslint.lintText(code, { filePath: 'scripts/lib/probe.mjs' });
  assert.deepEqual(allowed.messages, [], '明确的库内模块、内置与已声明运行依赖应允许动态加载');
  const [unknown] = await eslint.lintText('function f_load(target) { return import(target); } f_load(process.argv[2]);', { filePath: 'scripts/lib/unknown.mjs' });
  assert.deepEqual(unknown.messages.map(message => message.messageId), ['unresolvedTarget'], '无法静态确定目标时必须报告');
  const [outside] = await eslint.lintText('function f_load(target) { return import(target); } f_load(process.argv[2]);', { filePath: 'src/unknown.mjs' });
  assert.deepEqual(outside.messages, [], '普通业务文件不应被扩大为禁止动态导入');
});

/** 场景：依赖三级链真实执行——生产目录引用 devDependencies 命中 devOnly。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：真实 ESLint 生产目录 devDependencies 命中', async function test_invalid_真实_ESLint_生产目录_devDependencies_命中() {
  const eslint = f_eslint();
  const [result] = await eslint.lintText("import { RuleTester } from 'eslint';\nRuleTester;\n", { filePath: 'src/app.js' });
  assert.equal(result.messages.length, 1, '生产目录引用 devDependencies 应命中一条');
  assert.equal(result.messages[0].ruleId, 'atb/no-undeclared-dependencies-imports', '命中规则应为依赖三级链');
  assert.match(result.messages[0].message, /仅开发依赖/, '应报 devOnly 而非未声明');
});

/** 场景：依赖三级链真实执行——根配置的未声明依赖照抓（内置识别不是豁免）。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：真实 ESLint 根配置未声明依赖命中', async function test_invalid_真实_ESLint_根配置未声明依赖命中() {
  const eslint = f_eslint();
  const [result] = await eslint.lintText("import { thing } from 'not-a-pkg';\nthing;\n", { filePath: 'eslint.config.mjs' });
  assert.equal(result.messages.length, 1, '根配置未声明依赖应命中一条');
  assert.match(result.messages[0].message, /未声明依赖/, '应报未声明而非 devOnly');
});

/** 场景：依赖三级链真实执行——buildToolDir 桥接后构建工具目录引用 devDependencies 放行，缺省时 devOnly。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：真实 ESLint buildToolDir devDependencies 放行', async function test_valid_真实_ESLint_buildToolDir_devDependencies_放行() {
  const bridged = f_eslint({ buildToolDir: 'tools' });
  const results = await bridged.lintText("import { RuleTester } from 'eslint';\nRuleTester;\n", { filePath: 'tools/build.js' });
  assert.deepEqual(results[0].messages, [], '构建工具目录引用 devDependencies 应经桥接放行');
  const [unbridged] = await f_eslint().lintText("import { RuleTester } from 'eslint';\nRuleTester;\n", { filePath: 'tools/build.js' });
  assert.equal(unbridged.messages.length, 1, '未声明 buildToolDir 时同文件应命中 devOnly');
});

/** 场景：内置忽略层在真实 ESLint 下真实豁免八类路径样本。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：真实 ESLint 忽略样本豁免', async function test_valid_真实_ESLint_忽略样本豁免() {
  const eslint = f_eslint();
  const offending = "import * as util from 'node:util';\nutil.format('x');\n";
  const ignoredSamples = [
    'node_modules/pkg/index.js', // 依赖目录
    '.hidden/secret.js', // 点号隐藏目录
    'dist/temp/cache.js', // temp 临时目录
    'build/tmp/scratch.js', // tmp 临时目录
    'reports/coverage/lcov.js', // coverage 产物目录
    'build/output/report.js', // output 产物目录
    'static/lib.bundle.min.js', // 压缩产物文件
    'image/preview.js', // 资产目录
    'agent-team-board/data/store.js', // 看板数据目录
  ];
  for (const filename of ignoredSamples) {
    const results = await eslint.lintText(offending, { filePath: filename, warnIgnored: false });
    assert.deepEqual(results, [], `${filename} 应被内置忽略层豁免`);
  }
});

/** 场景：内置忽略范围外的目录仍由真实 ESLint 检查。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：真实 ESLint 检查 playground 目录', async function test_valid_真实_ESLint_检查_playground_目录() {
  const eslint = f_eslint();
  const offending = "import * as util from 'node:util';\nutil.format('x');\n";
  for (const filePath of ['playground/demo.js', 'src/app.js']) {
    const [result] = await eslint.lintText(offending, { filePath });
    assert.ok(result.messages.some(message => message.ruleId === 'no-restricted-syntax'), `${filePath} 应保持在管辖范围内`);
  }
});

/** 场景：depsDir 覆盖在真实 ESLint 下真实豁免新依赖目录。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：真实 ESLint depsDir 覆盖豁免', async function test_valid_真实_ESLint_depsDir_覆盖豁免() {
  const eslint = f_eslint({ depsDir: 'vendor' });
  const offending = "import * as util from 'node:util';\nutil.format('x');\n";
  const results = await eslint.lintText(offending, { filePath: 'vendor/pkg/index.js', warnIgnored: false });
  assert.deepEqual(results, [], '覆盖后的依赖目录应被真实豁免');
  const [result] = await eslint.lintText(offending, { filePath: 'src/app.js' });
  assert.equal(result.messages.length, 1, '规则块仍正常管辖生产目录');
});

/** 场景：角色目录（testDir/libDir）不在内置忽略面，违规照常命中。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：真实 ESLint 角色目录受管', async function test_valid_真实_ESLint_角色目录受管() {
  const eslint = f_eslint();
  const offending = "import * as util from 'node:util';\nutil.format('x');\n";
  const [testResult] = await eslint.lintText(offending, { filePath: 'scripts/tests/a.js' });
  assert.equal(testResult.messages.length, 1, '测试目录应受管辖');
  const [libResult] = await eslint.lintText(offending, { filePath: 'scripts/lib/util.js' });
  assert.equal(libResult.messages.length, 1, '内部库目录应受管辖');
});

/** 场景：cjs 受三扩展名管辖且按 commonjs 推断可正常解析。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：真实 ESLint cjs 受管可解析', async function test_valid_真实_ESLint_cjs_受管可解析() {
  const eslint = f_eslint();
  const results = await eslint.lintText('const value = 1;\n', { filePath: 'src/plain.cjs' });
  assert.equal(results.length, 1, 'cjs 文件应受管辖（返回结果而非忽略）');
  assert.deepEqual(results[0].messages, [], 'cjs 普通代码应可解析无诊断');
});

/** 场景：规则块 files 范围外的扩展名不受管辖（连结果对象都不产）。
 * REQ-20261215-003 SPEC-01 修订：.ts/.tsx 纳入受管范围，非管辖样本收敛为文档与 JSON——
 * TS 受管行为由 config-typescript.test.mjs 的登记用例覆盖。
 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：真实 ESLint files 范围外不受管辖', async function test_valid_真实_ESLint_files_范围外不受管辖() {
  const eslint = f_eslint();
  const offending = "import * as util from 'node:util';\nutil.format('x');\n";
  for (const filename of ['docs/guide.md', 'src/data.json']) {
    const results = await eslint.lintText(offending, { filePath: filename, warnIgnored: false });
    assert.deepEqual(results, [], `${filename} 不在受管范围内，应不受管辖`);
  }
});

/** 场景：finally 安全块真实执行——仅清理语句的 finally 放行。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：真实 ESLint finally 清理放行', async function test_valid_真实_ESLint_finally_清理放行() {
  const eslint = f_eslint();
  const results = await eslint.lintText('function f_run() {}\nfunction f_handle(error) {}\nfunction f_cleanup() {}\ntry {\n  f_run();\n} catch (error) {\n  f_handle(error);\n} finally {\n  f_cleanup();\n}\n', { filePath: 'src/flow.js' });
  assert.deepEqual(results[0].messages, [], '仅清理语句的 finally 应放行');
});

/** 场景：finally 内函数作用域的 return 放行——声明函数与箭头函数两形态。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：真实 ESLint finally 内函数作用域 return 放行', async function test_valid_真实_ESLint_finally_内函数作用域_return_放行() {
  const eslint = f_eslint();
  const code = 'function f_run() {}\n' + 'function f_declared() {\n  try {\n    f_run();\n  } finally {\n    function inner() {\n      return 1;\n    }\n  }\n}\n\nconst f_arrow = () => {\n  try {\n    f_run();\n  } finally {\n    const g = () => {\n      return 2;\n    };\n  }\n};\nf_declared();\nf_arrow();\n';
  const results = await eslint.lintText(code, { filePath: 'src/flow.js' });
  assert.deepEqual(results[0].messages, [], '函数作用域内的 return 不覆盖外部控制流，应放行');
});

/** 场景：吞错检查真实执行——catch 内有恢复语句放行。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：真实 ESLint 处理型 catch 放行', async function test_valid_真实_ESLint_处理型_catch_放行() {
  const eslint = f_eslint();
  const code = 'function f_run() {}\nfunction f_handle(error) {}\n' + 'try {\n  f_run();\n} catch (error) {\n  f_handle(error);\n}\n';
  const results = await eslint.lintText(code, { filePath: 'src/flow.js' });
  assert.deepEqual(results[0].messages, [], '有错误处理的 catch 应放行');
});

/** 场景：取消看板规则选择后，缺省、历史关闭选择和损坏设置都不影响固定规则及真实诊断。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：测试规则不受看板 runtime 设置影响', async function test_valid_测试规则不受看板_runtime_设置影响() {
  const optionalRules = [
    'atb/no-undeclared-entry-in-test', 'atb/no-blacklist-module-imports',
    'atb/no-missing-config-tests', 'atb/no-unmocked-litenvi-in-test',
    ...[...i_BOUNDARY_RULES, ...i_QUALITY_RULES].map(name => `atb/${name}`),
  ];
  const file = path.join(repoRoot, 'agent-team-board/runtime/tasks/settings.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const legacy = JSON.stringify({ eslint: { testRules: Object.fromEntries(optionalRules.map(id => [id, false])) } });
  for (const content of [null, legacy, '{bad']) {
    if (content !== null) fs.writeFileSync(file, content);
    const config = createConfig();
    for (const id of optionalRules) {
      const value = config.find(block => Object.hasOwn(block.rules || {}, id)).rules[id];
      assert.equal(Array.isArray(value) ? value[0] : value, 'error', `${id}应始终启用，不读取看板选择`);
    }
    const [result] = await f_eslint().lintText("import { test } from 'node:test'; test('缺断言', function test_缺断言() {});", { filePath: 'scripts/tests/export/missing.test.mjs' });
    assert.ok(result.messages.some(message => message.ruleId === 'atb/no-invalid-test-assertions'), '历史选择或损坏 JSON 不能关闭真实测试质量诊断');
  }
});

/** 场景：规则选择入参已取消，旧调用不能静默改变检查级别。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：拒绝已删除的 testRules 入参', function test_invalid_拒绝已删除的_testRules_入参() {
  assert.throws(() => createConfig({ testRules: { 'atb/no-bad-patterns-in-test': false } }), /不支持.*testRules/, '旧规则选择入参必须明确拒绝');
});

// ---------- invalid：期望抛错 / 命中报告 ----------

/** 场景：root 已删除，旧绝对路径调用应明确拒绝。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：拒绝旧绝对 root 参数', function test_invalid_拒绝旧绝对_root_参数() {
  assert.throws(() => createConfig({ root: repoRoot }), /不支持.*root/, '旧 root 参数不能静默保留');
});

/** 场景：删除 root 后也不接受旧相对路径调用。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：拒绝旧相对 root 参数', function test_invalid_拒绝旧相对_root_参数() {
  assert.throws(() => createConfig({ root: 'lib/../' }), /不支持.*root/, '路径表达式也应按已删除参数拒绝');
  assert.throws(() => createConfig({ root: 'scripts/tests' }), /不支持.*root/, '相对路径也应按已删除参数拒绝');
});

/** 场景：通配符导入在真实 ESLint 下命中禁令，生产目录不受忽略层豁免。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：真实 ESLint 通配符导入命中', async function test_invalid_真实_ESLint_通配符导入命中() {
  const eslint = f_eslint();
  const [result] = await eslint.lintText("import * as util from 'node:util';\nutil.format('x');\n", { filePath: 'src/app.js' });
  assert.equal(result.messages.length, 1, '通配符导入应命中一条');
  assert.match(result.messages[0].message, /通配符导入/, '应使用工厂定义的禁令文案');
  assert.equal(result.messages[0].ruleId, 'no-restricted-syntax', '命中规则应为 no-restricted-syntax');
});

/** 场景：规则块 files 的 jsGlobs 三段 glob 对深层路径仍命中。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：真实 ESLint files 深层路径命中', async function test_invalid_真实_ESLint_files_深层路径命中() {
  const eslint = f_eslint();
  const [result] = await eslint.lintText("import * as util from 'node:util';\nutil.format('x');\n", { filePath: 'a/b/c.js' });
  assert.equal(result.messages.length, 1, '深层路径应被 glob 命中');
  assert.equal(result.messages[0].ruleId, 'no-restricted-syntax', '命中规则应为 no-restricted-syntax');
});

/** 场景：解析面不锁 sourceType 的推断后果——cjs 按 commonjs 解析，ESM 语法为致命解析错误。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：cjs 的 ESM 语法致命解析', async function test_invalid_cjs_的_ESM_语法致命解析() {
  const eslint = f_eslint();
  const [result] = await eslint.lintText("import * as util from 'node:util';\nutil.format('x');\n", { filePath: 'src/legacy.cjs' });
  assert.equal(result.messages.length, 1, '应报告一条致命解析错误');
  assert.equal(result.messages[0].fatal, true, '应为致命解析错误');
  assert.equal(result.messages[0].ruleId, null, '解析错误不归属规则');
});

/** 场景：finally 安全块真实执行——finally 内 return 覆盖 catch 语义命中。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：finally 内 return 命中', async function test_invalid_finally_内_return_命中() {
  const eslint = f_eslint();
  const code = 'function f_run() {}\nfunction f_handle(error) {}\n' + 'function f_flow() {\n  try {\n    f_run();\n  } catch (error) {\n    f_handle(error);\n  } finally {\n    return 1;\n  }\n}\nf_flow();\n';
  const [result] = await eslint.lintText(code, { filePath: 'src/flow.js' });
  assert.equal(result.messages.length, 1, 'finally 内 return 应命中一条');
  assert.equal(result.messages[0].ruleId, 'no-unsafe-finally', '命中规则应为 no-unsafe-finally');
});

/** 场景：finally 内 throw 覆盖 try/catch 抛出语义命中。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：finally 内 throw 命中', async function test_invalid_finally_内_throw_命中() {
  const eslint = f_eslint();
  const code = 'function f_run() {}\n' + 'function f_flow() {\n  try {\n    f_run();\n  } finally {\n    throw new Error("boom");\n  }\n}\nf_flow();\n';
  const [result] = await eslint.lintText(code, { filePath: 'src/flow.js' });
  assert.equal(result.messages.length, 1, 'finally 内 throw 应命中一条');
  assert.equal(result.messages[0].ruleId, 'no-unsafe-finally', '命中规则应为 no-unsafe-finally');
});

/** 场景：finally 内 break 覆盖迭代语义命中（break 须在循环内才合法）。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：finally 内 break 命中', async function test_invalid_finally_内_break_命中() {
  const eslint = f_eslint();
  const code = 'function f_run() {}\n' + 'for (;;) {\n  try {\n    f_run();\n  } finally {\n    break;\n  }\n}\n';
  const [result] = await eslint.lintText(code, { filePath: 'src/flow.js' });
  assert.equal(result.messages.length, 1, 'finally 内 break 应命中一条');
  assert.equal(result.messages[0].ruleId, 'no-unsafe-finally', '命中规则应为 no-unsafe-finally');
});

/** 场景：finally 内 continue 覆盖迭代语义命中（continue 须在循环内才合法）。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：finally 内 continue 命中', async function test_invalid_finally_内_continue_命中() {
  const eslint = f_eslint();
  const code = 'function f_run() {}\nfunction f_check() { return false; }\n' + 'while (f_check()) {\n  try {\n    f_run();\n  } finally {\n    continue;\n  }\n}\n';
  const [result] = await eslint.lintText(code, { filePath: 'src/flow.js' });
  assert.equal(result.messages.length, 1, 'finally 内 continue 应命中一条');
  assert.equal(result.messages[0].ruleId, 'no-unsafe-finally', '命中规则应为 no-unsafe-finally');
});

/** 场景：嵌套 try 的内层 finally return 命中（规则递归到嵌套 finalizer）。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：嵌套 finally 的内层 return 命中', async function test_invalid_嵌套_finally_的内层_return_命中() {
  const eslint = f_eslint();
  const code = 'function f_run() {}\nfunction f_step() {}\n' + 'function f_flow() {\n  try {\n    f_run();\n  } finally {\n    try {\n      f_step();\n    } finally {\n      return 1;\n    }\n  }\n}\nf_flow();\n';
  const [result] = await eslint.lintText(code, { filePath: 'src/flow.js' });
  assert.equal(result.messages.length, 1, '嵌套内层 finally 的 return 应命中一条');
  assert.equal(result.messages[0].ruleId, 'no-unsafe-finally', '命中规则应为 no-unsafe-finally');
});

/** 场景：块语句与 if 包裹的 return 命中（规则递归到嵌套语句，两形态各报一条）。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：finally 内嵌套包裹的 return 命中', async function test_invalid_finally_内嵌套包裹的_return_命中() {
  const eslint = f_eslint();
  const code = 'function f_run() {}\nconst flag = true;\n' + 'function f_block() {\n  try {\n    f_run();\n  } finally {\n    { return 1; }\n  }\n}\n\nfunction f_branch() {\n  try {\n    f_run();\n  } finally {\n    if (flag) {\n      return 2;\n    }\n  }\n}\nf_block();\nf_branch();\n';
  const [result] = await eslint.lintText(code, { filePath: 'src/flow.js' });
  assert.equal(result.messages.length, 2, '块包裹与 if 包裹应各命中一条');
  for (const message of result.messages) {
    assert.equal(message.ruleId, 'no-unsafe-finally', '命中规则应为 no-unsafe-finally');
  }
});

/** 场景：吞错检查真实执行——生产目录空 catch 命中。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：生产目录空 catch 命中', async function test_invalid_生产目录空_catch_命中() {
  const eslint = f_eslint();
  const [result] = await eslint.lintText('function f_run() {}\n' + 'try {\n  f_run();\n} catch (error) {\n}\n', { filePath: 'src/app.js' });
  assert.equal(result.messages.length, 1, '空 catch 应命中一条');
  assert.equal(result.messages[0].ruleId, 'atb/no-silent-catch', '命中规则应为 atb/no-silent-catch');
});

/** 场景：吞错检查为全域基线——测试目录的空 catch 同受管辖。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：测试目录空 catch 同受管辖', async function test_invalid_测试目录空_catch_同受管辖() {
  const eslint = f_eslint();
  const [result] = await eslint.lintText('function f_run() {}\n' + 'try {\n  f_run();\n} catch {}\n', { filePath: 'scripts/tests/a.mjs' });
  assert.deepEqual(result.messages.map(message => message.ruleId), ['atb/no-silent-catch'], '测试目录空 catch 应只由统一吞错规则报告一次');
});

/** 场景：生产和测试代码的空 Promise 拒绝回调由全域规则报告一次。 输入：用例内登记的夹具与给定输入。预期：按断言命中用例名所述的对应诊断。*/
test('invalid：Promise 吞错在生产与测试代码中统一检查', async function testPromiseCatchAcrossRoles() {
  for (const filePath of ['src/promise.mjs', 'scripts/tests/lib/promise.mjs']) {
    const [result] = await f_eslint().lintText('const value = 1;\nPromise.resolve(value).catch(() => {});', { filePath });
    assert.deepEqual(result.messages.map(message => [message.ruleId, message.messageId]), [['atb/no-silent-catch', 'swallowedPromiseError']], `${filePath}应只报告统一的 Promise 吞错诊断`);
  }
});

// ---------- REQ-20261208-006：固定睡眠收紧的文件豁免清单与页面时钟统一入口规则接线 ----------

/** 场景：fixedSleepAllowedFiles 缺省保持裸 error 形态；传清单时映射为规则选项，非字符串数组明确报错。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
test('fixedSleepAllowedFiles 按清单接线固定睡眠规则', function test_fixedSleepAllowedFiles_按清单接线固定睡眠规则() {
  const config = createConfig();
  assert.deepEqual(f_ruleBlock(config, 'atb/no-fixed-sleep-in-test').rules['atb/no-fixed-sleep-in-test'], ['error', { referencesDir: f_DEFAULT_REFERENCES_DIR }], '缺省清单应保持 referencesDir 缺省接线');
  const listed = createConfig({ fixedSleepAllowedFiles: ['scripts/tests/export/native-reference.test.mjs'] });
  assert.deepEqual(f_ruleBlock(listed, 'atb/no-fixed-sleep-in-test').rules['atb/no-fixed-sleep-in-test'],
    ['error', { fixedSleepAllowedFiles: ['scripts/tests/export/native-reference.test.mjs'], referencesDir: f_DEFAULT_REFERENCES_DIR }], '清单应原样映射为规则选项并保留出处目录接线');
  assert.equal(f_ruleBlock(listed, 'atb/no-direct-page-clock-in-test').rules['atb/no-direct-page-clock-in-test'], 'error', '页面时钟统一入口规则应默认以 error 接线');
  assert.throws(() => createConfig({ fixedSleepAllowedFiles: 'scripts/tests/x.test.mjs' }), /fixedSleepAllowedFiles/, '非数组取值应明确报错');
});

/** 场景：豁免清单内文件不检查真实定时器调用，清单外文件照报；helper 文件（无用例注册）不检查页面时钟直接安装。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
test('fixedSleepAllowedFiles 只豁免清单内文件', function test_fixedSleepAllowedFiles_只豁免清单内文件() {
  // 单规则检查：全量工厂配置会把 helper 夹具的其他规则（入口/无用导出等）一并报出，与本用例无关
  const f_messages = (code, overrides, filePath) => new Linter({ cwd: repoRoot }).verify(code,
    [{ plugins: { atb: atbRules }, rules: { 'atb/no-fixed-sleep-in-test': overrides.allowed
      ? ['error', { fixedSleepAllowedFiles: ['scripts/tests/lib/sample.mjs'] }] : 'error' } }], { filename: filePath })
    .map(message => [message.ruleId, message.messageId]);
  const fixture = 'globalThis.setTimeout(() => {}, 10);\n';
  const filePath = path.join(repoRoot, 'scripts/tests/lib/sample.mjs');
  assert.deepEqual(f_messages(fixture, { allowed: true }, filePath), [], '清单内文件不应报告真实定时器诊断');
  assert.deepEqual(f_messages(fixture, {}, filePath), [['atb/no-fixed-sleep-in-test', 'realTimer']], '清单外文件应报告真实定时器诊断');
  const clock = new Linter({ cwd: repoRoot }).verify("export async function i_pauseClock(t, page) {\n  await page.clock.install({});\n}\n",
    [{ plugins: { atb: atbRules }, rules: { 'atb/no-direct-page-clock-in-test': 'error' } }], { filename: filePath });
  assert.deepEqual(clock.map(message => [message.ruleId, message.messageId]), [], 'helper 文件（无用例注册）不检查页面时钟直接安装');
});

// ---------- REQ-20261216-001：bin 与 exports 覆盖检查统一接线 ----------
// exports 覆盖检查（atb/no-missing-exports-tests）接线是本单新行为：缺省接线（SPEC-01）、
// 入参透传（SPEC-02）、与既有 bin 接线共存（SPEC-03）。结构断言直接检查工厂产出数组；
// 行为断言对独立内存夹具项目的根配置文件跑真实 Linter.verify，按 ruleId 过滤诊断，
// 不受夹具缺配置守护测试等无关报告干扰。每例独立夹具路径并复位。

// 定位接线了指定规则的配置块（工厂产出中同一规则应只出现在一个块，避免覆盖语义）。
const f_wiredBlocks = (config, id) => config.filter(block => Object.hasOwn(block.rules || {}, id));
// 真实 ESLint 检查夹具根配置文件，只返回指定规则的诊断。
const f_lintRootConfig = (root, config, ruleId) => new Linter({ cwd: root }).verify('export default [];\n', config,
  { filename: path.join(root, 'eslint.config.mjs') }).filter(message => message.ruleId === ruleId);

/** 场景：createConfig 缺省产出接线 exports 覆盖检查，真实 ESLint 对无覆盖证据的公开方法按子路径与方法名报告（REQ-20261216-001 SPEC-01）。
 * 输入：内存夹具 package.json exports '.' → lib/entry.mjs 导出 create，项目内没有任何约定命名覆盖用例。
 * 预期：atb/no-missing-exports-tests 恰好一条 missingExportsMethod，指出入口 '.' 与方法 create。
 * 单号：REQ-20261216-001
 */
test('invalid：缺省接线真实报告无覆盖的公开方法', function testExportsWiringDefaultReportsUncoveredMethod() {
  const root = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', type: 'module', exports: { '.': './lib/entry.mjs' } }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export function create() {\n  return 1;\n}\n',
  });
  try {
    // 输入：无覆盖用例的夹具项目，用缺省工厂产出检查其根配置
    const messages = f_lintRootConfig(root, createConfig(), 'atb/no-missing-exports-tests');
    // 预期 1：恰好一条 exports 覆盖缺失诊断（实现前工厂不接线，诊断为空，用例红灯）
    assert.equal(messages.length, 1, '缺省工厂产出应报告公开方法缺少测试证据');
    // 预期 2：诊断指明入口子路径与方法名
    assert.equal(messages[0].messageId, 'missingExportsMethod', '诊断应为公开方法缺失');
    assert.ok(messages[0].message.includes("'create'"), '诊断应指出方法 create');
    assert.ok(messages[0].message.includes("入口 '.'"), '诊断应指出根入口');
  } finally { fs.t_unmock(); }
});

/** 场景：缺省接线结构形态——exports 规则恰好一处、锚定根配置双形态、error 且透传缺省目录与清单（REQ-20261216-001 SPEC-01）。
 * 输入：无参数调用 createConfig()。
 * 预期：恰有一个规则块含 atb/no-missing-exports-tests；块 files 为根配置双形态；规则值为 ['error', { testDir: 'scripts/tests', packageJsonPath: 'package.json' }]。
 * 单号：REQ-20261216-001
 */
test('invalid：缺省接线结构形态', function testExportsWiringDefaultStructuralForm() {
  // 输入：无参数工厂调用
  const blocks = f_wiredBlocks(createConfig(), 'atb/no-missing-exports-tests');
  // 预期 1：恰好一处接线（实现前无接线，块数为 0，用例红灯）
  assert.equal(blocks.length, 1, 'exports 覆盖检查应恰好接线一处，避免同名块覆盖语义');
  // 预期 2：锚定根配置文件双形态
  assert.deepEqual(blocks[0].files, ['eslint.config.mjs', 'eslint.config.ts'], '接线块应锚定根配置文件双形态');
  // 预期 3：error 级别并透传缺省目录与清单
  assert.deepEqual(blocks[0].rules['atb/no-missing-exports-tests'],
    ['error', { testDir: 'scripts/tests', packageJsonPath: 'package.json' }], '缺省应为 error 并透传 testDir 与 packageJsonPath 缺省值');
});

/** 场景：工厂入参透传结构形态——自定义 testDir 与 packageJsonPath 原样进入 exports 规则选项（REQ-20261216-001 SPEC-02）。
 * 输入：createConfig({ testDir: 'custom/tests', packageJsonPath: 'configs/manifest.json' })。
 * 预期：接线块内规则值为 ['error', { testDir: 'custom/tests', packageJsonPath: 'configs/manifest.json' }]。
 * 单号：REQ-20261216-001
 */
test('invalid：工厂入参透传结构形态', function testExportsWiringOptionsPassThroughStructural() {
  // 输入：自定义目录与清单路径的工厂调用
  const blocks = f_wiredBlocks(createConfig({ testDir: 'custom/tests', packageJsonPath: 'configs/manifest.json' }), 'atb/no-missing-exports-tests');
  // 预期 1：恰好一处接线
  assert.equal(blocks.length, 1, '自定义入参下 exports 覆盖检查仍应恰好接线一处');
  // 预期 2：入参原样透传（实现前无接线，用例红灯）
  assert.deepEqual(blocks[0].rules['atb/no-missing-exports-tests'],
    ['error', { testDir: 'custom/tests', packageJsonPath: 'configs/manifest.json' }], '自定义目录与清单应原样透传给规则选项');
});

/** 场景：工厂入参真实生效——清单与分区都用自定义路径，缺省分区里的合规覆盖用例不参与判定（REQ-20261216-001 SPEC-02）。
 * 输入：夹具根有锚定 package.json 与承载 exports 的 configs/manifest.json（'.' → src/main.mjs 导出 connect）；
 *       缺省分区 scripts/tests/export 放合规命名（main-core.test.mjs）且实际调用 connect 的用例。
 * 预期：atb/no-missing-exports-tests 恰好一条 missingExportsMethod 指出 connect——规则读自定义清单、
 *       只认自定义分区；实现若退回缺省清单或缺省分区，本用例会因误放行而失败。
 * 单号：REQ-20261216-001
 */
test('invalid：自定义清单与分区生效且缺省分区不算', function testExportsWiringHonorsCustomManifestAndTestDir() {
  const root = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', type: 'module' }),
    'configs/manifest.json': JSON.stringify({ name: 'fixture', type: 'module', exports: { '.': './src/main.mjs' } }),
    'eslint.config.mjs': 'export default [];\n',
    'src/main.mjs': 'export function connect() {\n  return 1;\n}\n',
    // 覆盖用例放在缺省分区：自定义 testDir 生效时它不参与判定
    'scripts/tests/export/main-core.test.mjs': "import { test } from 'node:test';\nimport { connect } from '../../../src/main.mjs';\n\ntest('connect 被调用', function testCallsConnect() {\n  connect();\n});\n",
  });
  try {
    // 输入：自定义清单与自定义分区布局的工厂调用
    const messages = f_lintRootConfig(root, createConfig({ testDir: 'custom/tests', packageJsonPath: 'configs/manifest.json' }), 'atb/no-missing-exports-tests');
    // 预期 1：自定义清单上的无覆盖方法照报（实现前不接线，诊断为空，用例红灯）
    assert.equal(messages.length, 1, '自定义清单与分区生效时缺省分区用例不参与判定，应报告缺失');
    // 预期 2：诊断指出自定义清单登记的方法
    assert.equal(messages[0].messageId, 'missingExportsMethod', '诊断应为公开方法缺失');
    assert.ok(messages[0].message.includes("'connect'"), '诊断应指出方法 connect');
  } finally { fs.t_unmock(); }
});

/** 场景：自定义分区提供合规覆盖后放行（护栏，不登记红灯）——证明透传的自定义分区被真实采纳（SPEC-02 放行半边）。
 * 输入：与上例同布局，覆盖用例改放 custom/tests/export（合规命名且实际调用 connect）。
 * 预期：atb/no-missing-exports-tests 无诊断。
 * 单号：REQ-20261216-001
 */
test('valid：自定义分区合规覆盖放行', function testExportsWiringCustomPartitionCoverSilences() {
  const root = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', type: 'module' }),
    'configs/manifest.json': JSON.stringify({ name: 'fixture', type: 'module', exports: { '.': './src/main.mjs' } }),
    'eslint.config.mjs': 'export default [];\n',
    'src/main.mjs': 'export function connect() {\n  return 1;\n}\n',
    'custom/tests/export/main-core.test.mjs': "import { test } from 'node:test';\nimport { connect } from '../../../src/main.mjs';\n\ntest('connect 被调用', function testCallsConnectFromCustomPartition() {\n  connect();\n});\n",
  });
  try {
    // 输入：覆盖用例位于自定义分区，实际调用 connect
    const messages = f_lintRootConfig(root, createConfig({ testDir: 'custom/tests', packageJsonPath: 'configs/manifest.json' }), 'atb/no-missing-exports-tests');
    // 预期 1：自定义分区证据被采纳，无诊断
    assert.deepEqual(messages, [], '自定义分区的合规覆盖应放行');
  } finally { fs.t_unmock(); }
});

/** 场景：一次 createConfig() 调用同时接线 bin 与 exports 覆盖检查并各自真实报告（REQ-20261216-001 SPEC-03）。
 * 输入：夹具 package.json 同时声明 exports（'.' → lib/entry.mjs 导出 create）与 bin（fixture-cli → bin/cli.mjs，入口文件存在），两者都无覆盖用例。
 * 预期：bin 接线形态保持 error 与 testDir 透传（护栏；合并 dev 后 bin 接线随已合入的报错文案出处
 *       接线带上 referencesDir 缺省值，断言随合并后现状核对）；exports 接线同为 error；
 *       真实 ESLint 下两规则各自报告一条（exports 指出 create，bin 指出 fixture-cli），共存不挤占。
 * 单号：REQ-20261216-001
 */
test('invalid：exports 接线与既有 bin 接线共存', function testExportsWiringCoexistsWithBinWiring() {
  const root = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', type: 'module', exports: { '.': './lib/entry.mjs' }, bin: { 'fixture-cli': './bin/cli.mjs' } }),
    'eslint.config.mjs': 'export default [];\n',
    'lib/entry.mjs': 'export function create() {\n  return 1;\n}\n',
    'bin/cli.mjs': '#!/usr/bin/env node\nexport function main() {\n  return 1;\n}\n',
  });
  try {
    // 输入：同时缺 bin 用例与 exports 方法覆盖的夹具项目
    const config = createConfig();
    // 预期 1：bin 接线形态保持现状（护栏，接线已存在；referencesDir 为 dev 已合入的文案出处缺省接线）
    const binBlocks = f_wiredBlocks(config, 'atb/no-missing-bin-tests');
    assert.equal(binBlocks.length, 1, 'bin 覆盖检查应保持恰好一处接线');
    assert.deepEqual(binBlocks[0].rules['atb/no-missing-bin-tests'], ['error', { testDir: 'scripts/tests', referencesDir: f_DEFAULT_REFERENCES_DIR }], 'bin 接线应保持 error 与 testDir 透传（并带已合入的出处目录缺省接线）');
    // 预期 2：exports 接线补齐且同为 error（实现前无接线，用例红灯）
    const exportsBlocks = f_wiredBlocks(config, 'atb/no-missing-exports-tests');
    assert.equal(exportsBlocks.length, 1, 'exports 覆盖检查应恰好接线一处');
    const exportsSetting = exportsBlocks[0].rules['atb/no-missing-exports-tests'];
    assert.equal(Array.isArray(exportsSetting) ? exportsSetting[0] : exportsSetting, 'error', 'exports 接线级别应为 error');
    // 预期 3：真实 ESLint 下 exports 报告缺失方法
    const exportsMessages = f_lintRootConfig(root, config, 'atb/no-missing-exports-tests');
    assert.equal(exportsMessages.length, 1, 'exports 覆盖检查应报告缺失的公开方法');
    assert.ok(exportsMessages[0].message.includes("'create'"), 'exports 诊断应指出方法 create');
    // 预期 4：真实 ESLint 下 bin 同样报告缺失命令用例（共存不挤占）
    const binMessages = f_lintRootConfig(root, config, 'atb/no-missing-bin-tests');
    assert.equal(binMessages.length, 1, 'bin 覆盖检查应报告缺失的命令用例');
    assert.ok(binMessages[0].message.includes('fixture-cli'), 'bin 诊断应指出命令 fixture-cli');
  } finally { fs.t_unmock(); }
});
