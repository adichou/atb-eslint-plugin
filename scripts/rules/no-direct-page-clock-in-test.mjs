// 页面时钟（Playwright page.clock）只经统一入口安装与暂停：测试用例文件里直接调用
// .clock.install / .clock.pauseAt（挂在任何变量上的该调用形状都算，含「安装后以 new Date()
// 暂停」的同刻竞态写法）报 error；fastForward / runFor 推进与 resume 恢复不在禁止之列。
// pauseAt 必须在同一用例或适用收尾钩子（t.after / afterEach 等）配 resume——统一入口
// （lite-board pageClock 选项、i_pausePageClock 等 helper 内部实现）负责配对，helper 文件
// （文件内无用例注册）不在检查面。REQ-20261208-006。
import { i_testCaseScopes } from '../lib/test-case-scopes.mjs';

const f_CLOCK_METHODS = new Set(['install', 'pauseAt']);

// 私有：只遍历语法节点收集 .clock.<method>(...) 调用形状（对象链以 .clock 成员结尾，变量名不限）。
function f_walkClockCalls(node, visit) {
  if (!node?.type) return;
  if (node.type === 'CallExpression' && node.callee.type === 'MemberExpression') {
    const object = node.callee.object;
    const onClock = object.type === 'MemberExpression' && f_property(object) === 'clock'
      || object.type === 'Identifier' && object.name === 'clock';
    if (onClock) visit(node.callee.property.name, node);
  }
  for (const [key, value] of Object.entries(node)) {
    if (['parent', 'loc', 'range', 'tokens', 'comments'].includes(key)) continue;
    for (const child of Array.isArray(value) ? value : [value]) if (child?.type) f_walkClockCalls(child, visit);
  }
}

// 私有：成员表达式属性名（computed 取字面量，其余取名字或字面量值）。
function f_property(node) {
  if (!node.computed) return node.property.name ?? String(node.property.value);
  return node.property.type === 'Literal' ? String(node.property.value) : null;
}

export default {
  meta: { type: 'problem', docs: { description: '页面时钟只经统一入口安装与暂停' }, schema: [],
    messages: {
      directInstall: '页面时钟不得在用例里直接安装（clock.install）：请经统一入口（如 lite-board 的 pageClock 选项）在页面加载前安装并暂停',
      directPauseAt: '页面时钟不得在用例里直接暂停（clock.pauseAt）：请经统一入口（如 lite-board 的 pageClock 选项、i_pausePageClock）暂停，暂停时刻恒晚于安装时刻',
      missingResume: '页面时钟暂停后必须在本用例或适用收尾钩子（t.after / afterEach 等）恢复（clock.resume）——停住的时钟会泄漏给后续用例',
    } },
  create(context) {
    const cases = i_testCaseScopes(context);
    if (!cases.length) return {};
    return { 'Program:exit'() {
      for (const testCase of cases) {
        const calls = [];
        f_walkClockCalls(testCase.callback.body, (method, node) => calls.push({ method, node }));
        for (const hook of testCase.hooks) {
          const hookCall = hook;
          const callback = hookCall.arguments.findLast(argument => /Function/.test(argument.type));
          if (callback) f_walkClockCalls(callback.body, (method, node) => calls.push({ method, node, hook: true }));
        }
        for (const call of calls.filter(item => f_CLOCK_METHODS.has(item.method))) {
          context.report({ node: call.node, messageId: `direct${call.method[0].toUpperCase()}${call.method.slice(1)}` });
        }
        for (const pause of calls.filter(item => item.method === 'pauseAt')) {
          const resumed = calls.some(item => item.method === 'resume');
          if (!resumed) context.report({ node: pause.node, messageId: 'missingResume' });
        }
      }
    } };
  },
};
