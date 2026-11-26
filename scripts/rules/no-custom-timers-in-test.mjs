// 测试模拟时间统一使用 lite-timer，检查实际时钟注入、调用与替换，不按普通变量名禁用代码。
import { i_testBoundaryContext } from '../lib/test-rule-context.mjs';
import { i_testProperty } from '../lib/test-quality-analysis.mjs';

const f_TIMER = 'litenvi-node/lite-timer.mjs';
const f_PAIRS = [['setTimeout', 'clearTimeout'], ['setInterval', 'clearInterval'], ['setImmediate', 'clearImmediate']];
const f_METHODS = new Set(f_PAIRS.flat());
const f_OTHER_CLOCKS = new Map([
  ['@sinonjs/fake-timers', new Set(['createClock', 'install'])],
  ['sinon', new Set(['useFakeTimers'])],
]);

export default {
  meta: {
    type: 'problem', docs: {description: '测试模拟时间统一使用 lite-timer，禁止自制时钟、定时器替换及其他虚拟时钟'},
    schema: [{type: 'object', properties: {testDir: {type: 'string'}}, additionalProperties: false}],
    messages: {customTimers: '测试模拟时间必须使用 litenvi-node/lite-timer.mjs，不得自行实现时钟、替换定时接口或启用其他虚拟时钟'},
  },
  create(context) {
    const boundary = i_testBoundaryContext(context);
    if (!boundary) return {};
    const {api, source, report, value, global} = boundary;

    // 私有：只追踪同文件静态调用；不猜测跨文件 helper 或动态生成的对象。
    function f_calls(fn) {
      const variable = fn.type === 'FunctionDeclaration'
        ? source.getDeclaredVariables(fn).find(item => item.defs.some(def => def.type === 'FunctionName'))
        : fn.parent?.type === 'VariableDeclarator' ? api.binding(fn.parent.id) : null;
      return (variable?.references || []).flatMap(ref => {
        const call = ref.identifier.parent;
        return call.type === 'CallExpression' && call.callee === ref.identifier ? [call] : [];
      });
    }

    // 私有：从解构形参或变量模式中取出目标绑定对应的输入。
    function f_inputs(pattern, target, input, seen) {
      if (pattern === target) return f_values(input, seen);
      if (pattern.type === 'AssignmentPattern') {
        const actual = value(input);
        return f_inputs(pattern.left, target, actual.known && actual.value === undefined ? pattern.right : input, seen);
      }
      if (pattern.type === 'ObjectPattern') return pattern.properties.flatMap(property => {
        if (property.type !== 'Property') return [];
        const key = property.computed ? property.key.value : property.key.name ?? property.key.value;
        const inputs = f_fields(input, key, seen);
        return (inputs.length ? inputs : [undefined]).flatMap(value => f_inputs(property.value, target, value, seen));
      });
      return [];
    }

    // 私有：解析选项与时钟的来源；分支分别检查，绑定集合阻止递归 helper 形成死循环。
    function f_values(node, seen = new Set()) {
      if (!node) return [];
      if (node.type === 'ConditionalExpression') {
        const test = value(node.test);
        return (test.known ? [test.value ? node.consequent : node.alternate] : [node.consequent, node.alternate]).flatMap(value => f_values(value, seen));
      }
      if (node.type === 'LogicalExpression') {
        const left = value(node.left);
        const right = node.operator === '&&' ? !!left.value : node.operator === '||' ? !left.value : left.value == null;
        return (left.known ? [right ? node.right : node.left] : [node.left, node.right]).flatMap(value => f_values(value, seen));
      }
      if (node.type === 'MemberExpression') return api.symbol(node) ? [node] : f_fields(node.object, i_testProperty(node), seen);
      if (node.type !== 'Identifier') return [node];
      const variable = api.binding(node);
      if (!variable || seen.has(variable)) return [];
      const next = new Set(seen).add(variable), def = variable.defs[0];
      if (def?.type === 'ImportBinding') return [node];
      if (def?.type === 'FunctionName') return [node];
      if (def?.type === 'Variable') return f_inputs(def.node.id, def.name, def.node.init, next);
      if (def?.type === 'Parameter') {
        const fn = def.node;
        const index = fn.params.findIndex(param => param.range[0] <= def.name.range[0] && param.range[1] >= def.name.range[1]);
        return index < 0 ? [] : f_calls(fn).flatMap(call => f_inputs(fn.params[index], def.name, call.arguments[index], next));
      }
      return [];
    }

    // 私有：对象按实际覆盖顺序取属性，展开中的同名属性不会误用旧来源。
    function f_fields(node, key, seen = new Set()) {
      return f_values(node, seen).flatMap(object => {
        if (object.type !== 'ObjectExpression') return [];
        let values = [];
        for (const property of object.properties) {
          if (property.type === 'SpreadElement') {
            const spread = f_fields(property.argument, key, seen);
            if (spread.length) values = spread;
          } else if ((property.computed ? property.key.value : property.key.name ?? property.key.value) === key) {
            values = [property.value];
          }
        }
        return values;
      });
    }

    // 私有：只把可确认的函数作为定时接口，数据字段或单个同名业务方法不构成时钟。
    function f_callable(node) {
      return f_values(node).some(candidate => /Function/.test(candidate.type)
        || !!api.symbol(candidate) || candidate.type === 'Identifier' && api.binding(candidate)?.defs[0]?.type === 'FunctionName');
    }

    // 私有：接口成对出现才认定为时钟；不要求依赖变量或选项使用特定名字。
    function f_pairs(node) {
      return f_PAIRS.filter(pair => pair.every(key => f_fields(node, key).some(f_callable)));
    }

    // 私有：认可 lite 门面、其装配返回值及方法直接转发；本地函数包装仍是自制时钟。
    function f_liteClock(node) {
      const symbol = api.symbol(node);
      if (symbol?.source === f_TIMER && ['default', '*', 'liteTimer'].includes(symbol.name)) return true;
      if (node.type === 'CallExpression') {
        const callee = api.symbol(node.callee);
        if (callee?.source === f_TIMER && /(?:^|\.)t_mock$/.test(callee.name)) return true;
      }
      const pairs = f_pairs(node);
      return pairs.length > 0 && [...f_METHODS, 'now', 'Date'].every(key => {
        const values = f_fields(node, key);
        return values.every(value => {
          const method = api.symbol(value);
          return method?.source === f_TIMER && method.name.split('.').at(-1) === key;
        });
      });
    }

    // 私有：识别宿主全局或已知时钟模块及其别名，普通同名局部对象不继承身份。
    function f_host(node, seen = new Set()) {
      if (!node) return null;
      const symbol = api.symbol(node);
      if (['node:timers', f_TIMER].includes(symbol?.source)) {
        const name = symbol.name.replace(/^(?:default|\*|liteTimer)\.?/, '');
        return !name ? 'module' : name === 'Date' ? 'Date' : name === 'Date.now' ? 'method:now'
          : f_METHODS.has(name) || name === 'now' ? `method:${name}` : null;
      }
      if (node.type === 'Identifier') {
        if (['globalThis', 'global'].some(name => global(node, name))) return 'global';
        if (global(node, 'Date')) return 'Date';
        if (global(node, 'performance')) return 'performance';
        if (f_METHODS.has(node.name) && global(node, node.name)) return `method:${node.name}`;
        const variable = api.binding(node);
        if (!variable || seen.has(variable)) return null;
        const def = variable.defs[0];
        return def?.type === 'Variable' ? f_host(def.node.init, new Set(seen).add(variable)) : null;
      }
      if (node.type === 'MemberExpression') {
        const base = f_host(node.object, seen), key = i_testProperty(node);
        if (base === 'global' && ['Date', 'performance'].includes(key)) return key;
        if (['global', 'module'].includes(base) && f_METHODS.has(key)) return `method:${key}`;
        if (['Date', 'performance'].includes(base) && key === 'now') return 'method:now';
      }
      return null;
    }

    // 私有：只在已知时钟接口上判断替换，读取、恢复原引用与 lite 的直接转发不报错。
    function f_replacement(target, key, replacement, host = f_host(target)) {
      const timer = ['global', 'module'].includes(host) && f_METHODS.has(key);
      const date = host === 'global' && key === 'Date';
      const now = ['Date', 'performance', 'module'].includes(host) && key === 'now';
      if (!timer && !date && !now) return false;
      const symbol = api.symbol(replacement);
      if (symbol?.source === f_TIMER && symbol.name.split('.').at(-1) === key) return false;
      const original = f_host(replacement);
      return !(date && original === 'Date' || !date && original === `method:${key}`);
    }

    // 私有：判断整体时钟与嵌套依赖，防递归对象；不把只有名称相同的数据当作定时接口。
    function f_customClock(node, seen = new Set()) {
      return f_values(node).some(clock => {
        if (seen.has(clock) || f_liteClock(clock)) return false;
        const symbol = api.symbol(clock);
        if (symbol?.source === 'node:timers' && ['default', '*'].includes(symbol.name)) return true;
        if (f_pairs(clock).length) return true;
        if (clock.type !== 'ObjectExpression') return false;
        const next = new Set(seen).add(clock);
        const keys = clock.properties.filter(property => property.type === 'Property')
          .map(property => property.computed ? property.key.value : property.key.name ?? property.key.value);
        return keys.some(key => f_fields(clock, key).some(child => f_customClock(child, next)))
          || clock.properties.some(property => property.type === 'SpreadElement' && f_customClock(property.argument, next));
      });
    }

    // 私有：已知模拟框架按真实导入来源识别，普通同名方法不在此列。
    function f_otherClock(callee) {
      if (!callee) return false;
      if (f_OTHER_CLOCKS.get(callee.source)?.has(callee.name.split('.').at(-1))) return true;
      return ['node:test', 'node:test-context'].includes(callee.source)
        && /(?:^|\.)mock\.timers\.enable$/.test(callee.name);
    }

    // 私有：依赖注入只在外部调用检查；本地 helper 在实际使用时检查，空操作和观测不算注入。
    function f_injection(node, callee) {
      if (!callee || ['node:assert', 'node:assert/strict', 'node:console', 'node:test', 'node:test-context', '@playwright/test'].includes(callee.source)) return false;
      if (callee.source === 'node:util' && /(?:^|\.)inspect$/.test(callee.name)) return false;
      return node.arguments.some(argument => f_customClock(argument));
    }

    // 私有：Object/Reflect 与 Node mock 的接口替换同样检查，保留词法绑定与参数来源。
    function f_mutatingCall(node, callee) {
      const method = i_testProperty(node.callee);
      const object = node.callee.type === 'MemberExpression' ? node.callee.object : null;
      if (['node:test', 'node:test-context'].includes(callee?.source) && /(?:^|\.)mock\.method$/.test(callee.name)) {
        return node.arguments.length >= 3 && f_replacement(node.arguments[0], value(node.arguments[1]).value, node.arguments[2]);
      }
      if (global(object, 'Reflect') && method === 'set') return f_replacement(node.arguments[0], value(node.arguments[1]).value, node.arguments[2]);
      if (!global(object, 'Object')) return false;
      if (method === 'defineProperty') return f_fields(node.arguments[2], 'value')
        .some(replacement => f_replacement(node.arguments[0], value(node.arguments[1]).value, replacement));
      if (!['assign', 'defineProperties'].includes(method)) return false;
      return node.arguments.slice(1).some(argument => f_values(argument).some(options => options.type === 'ObjectExpression'
        && options.properties.some(property => property.type === 'Property' && (
          method === 'assign' ? [property.value] : f_fields(property.value, 'value')
        ).some(replacement => f_replacement(node.arguments[0], property.computed ? property.key.value : property.key.name ?? property.key.value, replacement)))));
    }

    // 私有：实际调用自制时钟的定时方法才报告，支持成员别名和解构后调用。
    function f_customTimerCall(node) {
      if (node.type === 'MemberExpression') return f_METHODS.has(i_testProperty(node)) && f_customClock(node.object);
      if (node.type !== 'Identifier') return false;
      const def = api.binding(node)?.defs[0];
      if (def?.type !== 'Variable') return false;
      if (def.node.id.type === 'Identifier') return def.node.init?.type === 'MemberExpression' && f_customTimerCall(def.node.init);
      if (def.node.id.type !== 'ObjectPattern') return false;
      const property = def.node.id.properties.find(property => property.value === def.name);
      return property && f_METHODS.has(property.key.name ?? property.key.value) && f_customClock(def.node.init);
    }

    return {
      AssignmentExpression(node) {
        if (node.left.type === 'MemberExpression' && f_replacement(node.left.object, i_testProperty(node.left), node.right)) report(node, 'customTimers');
        if (node.left.type === 'Identifier' && global(node.left, node.left.name)
          && f_replacement(null, node.left.name, node.right, 'global')) report(node, 'customTimers');
      },
      CallExpression(node) {
        api.runner(node);
        const callee = api.symbol(node.callee);
        if (f_otherClock(callee) || f_mutatingCall(node, callee) || f_injection(node, callee) || f_customTimerCall(node.callee)) report(node, 'customTimers');
      },
      NewExpression(node) {
        if (f_injection(node, api.symbol(node.callee))) report(node, 'customTimers');
      },
    };
  },
};
