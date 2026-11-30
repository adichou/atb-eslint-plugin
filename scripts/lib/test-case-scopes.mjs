// 用例身份与生命周期归属：以真实测试 API 绑定建图，不以文件共享证据代替用例证据。
import { i_testApiAnalysis } from './test-quality-analysis.mjs';

// 私有：只遍历语法节点，保留每个注册调用的父作用域。
function f_walk(node, visit) {
  if (!node?.type) return;
  visit(node);
  for (const [key, value] of Object.entries(node)) {
    if (['parent', 'loc', 'range', 'tokens', 'comments'].includes(key)) continue;
    for (const child of Array.isArray(value) ? value : [value]) if (child?.type) f_walk(child, visit);
  }
}

// 内部：每个用例仅继承祖先套件和自己的 hook；兄弟套件、兄弟用例不提供证据。
export function i_testCaseScopes(context) {
  const api = i_testApiAnalysis(context.sourceCode, context.filename);
  const registrations = [], owners = new Map();
  f_walk(context.sourceCode.ast, node => {
    if (node.type !== 'CallExpression') return;
    let registration = api.runner(node);
    const custom = context.options[0]?.testRunnerSource;
    const identity = custom && api.symbol(node.callee);
    if (!registration && custom && identity?.source === custom) {
      const name = identity.name.split('.').findLast(part => ['test', 'it', 'describe', 'suite', 'before', 'after', 'beforeEach', 'afterEach'].includes(part)) || 'test';
      registration = { name, kind: ['describe', 'suite'].includes(name) ? 'suite' : ['before', 'after', 'beforeEach', 'afterEach'].includes(name) ? 'hook' : 'test', callback: node.arguments.findLast(arg => /FunctionExpression$/.test(arg.type)) };
    }
    if (!registration) return;
    const item = { ...registration, node };
    registrations.push(item);
    if (item.callback) owners.set(item.callback, item);
  });
  const parents = node => {
    const result = [];
    for (let at = node.parent; at; at = at.parent) if (owners.has(at)) result.push(owners.get(at));
    return result;
  };
  return registrations.filter(item => item.kind === 'test' && item.callback).map(item => {
    const ancestors = parents(item.node);
    const scopes = new Set([item, ...ancestors]);
    const hooks = registrations.filter(hook => hook.kind === 'hook' && (!parents(hook.node).length || scopes.has(parents(hook.node)[0])));
    return { ...item, suites: new Set(ancestors.filter(parent => ['suite', 'test'].includes(parent.kind)).map(parent => parent.node)),
      hooks: new Set(hooks.map(hook => hook.node)),
      container: registrations.some(child => child.kind === 'test' && parents(child.node).includes(item)),
    };
  });
}
