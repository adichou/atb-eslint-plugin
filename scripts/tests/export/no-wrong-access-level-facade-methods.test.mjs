// 公开门面返回面验证：跨文件工厂、别名与对象展开不能改变方法的定义位置。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { Linter } from 'eslint';
import rule from 'atb-eslint-plugin/rules/no-wrong-access-level.mjs';
import { createConfig } from 'atb-eslint-plugin/config.mjs';
import { i_createFixture } from '../lint-fixture.mjs';

const f_INTERNAL = 'export function i_create() { return { Bash(input) {}, exec_command(input) {}, protocol: "zcode" }; }';
const f_CASES = [
  { name: '旧方案：跨文件工厂展开', code: 'export function init() { return Object.freeze({ ...i_create() }); }', errors: ['Bash', 'exec_command'] },
  { name: '直接返回内部工厂', code: 'export function init() { return i_create(); }', errors: ['Bash', 'exec_command'] },
  { name: '变量别名再展开', code: 'export function init() { const tools = i_create(); const alias = tools; return { ...alias }; }', errors: ['Bash', 'exec_command'] },
  { name: '条件分支与嵌套对象', code: 'export function init(flag) { return { adapter: flag ? i_create() : {} }; }', errors: ['Bash', 'exec_command'] },
  { name: '内部方法挂载为公开键', internal: 'export function i_create() { return { i_run() {} }; }', code: 'export function init() { const tools = i_create(); return { Bash: tools.i_run }; }', errors: ['Bash'] },
  { name: '默认对象挂载内部方法', internal: 'export function i_run() {}', imports: 'import { i_run } from "./internal.mjs";', code: 'export default { run: i_run };', errors: ['run'] },
  { name: '导出别名工厂', code: 'function f_init() { return i_create(); } export { f_init as init };', errors: ['Bash', 'exec_command'] },
  { name: '命名空间导入', imports: 'import * as tools from "./internal.mjs";', code: 'export const init = () => tools.i_create();', errors: ['Bash', 'exec_command'] },
  { name: '同文件门面方法', code: 'export function init() { return { Bash(input) { return input; } }; }' },
  { name: '新方案：门面显式定义', internal: 'export function i_create() { return { i_run(input) { return input; } }; }', code: 'export function init() { const tools = i_create(); return Object.freeze({ Bash(input) { return tools.i_run(input); } }); }' },
  { name: '内部对象只在方法中消费', code: 'export function init() { const tools = i_create(); return { Bash(input) { return tools.Bash(input); } }; }' },
  { name: '普通数据不误报', internal: 'export function i_create() { return { name: "test", nested: { count: 1 } }; }', code: 'export function init() { return i_create(); }' },
  { name: '未流入返回面的协议对象', code: 'export function init() { const tools = i_create(); return { run() { tools.Bash(); } }; }' },
  { name: '对象后定义覆盖展开', code: 'export function init() { return { ...i_create(), Bash() {}, exec_command() {} }; }' },
  { name: 'main 回退入口', manifest: { main: './src/api.mjs' }, code: 'export function init() { return i_create(); }', errors: ['Bash', 'exec_command'] },
  { name: '条件与通配入口', manifest: { exports: { './*': { import: './src/a*.mjs' } } }, code: 'export function init() { return i_create(); }', errors: ['Bash', 'exec_command'] },
  { name: '循环工厂停止追踪', internal: 'export function i_create() { return i_create(); }', code: 'export function init() { return i_create(); }' },
  { name: '局部同名函数按绑定识别', code: 'export function init(i_create) { return i_create(); }' },
  { name: '解构内部句柄方法', internal: 'export function i_create() { return { i_run() {} }; }', code: 'export function init() { const { i_run: run } = i_create(); return { Bash: run }; }', errors: ['Bash'] },
  { name: '静态计算属性', code: 'export function init() { const tools = i_create(); return { ["Bash"]: tools["Bash"] }; }', errors: ['Bash'] },
  { name: '包装函数透传参数', code: 'function f_wrap(tools) { return tools; } export function init() { return f_wrap(i_create()); }', errors: ['Bash', 'exec_command'] },
  { name: '解构参数透传方法', internal: 'export function i_create() { return { i_run() {} }; }', code: 'function f_wrap({ i_run: run }) { return { Bash: run }; } export function init() { return f_wrap(i_create()); }', errors: ['Bash'] },
  { name: '可变局部遮蔽不追错外层 import', code: 'export function init() { let i_create; return i_create(); }' },
  { name: '同为公开入口的定义允许复用', manifest: { exports: { "./*": "./src/*.mjs" } }, code: 'export function init() { return i_create(); }' },
  { name: '内部协作成员不自动当公开方法', internal: 'export function i_create() { return { i_run() {} }; }', code: 'export function init() { return i_create(); }' },
  { name: '同名 Object 局部绑定不当成 freeze', code: 'export function init(Object) { return Object.freeze(i_create()); }' },
  { name: '跨包工厂不越界分析', imports: 'import { create } from "other-package";', code: 'export function init() { return create(); }' },
  { name: 'CommonJS 入口与内部工厂', file: 'src/api.cjs', manifest: { exports: './src/api.cjs' }, imports: 'const { i_create: f_create } = require("./internal.cjs");', files: { 'src/internal.cjs': 'exports.i_create = function() { return { Bash() {} }; };' }, code: 'module.exports = function() { return Object.freeze({ ...f_create() }); };', errors: ['Bash'] },
  { name: 'CommonJS 显式公开方法', file: 'src/api.cjs', manifest: { exports: './src/api.cjs' }, imports: 'const { i_create: f_create } = require("./internal.cjs");', files: { 'src/internal.cjs': 'exports.i_create = function() { return { i_run() {} }; };' }, code: 'module.exports = function() { const tools = f_create(); return { Bash(input) { return tools.i_run(input); } }; };' },

  { name: '原始双宿主工厂方案', imports: 'import { i_codex, i_zcode } from "./internal.mjs";', internal: 'export function i_codex() { return { exec_command() {} }; } export function i_zcode() { return { Bash() {} }; }', code: 'export function initAdapter(protocol) { return Object.freeze({ protocol, ...(protocol === "codex" ? i_codex() : i_zcode()) }); }', errors: ['Bash', 'exec_command'] },
  { name: '命名空间再导出不崩溃', imports: '', code: 'export * as tools from "./internal.mjs";' },
  { name: '未知展开覆盖时不猜测', code: 'export function init(unknown) { return { ...i_create(), ...unknown }; }' },

];
for (const entry of f_CASES) {
  /** 场景：仅对真正流入公开门面的函数成员核对定义位置，协议对象与普通数据不扩大为公开面。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
  test(entry.name, function test_公开方法定义位置() {
    const root = i_createFixture({
      'package.json': JSON.stringify({ name: 'fixture', type: 'module', ...(entry.manifest ?? { exports: './src/api.mjs' }) }),
      'src/internal.mjs': entry.internal ?? f_INTERNAL,
      ...entry.files,
    });
    try {
      const code = (entry.imports ?? 'import { i_create } from "./internal.mjs";') + '\n' + entry.code;
      const actual = new Linter({ cwd: root }).verify(code, [{ files: ['**/*.mjs', '**/*.cjs'], languageOptions: { sourceType: entry.file?.endsWith('.cjs') ? 'commonjs' : 'module' }, plugins: { atb: { rules: { levels: rule } } }, rules: { 'atb/levels': 'error' } }], { filename: path.join(root, entry.file ?? 'src/api.mjs') });
      assert.deepEqual(actual.filter((message) => message.messageId === 'publicMethodOffFace').map((message) => /公开接口 '([^']+)'/.exec(message.message)?.[1]).sort(), [...(entry.errors ?? [])].sort(), `公开面定义位置应准确：${JSON.stringify(actual)}`);
      assert.deepEqual(actual.filter((message) => message.messageId !== 'publicMethodOffFace').map((message) => message.messageId), entry.otherErrors ?? [], '不得产生额外诊断或解析失败');
    } finally { fs.t_unmock(); }
  });
}

/** 场景：现有公共配置默认启用门面检查，消费方无需新增工厂参数或替换规则。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
test('公共配置默认检测内部工厂公开方法', function test_公共配置默认检测内部工厂公开方法() {
  const root = i_createFixture({
    'package.json': JSON.stringify({ name: 'fixture', type: 'module', exports: './scripts/lite-api.mjs' }),
    'scripts/lib/tools.mjs': 'export function i_create() { return { Bash() {} }; }',
  });
  try {
    const actual = new Linter({ cwd: root }).verify('import { i_create } from "./lib/tools.mjs"; export function init() { return Object.freeze({ ...i_create() }); }', createConfig(), { filename: path.join(root, 'scripts/lite-api.mjs') });
    assert.deepEqual(actual.filter((message) => message.ruleId === 'atb/no-wrong-access-level').map((message) => message.messageId), ['publicMethodOffFace'], '默认配置应直接报告旧设计');
  } finally { fs.t_unmock(); }
});
