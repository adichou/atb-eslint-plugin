// 通过真实 Linter 验证通用时钟注入与替换，不执行片段中的业务、定时器或全局修改。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { Linter } from 'eslint';
import plugin from 'atb-eslint-plugin';
import { createConfig } from 'atb-eslint-plugin/config.mjs';
import { i_createFixture } from '../lint-fixture.mjs';

const f_IMPORT = "import cp from 'litenvi-node/lite-child_process.mjs';";
const f_CLOCK = 'const clock = { setTimeout: cb => 1, clearTimeout() {} };';
const f_LITE = "import clock from 'litenvi-node/lite-timer.mjs';";
const f_RULE = 'atb/no-custom-timers-in-test';
const f_CASES = [
  ['手写时钟直接注入', f_IMPORT + f_CLOCK + 'cp.t_mock({timers: clock});', 1],
  ['原始简易时钟经装配 helper 注入', f_IMPORT + f_CLOCK + 'function setup(t, {timers = null} = {}) { cp.t_mock(timers ? {timers} : undefined); } setup({}, {timers: clock});', 1],
  ['默认 lite 时钟允许注入', f_IMPORT + f_LITE + 'cp.t_mock({timers: clock});', 0],
  ['经 helper 注入 lite 时钟', f_IMPORT + f_LITE + 'function setup(t, {timers = null} = {}) { cp.t_mock(timers ? {timers} : undefined); } setup({}, {timers: clock});', 0],
  ['子进程门面与选项别名', f_IMPORT + f_CLOCK + 'const child = cp; const options = {timers: clock}; const mock = child.t_mock; mock(options);', 1],
  ['具名子进程门面', "import {liteChildProcess as child} from 'litenvi-node/lite-child_process.mjs';" + f_CLOCK + 'child.t_mock({timers: clock});', 1],
  ['时钟对象成员和解构', f_IMPORT + f_CLOCK + 'const box = {clock}; const {clock: timer} = box; cp.t_mock({timers: timer});', 1],
  ['普通参数和箭头 helper', f_IMPORT + f_CLOCK + 'const setup = options => cp.t_mock(options); setup({timers: clock});', 1],
  ['两层 helper', f_IMPORT + f_CLOCK + 'function inner(options) { cp.t_mock(options); } function setup(options) { inner(options); } setup({timers: clock});', 1],
  ['选项展开', f_IMPORT + f_CLOCK + 'const options = {timers: clock}; cp.t_mock({...options});', 1],
  ['后写的 lite 来源覆盖手写时钟', f_IMPORT + f_CLOCK + "import timer from 'litenvi-node/lite-timer.mjs'; cp.t_mock({timers: clock, ...{timers: timer}});", 0],
  ['两个同名局部变量不混淆', f_IMPORT + f_LITE + 'cp.t_mock({timers: clock}); { ' + f_CLOCK + 'cp.t_mock({timers: clock}); }', 1],
  ['原生时钟不能代替虚拟时钟', f_IMPORT + "import clock from 'node:timers'; cp.t_mock({timers: clock});", 1],
  ['直接转发 lite 的两个方法', f_IMPORT + "import {setTimeout, clearTimeout} from 'litenvi-node/lite-timer.mjs'; cp.t_mock({timers: {setTimeout, clearTimeout}});", 0],
  ['仅一个方法来自 lite 仍拒绝', f_IMPORT + "import {setTimeout} from 'litenvi-node/lite-timer.mjs'; cp.t_mock({timers: {setTimeout, clearTimeout() {}}});", 1],
  ['虚拟时钟装配返回值允许注入', f_IMPORT + f_LITE + 'const timer = clock.t_mock(); cp.t_mock({timers: timer});', 0],
  ['实际参数覆盖 helper 的手写默认时钟', f_IMPORT + f_CLOCK + "import timer from 'litenvi-node/lite-timer.mjs'; function setup({timers = clock}) {cp.t_mock({timers});} setup({timers: timer});", 0],
  ['省略选项时检查 helper 默认时钟', f_IMPORT + f_CLOCK + 'function setup({timers = clock} = {}) {cp.t_mock({timers});} setup();', 1],
  ['条件中不执行的分支不误报', f_IMPORT + f_CLOCK + f_LITE.replace('clock', 'timer') + 'cp.t_mock({timers: true ? timer : clock});', 0],
  ['未指定时钟保持既有默认行为', f_IMPORT + 'cp.t_mock(); cp.t_mock({}); cp.t_mock({timers: null});', 0],
  ['普通同名方法不误报', f_CLOCK + 'const cp = {t_mock() {}}; cp.t_mock({timers: clock});', 0],
  ['未注入子进程的普通对象不误报', f_CLOCK + 'console.log(clock);', 0],
  ['其他外部模块的时钟注入同样检查', "import cp from 'other';" + f_CLOCK + 'cp.t_mock({timers: clock});', 1],
  ['生产实现不在测试规则范围', f_IMPORT + f_CLOCK + 'cp.t_mock({timers: clock});', 0, 'src/main.mjs'],
  ['轮询模块直接接收手写时钟', "import {createPoller} from 'poller';" + f_CLOCK + 'createPoller(clock);', 1],
  ['重试模块任意选项名接收手写时钟', "import {retry} from 'retry';" + f_CLOCK + 'retry({runtime: {scheduling: clock}});', 1],
  ['构造请求客户端注入时钟', "import Client from 'client';" + f_CLOCK + 'new Client({clock});', 1],
  ['重试模块接受 lite 时钟', "import {retry} from 'retry';" + f_LITE + 'retry({runtime: clock});', 0],
  ['间隔定时接口同样拒绝自制', "import create from 'poller'; const interval = {setInterval(cb, ms) {return 1;}, clearInterval() {}}; create({schedule: interval});", 1],
  ['间隔定时接口直接转发 lite 方法', "import create from 'poller'; import timer from 'litenvi-node/lite-timer.mjs'; create({schedule: {setInterval: timer.setInterval, clearInterval: timer.clearInterval}});", 0],
  ['定时方法来自 lite 但 now 为自制仍拒绝', "import create from 'poller';" + f_LITE + 'create({clock: {setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout, now: () => 0}});', 1],
  ['计时与读取时间均直接转发 lite 可放行', "import create from 'poller';" + f_LITE + 'create({clock: {setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout, now: clock.now, Date: clock.Date}});', 0],
  ['本地 helper 实际调用手写时钟', f_CLOCK + 'function wait(timer) {return timer.setTimeout(() => {}, 10);} wait(clock);', 1],
  ['本地 helper 使用 lite 时钟', f_LITE + 'function wait(timer) {return timer.setTimeout(() => {}, 10);} wait(clock);', 0],
  ['注入函数声明组成的手写时钟', "import create from 'poller'; function schedule(cb) {return 1;} function cancel() {} create({engine: {setTimeout: schedule, clearTimeout: cancel}});", 1],
  ['递归对象中的手写时钟不导致分析循环', "import create from 'poller';" + f_CLOCK + 'const wrapper = {self: wrapper, engine: clock}; create(wrapper);', 1],
  ['自制时钟解构后调用', f_CLOCK + 'const {setTimeout: schedule} = clock; schedule(() => {}, 10);', 1],
  ['直接调用手写间隔时钟', 'const timer = {setInterval(cb) {cb();}, clearInterval() {}}; timer.setInterval(() => {}, 10);', 1],
  ['单个同名业务方法不是时钟', "import api from 'api'; const request = {setTimeout() {}}; api.send(request); request.setTimeout();", 0],
  ['成对名称的数据字段不是定时接口', "import api from 'api'; api.send({setTimeout: 'label', clearTimeout: 'label'});", 0],
  ['普通 Date 和 now 数据不是虚拟时钟', "import api from 'api'; api.send({Date: 'date', now: 42});", 0],
  ['只检查日志中的时钟值不等于注入', f_CLOCK + 'console.log(clock);', 0],
  ['普通断言读取时钟对象不等于注入', "import assert from 'node:assert/strict';" + f_CLOCK + 'assert.ok(clock);', 0],
  ['导入的 console 日志同样不是时钟注入', "import console from 'node:console';" + f_CLOCK + 'console.log(clock);', 0],
  ['util.inspect 查看对象不是时钟注入', "import {inspect} from 'node:util';" + f_CLOCK + 'inspect(clock);', 0],
  ['全局 setTimeout 手写替换', 'globalThis.setTimeout = cb => 1;', 1],
  ['裸全局 setTimeout 手写替换', 'setTimeout = cb => 1;', 1],
  ['裸全局 Date 手写替换', 'Date = class ClockDate {};', 1],
  ['局部同名 setTimeout 赋值不冒认宿主', 'let setTimeout; setTimeout = () => 1;', 0],
  ['全局定时器静态别名替换', 'const host = globalThis; host["setInterval"] = () => 1;', 1],
  ['全局 Date 手写替换', 'globalThis.Date = class ClockDate {};', 1],
  ['全局 Date.now 手写替换', 'Date.now = () => 0;', 1],
  ['原生定时模块方法替换', "import timers from 'node:timers'; timers.setTimeout = () => 1;", 1],
  ['lite 时钟方法也不能手写覆盖', f_LITE + 'clock.setTimeout = () => 1;', 1],
  ['全局替换可直接转发 lite 方法', f_LITE + 'globalThis.setTimeout = clock.setTimeout;', 0],
  ['局部同名 globalThis 不冒认宿主', 'const globalThis = {}; globalThis.setTimeout = () => 1;', 0],
  ['局部同名 Date 不冒认时钟', 'const Date = {}; Date.now = () => 1;', 0],
  ['恢复原生时钟引用不当作自制替换', 'const original = globalThis.setTimeout; globalThis.setTimeout = original;', 0],
  ['Object.assign 批量替换全局定时器', 'Object.assign(globalThis, {setTimeout: () => 1, clearTimeout() {}});', 1],
  ['defineProperty 替换 Date.now', 'Object.defineProperty(Date, "now", {value: () => 0});', 1],
  ['defineProperties 批量替换全局定时器', 'Object.defineProperties(globalThis, {setTimeout: {value: () => 1}, clearTimeout: {value: () => {}}});', 1],
  ['Reflect.set 替换全局定时器', 'Reflect.set(globalThis, "setTimeout", () => 1);', 1],
  ['Node mock 替换真实时钟', "import {mock} from 'node:test'; mock.method(globalThis, 'setTimeout', () => 1);", 1],
  ['Node mock 直接转发 lite 方法', "import {mock} from 'node:test';" + f_LITE + "mock.method(globalThis, 'setTimeout', clock.setTimeout);", 0],
  ['Node mock 只观察原生方法不视为替换', "import {mock} from 'node:test'; mock.method(globalThis, 'setTimeout');", 0],
  ['TestContext mock 替换真实时钟', "import {test} from 'node:test'; test('clock', t => {t.mock.method(Date, 'now', () => 0);});", 1],
  ['Node Mock Timers 也是另一套虚拟时钟', "import {mock} from 'node:test'; mock.timers.enable({apis: ['setTimeout']});", 1],
  ['TestContext Mock Timers 启用同样拒绝', "import {test} from 'node:test'; test('clock', t => {t.mock.timers.enable();});", 1],
  ['普通同名 mock 不能误报', 'const mock = {timers: {enable() {}}, method() {}}; mock.timers.enable(); mock.method({}, "setTimeout", () => 1);', 0],
  ['fake-timers.createClock 应改用 lite', "import FakeTimers from '@sinonjs/fake-timers'; FakeTimers.createClock();", 1],
  ['fake-timers.install 应改用 lite', "import {install as fake} from '@sinonjs/fake-timers'; fake();", 1],
  ['其他虚拟时钟方法别名不能绕过', "import fake from '@sinonjs/fake-timers'; const start = fake.install; start();", 1],
  ['Sinon 虚拟时钟应改用 lite', "import sinon from 'sinon'; sinon.useFakeTimers();", 1],
  ['Sinon 其他能力不误报', "import sinon from 'sinon'; sinon.spy();", 0],
  ['普通同名 createClock 方法不误报', 'const api = {createClock() {return {};}}; api.createClock();', 0],
];

for (const [name, code, count, relative = 'scripts/tests/export/sample.test.mjs'] of f_CASES) {
  /** 场景：区分实际时钟模拟与同名业务对象，模拟时间统一使用 lite 来源。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
  test(name, function testTimerSource() {
    const root = i_createFixture({'package.json': JSON.stringify({name: 'fixture'})});
    try {
      const messages = new Linter({cwd: root}).verify(code, [{
        files: ['**/*.mjs'], plugins: {atb: plugin}, rules: {[f_RULE]: 'error'},
      }], {filename: path.join(root, relative)});
      assert.deepEqual(messages.map(message => [message.ruleId, message.messageId]),
        Array.from({length: count}, () => [f_RULE, 'customTimers']), `${name}：应准确识别时钟来源`);
    } finally { fs.t_unmock(); }
  });
}

/** 场景：公共配置默认以 error 启用时钟来源检查，消费项目无需单独配置。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
test('默认工厂启用通用时钟来源检查', function testTimerDefaultConfig() {
  const config = createConfig();
  assert.ok(config.some(block => block.rules?.[f_RULE]?.[0] === 'error'), '默认测试规则块必须阻断自制时钟');
  assert.ok(!config.some(block => block.rules?.['atb/no-custom-child-process-timers-in-test']), '旧的子进程专用规则应由通用规则承接');
});
