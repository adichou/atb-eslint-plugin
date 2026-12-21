// 页面用例点击后必须有结果断言（REQ-20261217-003）：测试文件里经真实页面句柄发出的
// 点击类页面操作（click、dblclick、tap、check、uncheck、setChecked、fill、selectOption
// 八种），同一用例回调内点击之后必须存在实际断言（node:assert 系方法或 @playwright/test
// 的 expect 链，识别口径与 no-invalid-test-assertions 一致）；点击之前的断言不算覆盖，
// 中间点击由其后的断言一并覆盖，只有其后再无任何断言的点击报告。helper 函数体内的点击
// 沿本文件实际调用点归属调用它的用例，以调用点位置为覆盖基准，被多个用例调用时逐个判定；
// 未被任何用例调用的 helper 不检查。钩子里的点击、page.evaluate 回调内的 DOM 合成点击
// （归 no-fake-page-interactions-in-test 管）、非页面句柄上的同名方法与 hover 等清单外
// 页面操作不检查。本规则只核对「点击之后有没有断言」这一事实：点击真假（合成、force）
// 归 no-fake-page-interactions-in-test，断言质量（缺失、非空诊断、恒真）归
// no-invalid-test-assertions，点击后即使是恒真断言本规则也放行。
import { i_testRuleContext } from '../lib/test-rule-context.mjs';
import { i_testPageAnalysis } from '../lib/test-page-analysis.mjs';
import { i_testProperty, i_walkTestNodes } from '../lib/test-quality-analysis.mjs';

const f_CLICK_METHODS = new Set(['click', 'dblclick', 'tap', 'check', 'uncheck', 'setChecked', 'fill', 'selectOption']);
const f_IS_FUNCTION = /^(?:FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/;

export default {
  meta: { type: 'problem', docs: { description: '页面用例点击后必须有结果断言' }, schema: [], messages: {
    unassertedPageClick: '{{description}} 点击后缺少结果断言：同一用例内点击之后应有实际断言（node:assert 系方法或 expect 链）核对点击带来的结果，点击之前的断言不算覆盖',
  } },
  create(context) {
    const { source, api, report } = i_testRuleContext(context), pages = i_testPageAnalysis(source, api);
    const owners = new Map(), clicks = [], declarators = [], assertionCache = new Map();
    // 私有：向上找节点归属——注册回调优先（用例受检，钩子/套件范围外）；匿名嵌套函数
    //（箭头与匿名函数表达式）沿外层继续归属用例；具名函数是用例外层 helper，停住按
    // 本文件调用点归因；其余为模块级，不归属任何用例。
    const enclosing = node => {
      for (let at = node.parent; at; at = at.parent) {
        if (!f_IS_FUNCTION.test(at.type)) continue;
        const registration = owners.get(at);
        if (registration) return registration.kind === 'test' ? { kind: 'test', test: registration } : { kind: 'other' };
        if (!at.id) continue;
        return { kind: 'helper', fn: at };
      }
      return { kind: 'module' };
    };
    // 私有：helper 的本文件调用点——函数声明沿函数名绑定，const 具名函数表达式沿声明变量
    //（具名函数表达式的自引用名也一并收集）。
    const callSites = fn => {
      const variables = source.getDeclaredVariables(fn).filter(variable => variable.defs.some(def => def.type === 'FunctionName'));
      const declarator = declarators.find(item => item.init === fn);
      if (declarator) {
        const variable = api.binding(declarator.id);
        if (variable && !variables.includes(variable)) variables.push(variable);
      }
      const sites = [];
      for (const variable of variables) for (const reference of variable.references) {
        const call = reference.identifier.parent;
        if (call?.type === 'CallExpression' && call.callee === reference.identifier) sites.push(call);
      }
      return sites;
    };
    // 私有：helper 内点击沿实际调用点归因到用例（helper 链穿透，递归防环）；调用点不在
    // 任何用例内（钩子、套件、模块级）时不归属，与未被调用的 helper 同一放行口径。
    const attribute = (fn, visited) => {
      if (visited.has(fn)) return [];
      visited.add(fn);
      const attributions = [];
      for (const site of callSites(fn)) {
        const owner = enclosing(site);
        if (owner.kind === 'test') attributions.push({ test: owner.test, position: site.range[0] });
        else if (owner.kind === 'helper') attributions.push(...attribute(owner.fn, visited));
      }
      return attributions;
    };
    // 私有：用例回调内的直接断言（i_walkTestNodes 不进嵌套函数，与「只认可本例直接断言」
    // 口径一致），按出现顺序收集，供「点击之后是否有断言」按源码位置判定。
    const assertionsOf = test => {
      const cached = assertionCache.get(test);
      if (cached) return cached;
      const found = [];
      i_walkTestNodes(test.callback.body, node => {
        if (node.type === 'CallExpression' && api.assertion(node)) found.push(node);
        return false;
      });
      assertionCache.set(test, found);
      return found;
    };
    const covered = (test, position) => assertionsOf(test).some(node => node.range[0] > position);
    return {
      CallExpression(node) {
        pages.register(node);
        const registration = api.runner(node);
        if (registration?.callback) owners.set(registration.callback, registration);
        const callee = node.callee, target = callee.type === 'MemberExpression' ? callee.object : null;
        // 点击类页面操作按真实页面句柄认定（与 no-fake-page-interactions-in-test 同口径）；
        // page.evaluate 回调内的合成 DOM 点击归该规则管，本规则不取。
        if (f_CLICK_METHODS.has(i_testProperty(callee)) && pages.page(target) && !pages.inEvaluate(node)) clicks.push(node);
      },
      VariableDeclarator(node) {
        if (node.id.type === 'Identifier' && f_IS_FUNCTION.test(node.init?.type || '')) declarators.push(node);
      },
      'Program:exit'() {
        for (const click of clicks) {
          const owner = enclosing(click);
          const attributions = owner.kind === 'test' ? [{ test: owner.test, position: click.range[0] }]
            : owner.kind === 'helper' ? attribute(owner.fn, new Set()) : [];
          if (attributions.some(item => !covered(item.test, item.position))) {
            report(click, 'unassertedPageClick', { description: source.getText(click) });
          }
        }
      },
    };
  },
};
