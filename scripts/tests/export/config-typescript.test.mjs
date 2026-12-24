// REQ-20261215-003 配置工厂 TypeScript 受管面用例：真实 ESLint 行为验证——.ts/.tsx 纳入受管范围、
// typescript-eslint 解析器接线（TS 特有语法可解析、.tsx 含 JSX）、atb 基线规则在 TS 文件上
// 该报的报不该报的不报、布局约定（全局声明 / testDir / browserDir）对 TS 文件同样生效。
// 清单依赖声明（SPEC-05）由 scripts/tests/config/package.test.mjs 的清单守护用例覆盖；
// depsDir 豁免为护栏行为（与 JS 忽略层同机制），不单独登记红灯。
// 工厂与 ESLint 保持真实实现；夹具项目在 lite-fs 内存卷装配，每例独立项目并复位。
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { ESLint } from 'eslint';
import { createConfig } from 'atb-eslint-plugin/config.mjs';
import { i_createFixture } from '../lint-fixture.mjs';

let repoRoot;

// 夹具自带配置守护证据面（与 config.test.mjs 同口径），依赖链与守护块互不干扰；
// game-types 与 config.json 供 TS 样本的 import type / resolveJsonModule 导入解析；
// scripts/plugin.mjs 是清单 exports 声明面，供 TS 测试文件入口证据与业务模块归因；
// sibling.test.ts 供测试文件导入禁令的目标解析。
beforeEach(() => {
  repoRoot = i_createFixture({
    'package.json': JSON.stringify({
      name: 'atb-eslint-plugin',
      type: 'module',
      exports: { '.': './scripts/plugin.mjs' },
      dependencies: { 'litenvi-node': '1.0.0' },
      devDependencies: { eslint: '9.39.4' },
    }),
    'eslint.config.mjs': 'export default [];\n',
    'scripts/plugin.mjs': 'export function rules() { return {}; }\nexport default { rules };\n',
    'scripts/tests/config/package.test.mjs': "import assert from 'node:assert/strict';\nimport fs from 'node:fs';\nconst m = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));\nassert.equal(m.name, 'atb-eslint-plugin');\nassert.ok(Object.hasOwn(m.exports, '.'));\n",
    'scripts/tests/config/eslint.config.test.mjs': "import assert from 'node:assert/strict';\nimport cfg from '../../../eslint.config.mjs';\nassert.ok(cfg.plugins !== undefined, 'plugins 在位');\n",
    'scripts/tests/export/sibling.test.ts': 'export const siblingValue = 1;\n',
    'src/game-types.ts': 'export interface GameConfig { title: string }\n',
    'src/config.json': '{ "title": "demo" }\n',
    'src/lib.ts': 'export interface GameConfig { title: string }\nexport enum Scene { Battle, Home }\nexport function i_load(): number { return 1; }\n',
    'src/main.ts': "import type { GameConfig } from './lib.ts';\nimport { Scene, i_load } from './lib.ts';\nconst cfg: GameConfig = { title: 'x' };\nconsole.log(cfg, Scene.Battle, i_load());\n",
  });
});

afterEach(() => { fs.t_unmock(); });

// 真实 ESLint 实例装配：工厂产出整体注入，文件角色与忽略层由 ESLint 按文件路径判定。
const f_eslint = (overrides = {}) => new ESLint({
  overrideConfigFile: true,
  overrideConfig: createConfig(overrides),
  cwd: repoRoot,
});

// TS 特有语法全样本：类型注解、import type、枚举、非空断言、类字段访问修饰符
//（private/public）、旧式装饰器（@f_dec，对应消费方 @ccclass/@property 形态）、
// resolveJsonModule 式 JSON 导入。
const f_tsSample = [
  "import type { GameConfig } from './game-types';",
  "import settings from './config.json';",
  'enum Scene { Battle, Home }',
  'function f_dec(target: unknown): unknown { return target; }',
  '@f_dec',
  'class Hero {',
  '  @f_dec',
  '  private hp: number = 100;',
  '  public attack(): number { return this.hp; }',
  '}',
  'const scene: Scene = Scene.Battle;',
  'const cfg: GameConfig = settings;',
  'const sure = scene!;',
  'console.log(new Hero().attack(), sure, scene, cfg.title);',
].join('\n');

// TSX 样本：JSX 元素 + 箭头函数参数类型注解。
const f_tsxSample = [
  'const f_greeting = (name: string) => <span className="greet">{"hello " + name}</span>;',
  "console.log(f_greeting('atb'));",
].join('\n');

/** 场景：.ts 生产文件纳入受管范围——通配符导入禁令按工厂文案命中一条，不再「连结果对象都不产」。
 * 输入：违规通配符导入的 .ts 源码，文件路径 src/app.ts。
 * 预期：返回受管结果且仅命中 no-restricted-syntax 一条（REQ-20261215-003 SPEC-01）。 */
test('invalid：真实 ESLint .ts 受管并命中通配符导入禁令', async function test_invalid_真实_ESLint_ts_受管并命中通配符导入禁令() {
  const [result] = await f_eslint().lintText("import * as util from 'node:util';\nutil.format('x');\n", { filePath: 'src/app.ts', warnIgnored: false });
  assert.ok(result, '.ts 文件应受管（返回结果对象而非忽略）');
  assert.equal(result.messages.length, 1, '.ts 通配符导入应命中一条');
  assert.equal(result.messages[0].ruleId, 'no-restricted-syntax', '命中规则应为 no-restricted-syntax');
  assert.match(result.messages[0].message, /通配符导入/, '应使用工厂定义的禁令文案');
});

/** 场景：.tsx 纳入受管范围且 JSX + TS 语法无致命解析错误。
 * 输入：含 JSX 元素与参数类型注解的 .tsx 源码，文件路径 src/greeting.tsx。
 * 预期：返回受管结果、无 fatal 消息（REQ-20261215-003 SPEC-01/SPEC-02）。 */
test('valid：真实 ESLint .tsx 受管且无致命解析错误', async function test_valid_真实_ESLint_tsx_受管且无致命解析错误() {
  const results = await f_eslint().lintText(f_tsxSample, { filePath: 'src/greeting.tsx', warnIgnored: false });
  assert.equal(results.length, 1, '.tsx 文件应受管（返回结果而非忽略）');
  assert.ok(!results[0].messages.some(message => message.fatal), '.tsx 的 JSX 与 TS 语法不应产生致命解析错误');
});

/** 场景：TS 特有语法全样本（类型注解、import type、枚举、非空断言、类字段访问修饰符、旧式装饰器、
 * resolveJsonModule 导入 JSON）在工厂配置下可解析——typescript-eslint 解析器接线生效。
 * 输入：七类 TS 语法齐备的 .ts 源码，文件路径 src/hero.ts。
 * 预期：受管且无 fatal 消息；规则级诊断（如 import type 引用计数）由逐规则 TS 用例矩阵把关，
 * 不在本用例断言范围（REQ-20261215-003 SPEC-02）。 */
test('valid：真实 ESLint .ts 特有语法全样本可解析', async function test_valid_真实_ESLint_ts_特有语法全样本可解析() {
  const results = await f_eslint().lintText(f_tsSample, { filePath: 'src/hero.ts', warnIgnored: false });
  assert.equal(results.length, 1, '.ts 文件应受管（返回结果而非忽略）');
  assert.ok(!results[0].messages.some(message => message.fatal), 'TS 特有语法全样本不应产生致命解析错误');
});

/** 场景：atb 规则在 .ts 生产文件上该报的报——空 catch 命中吞错检查一次。
 * 输入：空 catch 块的 .ts 源码，文件路径 src/app.ts。
 * 预期：仅命中 atb/no-silent-catch 一条（REQ-20261215-003 SPEC-03）。 */
test('invalid：真实 ESLint .ts 空 catch 命中吞错检查', async function test_invalid_真实_ESLint_ts_空_catch_命中吞错检查() {
  const code = 'function f_run() {}\ntry {\n  f_run();\n} catch (error) {\n}\n';
  const [result] = await f_eslint().lintText(code, { filePath: 'src/app.ts', warnIgnored: false });
  assert.ok(result, '.ts 文件应受管（返回结果对象而非忽略）');
  assert.equal(result.messages.length, 1, '.ts 空 catch 应命中一条');
  assert.equal(result.messages[0].ruleId, 'atb/no-silent-catch', '命中规则应为 atb/no-silent-catch');
});

/** 场景：atb 规则在 .ts 文件上不该报的不报——类型化普通代码零误报。
 * 输入：仅含类型注解变量与 console.log 的 .ts 源码，文件路径 src/app.ts。
 * 预期：受管且消息为空（REQ-20261215-003 SPEC-03）。 */
test('valid：真实 ESLint .ts 类型化代码零误报', async function test_valid_真实_ESLint_ts_类型化代码零误报() {
  const results = await f_eslint().lintText('const total: number = 41 + 1;\nconsole.log(total);\n', { filePath: 'src/app.ts', warnIgnored: false });
  assert.equal(results.length, 1, '.ts 文件应受管（返回结果而非忽略）');
  assert.deepEqual(results[0].messages, [], '类型注解本身不应触发任何规则误报');
});

/** 场景：testDir 布局约定对 .ts 测试文件同样生效——测试目录内 .ts 文件缺断言被测试质量规则命中。
 * 输入：注册了无断言用例的 .ts 测试源码，文件路径 scripts/tests/export/ts-sample.test.ts。
 * 预期：受管且命中 atb/no-invalid-test-assertions（REQ-20261215-003 SPEC-04）。 */
test('invalid：真实 ESLint testDir 下 .ts 测试缺断言命中', async function test_invalid_真实_ESLint_testDir_下_ts_测试缺断言命中() {
  const code = "import { test } from 'node:test';\ntest('缺断言', function test_缺断言() {});\n";
  const results = await f_eslint().lintText(code, { filePath: 'scripts/tests/export/ts-sample.test.ts', warnIgnored: false });
  assert.equal(results.length, 1, '.ts 测试文件应受管（返回结果而非忽略）');
  assert.ok(results[0].messages.some(message => message.ruleId === 'atb/no-invalid-test-assertions'),
    'testDir 下 .ts 测试缺断言应由测试质量规则报告');
});

/** 场景：browserDir 布局约定与全局声明对 .ts 同样生效——目录内 .ts 引用 window 放行，
 * 目录外 .ts 引用 window 报 no-undef（基线 Node 全局不含 window）。
 * 输入：引用 window.document.title 的 .ts 源码，分别落在 assets/scripts 与 src。
 * 预期：browserDir 内零消息；目录外命中 no-undef（REQ-20261215-003 SPEC-04）。 */
test('valid：真实 ESLint browserDir 的 .ts 声明浏览器全局', async function test_valid_真实_ESLint_browserDir_的_ts_声明浏览器全局() {
  const code = 'const title = window.document.title;\nconsole.log(title);\n';
  const [inside] = await f_eslint({ browserDir: 'assets/scripts' }).lintText(code, { filePath: 'assets/scripts/ui.ts', warnIgnored: false });
  assert.ok(inside, 'browserDir 下 .ts 文件应受管（返回结果对象而非忽略）');
  assert.deepEqual(inside.messages, [], 'browserDir 下 .ts 引用浏览器全局应放行');
  const [outside] = await f_eslint({ browserDir: 'assets/scripts' }).lintText(code, { filePath: 'src/app.ts', warnIgnored: false });
  assert.ok(outside.messages.some(message => message.ruleId === 'no-undef'),
    'browserDir 外 .ts 引用未声明的浏览器全局应报 no-undef');
});

/** 场景：消费方 README 含 TypeScript 接入说明——TS 项目按文档即可完成接入（依赖与布局约定）。
 * 输入：仓库根真实 README.md（i_createFixture 的 lite-fs mock 已排除仓库根，读取透传真实文件）。
 * 预期：README 说明 typescript-eslint 依赖与 TS 项目接入方式；当前 README 无任何 TypeScript 内容，
 * 断言失败（红灯），开发阶段增补接入说明后转绿（REQ-20261215-003 SPEC-06）。 */
test('invalid：README 说明 TS 项目接入方式', function test_invalid_README_说明_TS_项目接入方式() {
  const readme = fs.readFileSync(new URL('../../../README.md', import.meta.url), 'utf8');
  assert.ok(Array.isArray(createConfig()), '接入说明所指向的工厂入口应真实可用');
  assert.match(readme, /typescript-eslint/, 'README 应说明 typescript-eslint 依赖接入');
  assert.match(readme, /TypeScript 项目接入|TS 项目接入/, 'README 应有 TS 项目接入说明');
});

// ---------- 逐规则 TS 用例矩阵（REQ-20261215-003 SPEC-03 / UC-01）----------
// 受管序列的每条规则至少一组 TS 源码用例：普通写法 + TS 特有语法各取其形，断言该报的报、
// 不该报的不报——TS 语法本身不构成误报源。跨文件形态（模块图 / 消费图 / 相对导入）使用
// 显式扩展名（./x.ts）；免扩展名 TS 相对导入的模块图解析归下一条需求（design.md 已记明）。

/** 场景：no-unsafe-finally 在 .ts 上该报的报——finally 内 return 命中；普通清理型 finally 放行。
 * 输入：带类型注解的 try/finally 两种形态，文件路径 src/flow.ts。
 * 预期：return 形态命中 no-unsafe-finally 一条；清理形态零消息（SPEC-03）。 */
test('invalid：真实 ESLint ts_finally 内 return 命中', async function test_invalid_真实_ESLint_ts_finally_内_return_命中() {
  const eslint = f_eslint();
  const [hit] = await eslint.lintText('function f_run(): void {}\nfunction f_flow(): number {\n  try {\n    f_run();\n  } finally {\n    return 1;\n  }\n}\nf_flow();\n', { filePath: 'src/flow.ts', warnIgnored: false });
  assert.deepEqual(hit.messages.map(message => message.ruleId), ['no-unsafe-finally'], 'finally 内 return 应由 finally 安全规则报告');
  const [clean] = await eslint.lintText('function f_run(): void {}\nfunction f_cleanup(): void {}\ntry {\n  f_run();\n} finally {\n  f_cleanup();\n}\n', { filePath: 'src/flow.ts', warnIgnored: false });
  assert.deepEqual(clean.messages, [], '仅清理语句的 finally 应放行');
});

/** 场景：no-unused-exports 在 .ts 消费图上正确判定——interface/enum/函数导出被另一个 .ts
 * 经显式扩展名导入（含 import type）即有消费方；无消费方导出照报死导出。
 * 输入：src/lib.ts 导出面 + src/main.ts 消费方（夹具预置）；src/dead.ts 无消费导出。
 * 预期：lib.ts 零死导出诊断；dead.ts 报 unusedExport 一条（SPEC-03）。 */
test('invalid：真实 ESLint ts_消费图放行被导 Interface 与枚举', async function test_invalid_真实_ESLint_ts_消费图放行被导_Interface_与枚举() {
  const eslint = f_eslint();
  const [lib] = await eslint.lintText('export interface GameConfig { title: string }\nexport enum Scene { Battle, Home }\nexport function i_load(): number { return 1; }\n', { filePath: 'src/lib.ts', warnIgnored: false });
  assert.deepEqual(lib.messages.filter(message => message.ruleId === 'atb/no-unused-exports'), [],
    '被另一个 .ts 消费（含 import type）的导出不应报死导出');
  const [dead] = await eslint.lintText('export function deadHelper(): string { return "d"; }\nconsole.log("x");\n', { filePath: 'src/dead.ts', warnIgnored: false });
  assert.ok(dead.messages.some(message => message.ruleId === 'atb/no-unused-exports'), '无消费方的 .ts 导出应报死导出');
});

/** 场景：no-unused-file-private-codes 在 TS 形态上正确判定——装饰器引用的 f_ 函数与类型注解
 * 引用的 f_ interface 不误报；本文件零引用的 f_ 函数照报。
 * 输入：旧式装饰器（@f_dec 双形态）+ f_Shape 类型注解；f_dead 无引用。
 * 预期：装饰器与类型引用形态零诊断；f_dead 报一条（SPEC-03）。 */
test('invalid：真实 ESLint ts_装饰器引用的私有函数不误报', async function test_invalid_真实_ESLint_ts_装饰器引用的私有函数不误报() {
  const eslint = f_eslint();
  const alive = 'function f_dec(target: unknown): unknown { return target; }\ninterface f_Shape { size: number }\n@f_dec\nclass Hero {\n  @f_dec\n  private hp: number = 100;\n  public attack(): number { return this.hp; }\n}\nconst shape: f_Shape = { size: 1 };\nconsole.log(new Hero().attack(), shape.size);\n';
  const [result] = await eslint.lintText(alive, { filePath: 'src/hero-private.ts', warnIgnored: false });
  assert.deepEqual(result.messages.filter(message => message.ruleId === 'atb/no-unused-file-private-codes'), [],
    '装饰器引用的 f_ 函数与类型注解引用的 f_ interface 不应误报');
  const [dead] = await eslint.lintText('function f_dead(): void {}\nconsole.log("x");\n', { filePath: 'src/dead-private.ts', warnIgnored: false });
  assert.ok(dead.messages.some(message => message.ruleId === 'atb/no-unused-file-private-codes'), '零引用的 f_ 函数应报文件私有死代码');
});

/** 场景：no-unused-imports 的 import type 引用计数计入类型注解使用（误报风险清单第一项）。
 * 输入：import type 在类型注解使用的 .ts；未使用的 import type；未使用的值导入。
 * 预期：类型注解使用放行；两种未使用形态各报死导入一条（SPEC-03）。 */
test('invalid：真实 ESLint ts_import_type_引用计数', async function test_invalid_真实_ESLint_ts_import_type_引用计数() {
  const eslint = f_eslint();
  const used = "import type { GameConfig } from './game-types';\nconst cfg: GameConfig = { title: 'x' };\nconsole.log(cfg.title);\n";
  const [ok] = await eslint.lintText(used, { filePath: 'src/typed-import.ts', warnIgnored: false });
  assert.deepEqual(ok.messages.filter(message => message.ruleId === 'atb/no-unused-imports'), [],
    'import type 在类型注解中使用不应误报死导入');
  const [deadType] = await eslint.lintText("import type { GameConfig } from './game-types';\nconst total: number = 1;\nconsole.log(total);\n", { filePath: 'src/dead-type-import.ts', warnIgnored: false });
  assert.ok(deadType.messages.some(message => message.ruleId === 'atb/no-unused-imports'), '未使用的 import type 应报死导入');
  const [deadValue] = await eslint.lintText("import { join } from 'node:path';\nconsole.log('x');\n", { filePath: 'src/dead-value-import.ts', warnIgnored: false });
  assert.ok(deadValue.messages.some(message => message.ruleId === 'atb/no-unused-imports'), '未使用的值导入应报死导入');
});

/** 场景：no-undeclared-dependencies-imports 在 .ts 上同口径——声明的依赖放行，未声明依赖
 * 与生产目录引用 devDependencies 各按原口径报告。
 * 输入：.ts 生产文件导入 litenvi-node（dependencies）、not-a-pkg（未声明）、eslint（devDependencies）。
 * 预期：放行 / undeclared / devOnly（SPEC-03）。 */
test('invalid：真实 ESLint ts_依赖三级链同口径', async function test_invalid_真实_ESLint_ts_依赖三级链同口径() {
  const eslint = f_eslint();
  const [declared] = await eslint.lintText("import fs from 'litenvi-node/lite-fs.mjs';\nconsole.log(fs.existsSync('/a'));\n", { filePath: 'src/dep-ok.ts', warnIgnored: false });
  assert.deepEqual(declared.messages.filter(message => message.ruleId === 'atb/no-undeclared-dependencies-imports'), [],
    '.ts 导入已声明运行时依赖应放行');
  const [undeclared] = await eslint.lintText("import { thing } from 'not-a-pkg';\nconsole.log(thing);\n", { filePath: 'src/dep-missing.ts', warnIgnored: false });
  assert.ok(undeclared.messages.some(message => message.ruleId === 'atb/no-undeclared-dependencies-imports' && message.messageId === 'undeclared'), '.ts 未声明依赖应报 undeclared');
  const [devOnly] = await eslint.lintText("import { RuleTester } from 'eslint';\nconsole.log(RuleTester);\n", { filePath: 'src/dep-dev.ts', warnIgnored: false });
  assert.ok(devOnly.messages.some(message => message.ruleId === 'atb/no-undeclared-dependencies-imports' && message.messageId === 'devOnly'), '.ts 生产文件引用 devDependencies 应报 devOnly');
});

/** 场景：no-blacklist-module-imports 在 .ts 上该报的报——黑名单模块导入照报。
 * 输入：.ts 导入 node:fs 并使用。
 * 预期：命中 deniedModule 一条（SPEC-03）。 */
test('invalid：真实 ESLint ts_黑名单模块命中', async function test_invalid_真实_ESLint_ts_黑名单模块命中() {
  const [result] = await f_eslint().lintText("import { readFile } from 'node:fs';\nconsole.log(readFile);\n", { filePath: 'src/native.ts', warnIgnored: false });
  assert.ok(result.messages.some(message => message.ruleId === 'atb/no-blacklist-module-imports' && message.messageId === 'deniedModule'), '.ts 导入黑名单模块应报告');
});

/** 场景：no-import-cycles 的 .ts 模块图——显式扩展名 .ts 循环导入命中；resolveJsonModule 式
 * JSON 导入按数据叶子处理不报分析失败；免扩展名 TS 相对导入不产生误报（模块图解析归下一条
 * 需求，design.md 已记明）。
 * 输入：src/one.ts ↔ src/two.ts 循环（夹具预置）、config.json 导入、免扩展名导入三种形态。
 * 预期：循环报 dependencyCycle 一条；JSON 与免扩展名形态零诊断（SPEC-03）。 */
test('invalid：真实 ESLint ts_模块图循环与 JSON 叶子', async function test_invalid_真实_ESLint_ts_模块图循环与_JSON_叶子() {
  repoRoot && fs.writeFileSync(path.join(repoRoot, 'src/two.ts'), "import { valueOfOne } from './one.ts';\nexport const valueOfTwo = 2;\nconsole.log(valueOfOne + valueOfTwo);\n");
  const eslint = f_eslint();
  const [cycle] = await eslint.lintText("import { valueOfTwo } from './two.ts';\nexport const valueOfOne = 1;\nconsole.log(valueOfOne + valueOfTwo);\n", { filePath: 'src/one.ts', warnIgnored: false });
  assert.equal(cycle.messages.filter(message => message.ruleId === 'atb/no-import-cycles').length, 1, '.ts 显式扩展名循环导入应命中一次');
  const [json] = await eslint.lintText("import settings from './config.json';\nconst title: string = settings.title;\nconsole.log(title);\n", { filePath: 'src/json-user.ts', warnIgnored: false });
  assert.deepEqual(json.messages.filter(message => message.ruleId === 'atb/no-import-cycles'), [], 'resolveJsonModule 式 JSON 导入是数据叶子，不应报分析失败');
  const [extensionLess] = await eslint.lintText("import { rules } from './plugin';\nconsole.log(rules);\n", { filePath: 'src/extension-less.ts', warnIgnored: false });
  assert.deepEqual(extensionLess.messages.filter(message => message.ruleId === 'atb/no-import-cycles'), [], '免扩展名 TS 相对导入不应产生误报');
});

/** 场景：no-wrong-access-level 的类与 enum 形态口径——非导出函数仍须 f_，导出 i_ 函数放行；
 * 类、enum、interface、type alias 形态不构成误报源。
 * 输入：非导出无前缀函数（报）；TS 声明形态集合（不报）。
 * 预期：notFilePrivate 一条；声明形态集合零诊断（SPEC-03）。 */
test('invalid：真实 ESLint ts_访问级别类与枚举形态', async function test_invalid_真实_ESLint_ts_访问级别类与枚举形态() {
  const eslint = f_eslint();
  const [hit] = await eslint.lintText('function run(input: string): string { return input; }\nconsole.log(run("a"));\n', { filePath: 'src/level-hit.ts', warnIgnored: false });
  assert.ok(hit.messages.some(message => message.ruleId === 'atb/no-wrong-access-level' && message.messageId === 'notFilePrivate'), '.ts 非导出函数无 f_ 前缀应报告');
  const shapes = 'interface Shape { size: number }\ntype Label = string;\nenum Kind { A, B }\nclass Repo {\n  public size: number = 1;\n  public find(): number { return this.size; }\n}\nfunction f_pick(raw: string): Kind { return raw === "a" ? Kind.A : Kind.B; }\nconst shape: Shape = { size: 1 };\nconst label: Label = "repo";\nconsole.log(new Repo().find(), shape.size, label, f_pick("a"));\n';
  const [clean] = await eslint.lintText(shapes, { filePath: 'src/level-shapes.ts', warnIgnored: false });
  assert.deepEqual(clean.messages.filter(message => message.ruleId === 'atb/no-wrong-access-level'), [], 'TS 类/枚举/interface/type alias 形态不应构成访问级别误报');
});

/** 场景：no-out-of-level-access 在 .ts 上同口径——跨文件导入 f_ 私有接口报 filePrivateAccess，
 * 导入无前缀名放行。
 * 输入：src/api.ts 导入 ./secret.ts 的 f_secret（报）与 ./plain.ts 的 helper（放行）。
 * 预期：f_ 跨文件命中一条；普通名导入零诊断（SPEC-03）。 */
test('invalid：真实 ESLint ts_越级访问同口径', async function test_invalid_真实_ESLint_ts_越级访问同口径() {
  fs.writeFileSync(path.join(repoRoot, 'src/secret.ts'), 'export function f_secret(): string { return "s"; }\n');
  fs.writeFileSync(path.join(repoRoot, 'src/plain.ts'), 'export function helper(): string { return "h"; }\n');
  const eslint = f_eslint();
  const [hit] = await eslint.lintText("import { f_secret } from './secret.ts';\nconsole.log(f_secret());\n", { filePath: 'src/api.ts', warnIgnored: false });
  assert.ok(hit.messages.some(message => message.ruleId === 'atb/no-out-of-level-access' && message.messageId === 'filePrivateAccess'), '.ts 跨文件导入 f_ 接口应报告');
  const [ok] = await eslint.lintText("import { helper } from './plain.ts';\nconsole.log(helper());\n", { filePath: 'src/api-ok.ts', warnIgnored: false });
  assert.deepEqual(ok.messages.filter(message => message.ruleId === 'atb/no-out-of-level-access'), [], '.ts 导入无前缀名应放行');
});

/** 场景：no-undeclared-entry-in-test 对 .test.ts 同分区纪律——export 分区无入口证据报
 * missingExportEntry，实际使用清单声明面入口的用例放行。
 * 输入：仅驱 node:test 的 TS 测试文件；经包名自引用调用 exports 入口的 TS 测试文件。
 * 预期：无入口命中入口规则；有入口零诊断（SPEC-04）。 */
test('invalid：真实 ESLint ts_测试分区入口纪律', async function test_invalid_真实_ESLint_ts_测试分区入口纪律() {
  const eslint = f_eslint();
  const [missing] = await eslint.lintText("import { test } from 'node:test';\ntest('无入口', function test_无入口(): void {});\n", { filePath: 'scripts/tests/export/entry-less.test.ts', warnIgnored: false });
  assert.ok(missing.messages.some(message => message.ruleId === 'atb/no-undeclared-entry-in-test' && message.messageId === 'missingExportEntry'), '.test.ts 无入口证据应报 missingExportEntry');
  const [declared] = await eslint.lintText("import { rules } from 'atb-eslint-plugin';\nimport assert from 'node:assert/strict';\ntest('有入口', function test_有入口(): void { assert.ok(rules()); });\n", { filePath: 'scripts/tests/export/entry-ok.test.ts', warnIgnored: false });
  assert.deepEqual(declared.messages.filter(message => message.ruleId === 'atb/no-undeclared-entry-in-test'), [], '.test.ts 使用声明面入口应放行');
});

/** 场景：no-missing-test-comment 对 .test.ts 生效——缺紧邻注释报 missingElements（REQ-20261215-005 SPEC-01）。
 * 输入：无注释用例的 TS 测试文件。
 * 预期：命中 missingElements 一条。 */
test('invalid：真实 ESLint ts_测试缺紧邻注释命中', async function test_invalid_真实_ESLint_ts_测试缺紧邻注释命中() {
  const [result] = await f_eslint().lintText("import { test } from 'node:test';\ntest('无注释', function test_无注释(): void {});\n", { filePath: 'scripts/tests/export/no-comment.test.ts', warnIgnored: false });
  assert.ok(result.messages.some(message => message.ruleId === 'atb/no-missing-test-comment' && message.messageId === 'missingElements'), '.test.ts 缺紧邻注释应报 missingElements');
});

/** 场景：referencesDir 自定义值随工厂透传到 TS 家族块，缺注释用例的文案路径跟随（REQ-20261215-005 SPEC-03）。
 * 输入：工厂传入 referencesDir 'docs/atb-ts' 与无注释用例的 TS 测试文件。
 * 预期：missingElements 文案含 docs/atb-ts/test-comments.md › 写在哪、写什么。 */
test('invalid：真实 ESLint ts_测试文档路径跟随自定义值', async function test_invalid_真实_ESLint_ts_测试文档路径跟随自定义值() {
  const eslint = f_eslint({ referencesDir: 'docs/atb-ts' });
  const [result] = await eslint.lintText("import { test } from 'node:test';\ntest('无注释', function test_无注释(): void {});\n", { filePath: 'scripts/tests/export/no-comment.test.ts', warnIgnored: false });
  const found = result.messages.find(message => message.ruleId === 'atb/no-missing-test-comment' && message.messageId === 'missingElements');
  assert.ok(found, '.test.ts 缺紧邻注释应报 missingElements');
  assert.ok(found.message.includes('见 docs/atb-ts/test-comments.md › 写在哪、写什么'), `TS 家族文案应跟随自定义路径，实际：${found.message}`);
});

/** 场景：no-skip-test-exectution 对 .test.ts 生效——skip 缩减执行照报。
 * 输入：test.skip 的 TS 测试文件。
 * 预期：命中跳过禁令一条（SPEC-04）。 */
test('invalid：真实 ESLint ts_skip_缩减命中', async function test_invalid_真实_ESLint_ts_skip_缩减命中() {
  const [result] = await f_eslint().lintText("import { test } from 'node:test';\ntest.skip('跳过', function test_跳过(): void {});\n", { filePath: 'scripts/tests/export/skip.test.ts', warnIgnored: false });
  assert.ok(result.messages.some(message => message.ruleId === 'atb/no-skip-test-exectution'), '.test.ts 的 skip 缩减应报告');
});

/** 场景：no-invalid-test-definition 对 .test.ts 生效——空标题用例照报。
 * 输入：空标题 + 具名回调的 TS 测试文件。
 * 预期：命中 missingTestName 一条（SPEC-04）。 */
test('invalid：真实 ESLint ts_空标题用例命中', async function test_invalid_真实_ESLint_ts_空标题用例命中() {
  const [result] = await f_eslint().lintText("import { test } from 'node:test';\ntest('', function test_空标题(): void {});\n", { filePath: 'scripts/tests/export/empty-name.test.ts', warnIgnored: false });
  assert.ok(result.messages.some(message => message.ruleId === 'atb/no-invalid-test-definition'), '.test.ts 空标题应报告');
});

/** 场景：no-unawaited-test-operations 对 .test.ts 生效——本地 async 操作 Promise 被丢弃照报。
 * 输入：f_load 定义后调用未消费的 TS 测试文件。
 * 预期：命中 unawaitedOperation 一条（SPEC-04）。 */
test('invalid：真实 ESLint ts_未消费异步操作命中', async function test_invalid_真实_ESLint_ts_未消费异步操作命中() {
  const [result] = await f_eslint().lintText("import { test } from 'node:test';\nasync function f_load(): Promise<number> { return 1; }\ntest('异步', async function test_异步(): Promise<void> { f_load(); });\n", { filePath: 'scripts/tests/export/unawaited.test.ts', warnIgnored: false });
  assert.ok(result.messages.some(message => message.ruleId === 'atb/no-unawaited-test-operations' && message.messageId === 'unawaitedOperation'), '.test.ts 丢弃 async Promise 应报告');
});

/** 场景：no-fixed-sleep-in-test 与 no-custom-timers-in-test 对 .test.ts 生效——真实定时器与
 * TestContext 虚拟时钟替换各按原口径报告。
 * 输入：globalThis.setTimeout 用例；t.mock.timers.enable() 用例（行内对象类型注解）。
 * 预期：各命中一条对应诊断（SPEC-04）。 */
test('invalid：真实 ESLint ts_定时器纪律命中', async function test_invalid_真实_ESLint_ts_定时器纪律命中() {
  const eslint = f_eslint();
  const [sleep] = await eslint.lintText("import { test } from 'node:test';\ntest('睡眠', function test_睡眠(): void { globalThis.setTimeout(() => {}, 10); });\n", { filePath: 'scripts/tests/export/sleep.test.ts', warnIgnored: false });
  assert.ok(sleep.messages.some(message => message.ruleId === 'atb/no-fixed-sleep-in-test' && message.messageId === 'realTimer'), '.test.ts 真实定时器应报告');
  const [clock] = await eslint.lintText("import { test } from 'node:test';\ntest('虚拟时钟', function test_虚拟时钟(t: { mock: { timers: { enable(): void } } }): void { t.mock.timers.enable(); });\n", { filePath: 'scripts/tests/export/clock.test.ts', warnIgnored: false });
  assert.ok(clock.messages.some(message => message.ruleId === 'atb/no-custom-timers-in-test' && message.messageId === 'customTimers'), '.test.ts 的 TestContext 虚拟时钟应报告');
});

/** 场景：no-direct-page-clock-in-test 与 no-fake-page-interactions-in-test 对 .test.ts 生效——
 * 页面时钟直接 install 与 force 点击各按调用形状报告。
 * 输入：page.clock.install 用例；page.click force 用例。
 * 预期：directInstall / forcedInteraction 各命中一条（SPEC-04）。 */
test('invalid：真实 ESLint ts_页面时钟与强制点击命中', async function test_invalid_真实_ESLint_ts_页面时钟与强制点击命中() {
  const eslint = f_eslint();
  const [clock] = await eslint.lintText("import { test } from 'node:test';\ntest('时钟', async function test_时钟(): Promise<void> { await page.clock.install({}); });\n", { filePath: 'scripts/tests/export/page-clock.test.ts', warnIgnored: false });
  assert.ok(clock.messages.some(message => message.ruleId === 'atb/no-direct-page-clock-in-test' && message.messageId === 'directInstall'), '.test.ts 直接安装页面时钟应报告');
  const [click] = await eslint.lintText("import { test } from 'node:test';\ntest('强制点击', async function test_强制点击({ page }): Promise<void> { await page.click('#btn', { force: true }); });\n", { filePath: 'scripts/tests/export/force-click.test.ts', warnIgnored: false });
  assert.ok(click.messages.some(message => message.ruleId === 'atb/no-fake-page-interactions-in-test' && message.messageId === 'forcedInteraction'), '.test.ts force 点击应报告');
});

/** 场景：no-external-reference-in-page-evaluate 与 no-observation-data-write-in-test 对
 * .test.ts 生效——evaluate 引用外部变量照报；类型化普通测试代码不构成观察数据误报。
 * 输入：evaluate 引用外部变量用例；含 interface 与类型注解的普通用例。
 * 预期：外部引用命中；普通形态零观察数据诊断（SPEC-04）。 */
test('invalid：真实 ESLint ts_page_evaluate_外部引用与观察数据', async function test_invalid_真实_ESLint_ts_page_evaluate_外部引用与观察数据() {
  const eslint = f_eslint();
  const [hit] = await eslint.lintText("import { test } from 'node:test';\nconst outer: number = 1;\ntest('外部引用', async function test_外部引用({ page }): Promise<void> { await page.evaluate(() => outer + 1); });\n", { filePath: 'scripts/tests/export/evaluate.test.ts', warnIgnored: false });
  assert.ok(hit.messages.some(message => message.ruleId === 'atb/no-external-reference-in-page-evaluate'), '.test.ts 的 page.evaluate 引用外部变量应报告');
  const [clean] = await eslint.lintText("import { test } from 'node:test';\nimport assert from 'node:assert/strict';\ninterface Plan { steps: number }\nconst plan: Plan = { steps: 2 };\ntest('普通用例', function test_普通用例(): void { assert.equal(plan.steps, 2); });\n", { filePath: 'scripts/tests/export/observe-clean.test.ts', warnIgnored: false });
  assert.deepEqual(clean.messages.filter(message => message.ruleId === 'atb/no-observation-data-write-in-test'), [], '类型化普通测试代码不应构成观察数据修改误报');
});

/** 场景：no-unmocked-litenvi-in-test 与 no-unrestored-process-state-in-test 对 .test.ts 生效——
 * 未装配 litenvi 门面与未恢复进程状态各按原口径报告。
 * 输入：liteFs 直接使用的 TS 用例；process.env 修改不恢复的 TS 用例。
 * 预期：missingSwitch / globalStateLeak 各命中一条（SPEC-04）。 */
test('invalid：真实 ESLint ts_litenvi_装配与进程恢复命中', async function test_invalid_真实_ESLint_ts_litenvi_装配与进程恢复命中() {
  const eslint = f_eslint();
  const [mock] = await eslint.lintText("import liteFs from 'litenvi-node/lite-fs.mjs';\nimport { test } from 'node:test';\ntest('未装配', function test_未装配(): void { liteFs.existsSync('/a'); });\n", { filePath: 'scripts/tests/export/unmocked.test.ts', warnIgnored: false });
  assert.ok(mock.messages.some(message => message.ruleId === 'atb/no-unmocked-litenvi-in-test' && message.messageId === 'missingSwitch'), '.test.ts 未装配 litenvi 门面应报告');
  const [state] = await eslint.lintText("import { test } from 'node:test';\ntest('进程状态', function test_进程状态(): void { process.env.ATB_SAMPLE = 'a'; });\n", { filePath: 'scripts/tests/export/process-state.test.ts', warnIgnored: false });
  assert.ok(state.messages.some(message => message.ruleId === 'atb/no-unrestored-process-state-in-test' && message.messageId === 'globalStateLeak'), '.test.ts 修改进程状态未恢复应报告');
});

/** 场景：no-uncleanup-injection-in-test 与 no-unreset-onRun-hooks-in-test 对 .test.ts 生效——
 * 只存移除句柄与 onRun 缺复位各按原口径报告。
 * 输入：t_inject 只存句柄用例；t_onRun 登记不复位用例。
 * 预期：unregisteredInject / missingHookReset 各命中一条（SPEC-04）。 */
test('invalid：真实 ESLint ts_注入清理与命令钩子命中', async function test_invalid_真实_ESLint_ts_注入清理与命令钩子命中() {
  const eslint = f_eslint();
  const [inject] = await eslint.lintText("import mgr from 'litenvi-node/lite-cmd-mgr.mjs';\nimport { test } from 'node:test';\ntest('注入', function test_注入(): void { const dispose = mgr.command('git').t_inject({ exit: 1 }); });\n", { filePath: 'scripts/tests/export/inject.test.ts', warnIgnored: false });
  assert.ok(inject.messages.some(message => message.ruleId === 'atb/no-uncleanup-injection-in-test' && message.messageId === 'unregisteredInject'), '.test.ts 只保存注入移除句柄应报告');
  const [hook] = await eslint.lintText("import mgr from 'litenvi-node/lite-cmd-mgr.mjs';\nimport { test } from 'node:test';\ntest('命令钩子', function test_命令钩子(): void { mgr.command('git').t_onRun(() => ({})); });\n", { filePath: 'scripts/tests/export/onrun.test.ts', warnIgnored: false });
  assert.ok(hook.messages.some(message => message.ruleId === 'atb/no-unreset-onRun-hooks-in-test' && message.messageId === 'missingHookReset'), '.test.ts 命令钩子缺复位应报告');
});

/** 场景：no-test-case-imports-in-test 与 no-business-replacement-in-test 对 .test.ts 生效——
 * 测试文件互导与业务模块替换各按原口径报告。
 * 输入：导入 sibling.test.ts 的 TS 用例；对包入口对象成员赋值替换的 TS 用例。
 * 预期：testFileDependency / businessReplacement 各命中一条（SPEC-04）。 */
test('invalid：真实 ESLint ts_测试互导与业务替换命中', async function test_invalid_真实_ESLint_ts_测试互导与业务替换命中() {
  const eslint = f_eslint();
  const [imported] = await eslint.lintText("import { siblingValue } from './sibling.test.ts';\nimport { test } from 'node:test';\ntest('互导', function test_互导(): void { console.log(siblingValue); });\n", { filePath: 'scripts/tests/export/import-case.test.ts', warnIgnored: false });
  assert.ok(imported.messages.some(message => message.ruleId === 'atb/no-test-case-imports-in-test' && message.messageId === 'testFileDependency'), '.test.ts 导入测试文件应报告');
  const [replaced] = await eslint.lintText("import entry from 'atb-eslint-plugin';\nimport { test } from 'node:test';\ntest('替换', function test_替换(): void { entry.rules = function replacement(): void {}; });\n", { filePath: 'scripts/tests/export/replace.test.ts', warnIgnored: false });
  assert.ok(replaced.messages.some(message => message.ruleId === 'atb/no-business-replacement-in-test' && message.messageId === 'businessReplacement'), '.test.ts 替换业务模块成员应报告');
});
