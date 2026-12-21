// 禁止固定睡眠猜测完成与测试目录的真实定时器调用；保留明确的超时竞赛和可控时钟
//（Node 一侧 lite-timer、页面一侧经统一入口的 page.clock——后者由 no-direct-page-clock-in-test
// 单独约束安装与暂停，本规则不再重复检查页面时钟形状）。
import path from 'node:path';
import { i_projectRootOf } from '../lib/attributions.mjs';
import { i_testRuleContext } from '../lib/test-rule-context.mjs';
import { i_testPageAnalysis } from '../lib/test-page-analysis.mjs';
import { i_testProperty, i_walkTestNodes } from '../lib/test-quality-analysis.mjs';
import { i_citedContext } from '../lib/references.mjs';

const f_TIMER = 'litenvi-node/lite-timer.mjs';
const f_REAL_TIMERS = new Set(['setTimeout', 'setInterval', 'setImmediate']);

export default {
  meta: { type: 'problem', docs: { description: '禁止页面固定等待、单纯定时 Promise 睡眠与真实定时器调用' },
    schema: [{ type: 'object', properties: { fixedSleepAllowedFiles: { type: 'array', items: { type: 'string' }, default: [] }, referencesDir: { type: 'string', minLength: 1 } }, additionalProperties: false }],
    messages: {
      // 文案末尾 {{citation}} 引用参考文档出处（REQ-20261215-005 SPEC-04，lib/references.mjs 注入）。
      fixedSleep: '固定睡眠猜测异步完成；请等待可观察信号或使用可控时钟 {{citation}}',
      realTimer: '测试不得直接使用真实定时器（setTimeout/setInterval/setImmediate）：可控等待请用 litenvi-node/lite-timer（Node 侧）或经统一入口的页面时钟 page.clock（界面侧） {{citation}}',
    } },
  create(rawContext) {
    const context = i_citedContext(rawContext, 'test-writing.md', '测试设计原则');
    const { source, api, global, report } = i_testRuleContext(context), pages = i_testPageAnalysis(source, api);
    const root = i_projectRootOf(context.filename);
    const allowedFiles = (context.options[0]?.fixedSleepAllowedFiles || []).map(item => path.resolve(root || '.', item));
    const fileAllowed = allowedFiles.includes(path.resolve(context.filename));
    // 私有：调用是否在 new Promise 执行器函数体内（该形态由下方执行器逻辑按睡眠/竞赛区分，不重复报告）。
    const f_inPromiseExecutor = node => {
      for (let parent = node.parent; parent; parent = parent.parent) {
        if (/Function/.test(parent.type)) {
          const owner = parent.parent;
          return owner?.type === 'NewExpression' && global(owner.callee, 'Promise') && owner.arguments[0] === parent;
        }
        if (parent.type === 'Program') return false;
      }
      return false;
    };
    return {
      CallExpression(node) {
        pages.register(node);
        if (i_testProperty(node.callee) === 'waitForTimeout' && pages.page(node.callee.object)) { report(node, 'fixedSleep'); return; }
        if (fileAllowed || f_inPromiseExecutor(node)) return;
        // 真实定时器调用：裸名全局、globalThis/global 成员或 node:timers 导入（按导入名判断，别名
        // 不放行）；lite-timer 导入的同名绑定与其他模块的同名导入不受限。
        const binding = api.binding(node.callee.type === 'Identifier' ? node.callee : node.callee.property);
        const def = binding?.defs[0];
        if (def?.type === 'ImportBinding') {
          const source = String(def.parent.source.value);
          if (source === f_TIMER) return;
          // 导入名按声明里的 specifier 取（别名导入按原导入名判断，不按本地名放行）
          const spec = def.parent.specifiers?.find(item => (item.local?.name ?? item.local) === node.callee.name);
          const imported = spec?.type === 'ImportSpecifier' ? (spec.imported.name ?? spec.imported.value) : 'default';
          if (source.replace(/^node:/, '') === 'timers' && f_REAL_TIMERS.has(imported)) report(node, 'realTimer');
          return;
        }
        const name = node.callee.type === 'Identifier' ? node.callee.name : i_testProperty(node.callee);
        if (!f_REAL_TIMERS.has(name)) return;
        const object = node.callee.type === 'MemberExpression' ? node.callee.object : null;
        const bareGlobal = node.callee.type === 'Identifier' && !binding?.defs.length;
        const hostMember = object && (global(object, 'globalThis') || global(object, 'global'));
        if (bareGlobal || hostMember) report(node, 'realTimer');
      },
      NewExpression(node) {
        if (!global(node.callee, 'Promise')) return;
        const executor = node.arguments[0];
        if (!executor?.params?.[0]) return;
        const resolve = source.getScope(executor).set.get(executor.params[0].name);
        i_walkTestNodes(executor.body, child => {
          if (child.type !== 'CallExpression') return false;
          const timer = api.symbol(child.callee);
          const timeout = global(child.callee, 'setTimeout') || timer?.source === 'node:timers' && timer.name.endsWith('setTimeout') || i_testProperty(child.callee) === 'setTimeout' && global(child.callee.object, 'globalThis');
          if (!timeout) return false;
          const list = node.parent;
          if (list?.type === 'ArrayExpression' && list.parent?.type === 'CallExpression' && i_testProperty(list.parent.callee) === 'race' && global(list.parent.callee.object, 'Promise')) return false;
          const callback = child.arguments[0];
          const wakes = api.binding(callback) === resolve || /^(?:ArrowFunctionExpression|FunctionExpression)$/.test(callback?.type) && i_walkTestNodes(callback.body, call => call.type === 'CallExpression' && api.binding(call.callee) === resolve);
          if (wakes && !(callback?.body?.type === 'BlockStatement' && callback.body.body.length > 1)) { report(node, 'fixedSleep'); return true; }
          return false;
        });
      },
    };
  },
};
