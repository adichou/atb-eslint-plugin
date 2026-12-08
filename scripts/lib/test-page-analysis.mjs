// 按真实浏览器创建链识别页面和定位器，普通同名对象不冒认页面 API。
import { i_testProperty } from './test-quality-analysis.mjs';

export function i_testPageAnalysis(source, api) {
  const pages = new Set();
  const page = (node, seen = new Set()) => {
    if (!node) return false;
    if (node.type === 'AwaitExpression') return page(node.argument, seen);
    if (node.type === 'ChainExpression') return page(node.expression, seen);
    if (node.type === 'Identifier') {
      const variable = api.binding(node);
      if (pages.has(variable)) return true;
      if (!variable || seen.has(variable)) return false;
      const def = variable.defs[0];
      // 解构形态：const { page } = await liteBrowser.t_open(...)——成员名即契约，与 f.page
      // 成员同一口径；改名的 page 键（{ page: board }）同样算页面句柄，其余键不受影响。
      if (def?.type === 'Variable' && def.node.id.type === 'ObjectPattern') {
        const property = def.node.id.properties.find(item => item.type !== 'RestElement' && !item.computed
          && (item.key?.name || item.key?.value) === 'page' && item.value?.type === 'Identifier'
          && item.value.name === variable.identifiers[0]?.name);
        if (property) return true;
      }
      // 形参传播：实参是页面句柄时，helper 的页面形参同为页面句柄（与 node:test 上下文形参
      // 的归因同一机制，沿实际调用点核对实参）；只认具名函数声明的形参，匿名箭头留静态边界。
      if (def?.type === 'Parameter' && /^(?:FunctionDeclaration|FunctionExpression)$/.test(def.node.type) && def.node.id) {
        const index = def.node.params.indexOf(def.name);
        const callable = source.getDeclaredVariables(def.node).find(item => item.defs.some(definition => definition.type === 'FunctionName'));
        for (const reference of callable?.references || []) {
          const call = reference.identifier.parent;
          if (call.type === 'CallExpression' && call.callee === reference.identifier
            && page(call.arguments[index], new Set(seen).add(variable))) return true;
        }
        return false;
      }
      return page(def?.node?.init, new Set(seen).add(variable));
    }
    // 句柄成员契约：夹具对象上的 page 成员（如 lite-board 夹具的 f.page）与用例参数解构
    // 同为页面句柄（成员名即契约，不依赖夹具变量名）；跨模块 helper 返回值不可静态追踪，
    // 按成员名认定是该形态下唯一可靠来源。
    if (node.type === 'MemberExpression') return i_testProperty(node) === 'page';
    if (node.type === 'CallExpression' && node.callee.type === 'MemberExpression') {
      const method = i_testProperty(node.callee), object = api.symbol(node.callee.object);
      // lite-browser 门面的页面创建入口：page 为改名过渡保留的旧名，t_page 直接返回页面，
      // t_context 返回上下文（继续接 newPage 链）；来源确认后按方法名契约识别。
      if (['page', 't_page', 't_context'].includes(method) && object?.source === 'litenvi-node/lite-browser.mjs') return true;
      if (['launch', 'newContext', 'newPage', 'locator', 'getByRole', 'getByText', 'getByTestId'].includes(method)) return object && ['playwright', '@playwright/test'].includes(object.source) || page(node.callee.object, seen);
    }
    return false;
  };
  const register = node => {
    const registration = api.runner(node), callback = registration?.callback;
    if (registration?.kind === 'test' && callback?.params[0]?.type === 'ObjectPattern') {
      for (const property of callback.params[0].properties) if (property.key?.name === 'page') pages.add(source.getScope(callback).set.get(property.value.name));
    }
    return registration;
  };
  const inEvaluate = node => {
    for (let parent = node.parent; parent; parent = parent.parent) if (parent.type === 'CallExpression' && i_testProperty(parent.callee) === 'evaluate' && page(parent.callee.object)) return true;
    return false;
  };
  return { page, register, inEvaluate };
}
