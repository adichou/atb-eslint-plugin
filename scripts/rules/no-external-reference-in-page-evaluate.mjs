// page.evaluate 等页面回调只运行浏览器代码：判「名字来源」，不判「行为性质」。
// 回调里只允许：浏览器内置全局、回调自己声明的参数与局部变量（含回调内定义的函数）、
// 已登记的观察接口（litenvi-node lite 门面的 t_ 观察面）。出现其他名字即报——包括被测页面的
// 内部名字（在 Node 里查无定义、靠页面全局碰巧存在的 state 等）、测试文件导入的辅助模块与
// 外层变量（它们不会被序列化进页面）、借 window 访问页面内部属性，以及 navigator.clipboard
//（读写都报，剪贴板统一经 lite-browser 门面）。合成点击、evaluate 内发请求等「行为的性质」
// 由 no-fake-page-interactions-in-test 负责，与本规则互补、互不替代。
// 字符串形式或无回调的 evaluate 不在本规则范围（不解析字符串里的代码）。
import globals from 'globals';
import { i_testBoundaryContext } from '../lib/test-rule-context.mjs';
import { i_testPageAnalysis } from '../lib/test-page-analysis.mjs';
import { i_testProperty, i_walkTestNodes } from '../lib/test-quality-analysis.mjs';
import { i_isObservationSource, i_isPagePublishedGlobal } from '../lib/readonly-observations.mjs';

// 浏览器世界：浏览器内置 + 语言内置（与工厂浏览器目录的全局同一口径）。
const f_BROWSER_GLOBALS = new Set(Object.keys({ ...globals.browser, ...globals.es2025 }));
const f_EVALUATE_METHODS = new Set(['evaluate', 'evaluateHandle', '$eval', '$$eval']);
const f_FUNCTION = /^(?:ArrowFunctionExpression|FunctionExpression)$/;

export default {
  meta: { type: 'problem', docs: { description: '禁止页面回调引用浏览器之外的名字：页面内部名字、测试侧导入与外层变量、window 页面属性与 navigator.clipboard' }, schema: [], messages: {
    unknownName: '「{{name}}」在浏览器页面里不存在：page.evaluate 回调只运行浏览器代码，只能用浏览器内置全局、回调自己的参数和局部变量，或经 evaluate 参数传入的数据',
    outerName: '「{{name}}」来自测试文件的导入或外层作用域，页面回调执行时它在浏览器里并不存在：改为经 evaluate 参数传入，或改用页面真实渲染的内容（文本、属性、可见状态）断言',
    windowProperty: 'window.{{name}} 不是浏览器自身属性：页面挂到 window 上的内部对象不能从回调访问，应改用页面真实入口或经参数传入',
    clipboardFacade: '页面回调里不能使用 navigator.clipboard（读和写都不行）：剪贴板应经 litenvi-node/lite-browser.mjs 门面装配，测试经它的观察接口读取写入记录',
  } },
  create(context) {
    const state = i_testBoundaryContext(context);
    if (!state) return {};
    const { source, api, report } = state;
    const pages = i_testPageAnalysis(source, api);
    const reported = new WeakSet();
    const once = (node, messageId, data) => {
      if (reported.has(node)) return;
      reported.add(node);
      report(node, messageId, data);
    };
    const globalName = node => {
      const binding = api.binding(node);
      return !binding || !binding.defs.length;
    };
    const observation = node => {
      const symbol = api.symbol(node);
      return Boolean(symbol && i_isObservationSource(symbol.source, symbol.name));
    };
    return {
      CallExpression(node) {
        pages.register(node);
        const method = i_testProperty(node.callee);
        if (!f_EVALUATE_METHODS.has(method) || !pages.page(node.callee.object)) return;
        const callback = node.arguments.find(argument => f_FUNCTION.test(argument.type));
        if (!callback) return;
        // 回调内声明的全部绑定（参数、let/const、函数声明、catch 参数）都算本地名字；
        // 声明处的绑定名标识符本身不是引用，记入定义节点集合放行。
        const declared = new Set(), definitionNodes = new WeakSet();
        i_walkTestNodes(callback, item => {
          for (const variable of source.getDeclaredVariables(item)) {
            declared.add(variable);
            for (const def of variable.defs) if (def.name) definitionNodes.add(def.name);
          }
          return false;
        }, true);
        i_walkTestNodes(callback, item => {
          if (item.type === 'Identifier') {
            const parent = item.parent;
            // 非计算属性名不是引用；标签不是名字引用。
            if (parent.type === 'MemberExpression' && parent.property === item && !parent.computed) return;
            if (parent.type === 'Property' && parent.key === item && !parent.computed && !parent.shorthand) return;
            if (parent.type === 'LabeledStatement' && parent.label === item) return;
            if (/^(?:Break|Continue)Statement$/.test(parent.type) && parent.label === item) return;
            if (definitionNodes.has(item)) return;
            const variable = api.binding(item);
            if (variable && declared.has(variable)) return;
            if (globalName(item)) {
              if (!f_BROWSER_GLOBALS.has(item.name)) once(item, 'unknownName', { name: item.name });
              return;
            }
            if (!observation(item)) once(item, 'outerName', { name: item.name });
            return;
          }
          if (item.type !== 'MemberExpression') return;
          const object = item.object;
          // window.<名字> 只放行浏览器自身属性与登记的页面只读诊断出口；页面挂上去的对象一律报告。
          if (object.type === 'Identifier' && object.name === 'window' && globalName(object)) {
            const key = item.computed && item.property.type === 'Literal' ? String(item.property.value) : i_testProperty(item);
            if (key === null || !f_BROWSER_GLOBALS.has(key) && !i_isPagePublishedGlobal(key)) once(item, 'windowProperty', { name: key === null ? '动态属性' : key });
            return;
          }
          // navigator.clipboard 出现即报（根成员与深层链同一处）；间接别名在根成员处报告。
          const clipboardRoot = object.type === 'Identifier' && object.name === 'navigator' && globalName(object) && i_testProperty(item) === 'clipboard' ? item
            : object.type === 'MemberExpression' && object.object.type === 'Identifier' && object.object.name === 'navigator'
              && globalName(object.object) && i_testProperty(object) === 'clipboard' ? object : null;
          if (clipboardRoot) once(clipboardRoot, 'clipboardFacade');
        }, true);
      },
    };
  },
};
