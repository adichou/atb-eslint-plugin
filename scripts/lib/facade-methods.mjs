// 追踪公开入口的函数成员定义位置；仅静态分析源码，不执行工厂或推断动态类型。
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { i_entryFacesOf, i_minimatch, i_projectRootOf } from './attributions.mjs';

// 私有：遍历语法子节点，跳过解析器元数据及循环 parent 引用。
function f_children(node) {
  return Object.entries(node).filter(([key]) => !['parent', 'loc', 'range', 'tokens', 'comments'].includes(key))
    .flatMap(([, value]) => Array.isArray(value) ? value : [value]).filter((value) => value && typeof value.type === 'string');
}

// 私有：解构绑定保留静态属性路径；动态键和 rest 只记录遮蔽，不推断其内容。
function f_bindPattern(pattern, value, declare) {
  if (pattern.type === 'Identifier') declare(pattern.name, value);
  else if (pattern.type === 'AssignmentPattern') f_bindPattern(pattern.left, value, declare);
  else if (pattern.type === 'RestElement') f_bindPattern(pattern.argument, { kind: 'unknown' }, declare);
  else if (pattern.type === 'ObjectPattern') for (const prop of pattern.properties) {
    if (prop.type === 'RestElement') f_bindPattern(prop, { kind: 'unknown' }, declare);
    else {
      const key = prop.computed ? prop.key.value : prop.key.name ?? prop.key.value;
      f_bindPattern(prop.value, key === undefined ? { kind: 'unknown' } : { kind: 'property', base: value, key }, declare);
    }
  }
}

// 内部：在公开入口报告流入公开面的函数成员，跨文件只读取同包的静态依赖。

export function i_checkFacadeMethods(context, program, filename) {
  const root = i_projectRootOf(filename);
  if (!root) return;
  const faces = i_entryFacesOf(root);
  const onFace = (file) => faces.importFaces.has(file) || faces.patterns.some((pattern) => i_minimatch(path.relative(root, file).split(path.sep).join('/'), pattern));
  if (!onFace(filename)) return;
  const modules = new Map();
  const reported = new Set();
  const parser = context.languageOptions.parser;
  const index = (file, ast) => {
    const module = { file, ast, parents: new WeakMap(), declarations: new WeakMap(), exports: new Map() };
    modules.set(file, module);
    const walk = (node, scope) => {
      if (['Program', 'BlockStatement', 'FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'].includes(node.type)) {
        module.declarations.set(node, new Map());
        scope = node;
        if (node.params) node.params.forEach((param, index) => f_bindPattern(param, { kind: 'parameter', index, fn: node }, (name, value) => module.declarations.get(scope).set(name, value)));
      }
      const declare = (name, value, at = scope) => module.declarations.get(at)?.set(name, value);
      if (node.type === 'FunctionDeclaration' && node.id) {
        let outer = module.parents.get(node);
        while (outer && !module.declarations.has(outer)) outer = module.parents.get(outer);
        declare(node.id.name, { node, module }, outer);
      }
      if (node.type === 'VariableDeclaration') for (const decl of node.declarations) {
        f_bindPattern(decl.id, node.kind === 'const' ? { node: decl.init, module } : { kind: 'unknown' }, declare);
      }
      if (node.type === 'ImportDeclaration') for (const spec of node.specifiers) declare(spec.local.name, { kind: 'import', source: node.source.value, name: spec.type === 'ImportNamespaceSpecifier' ? '*' : spec.type === 'ImportDefaultSpecifier' ? 'default' : spec.imported.name, module });
      if (node.type === 'ExportNamedDeclaration') {
        const decl = node.declaration;
        if (decl?.id) module.exports.set(decl.id.name, { node: decl, module });
        if (decl?.type === 'VariableDeclaration') for (const item of decl.declarations) f_bindPattern(item.id, { node: item.init, module }, (name, value) => module.exports.set(name, value));
        for (const spec of node.specifiers) module.exports.set(spec.exported.name ?? spec.exported.value, node.source
          ? { kind: 'import', source: node.source.value, name: spec.type === 'ExportNamespaceSpecifier' ? '*' : spec.local.name, module }
          : { node: spec.local, module });
      }
      if (node.type === 'ExportDefaultDeclaration') module.exports.set('default', { node: node.declaration, module });
      for (const child of f_children(node)) { module.parents.set(child, node); walk(child, scope); }
    };
    walk(ast, ast);
    // CommonJS 只识别顶层、未被局部绑定遮蔽的 exports/module.exports 静态赋值。
    const globals = module.declarations.get(ast);
    for (const stmt of ast.body) {
      const expr = stmt.type === 'ExpressionStatement' ? stmt.expression : null;
      if (expr?.type !== 'AssignmentExpression' || expr.operator !== '=') continue;
      const left = expr.left;
      if (left.type !== 'MemberExpression') continue;
      const key = left.computed ? left.property.value : left.property.name;
      const isModule = (node) => node?.type === 'MemberExpression' && node.object.name === 'module'
        && !globals.has('module') && (node.computed ? node.property.value : node.property.name) === 'exports';
      if (isModule(left)) module.exports.set('default', { node: expr.right, module });
      else if (left.object.name === 'exports' && !globals.has('exports') || isModule(left.object)) {
        if (typeof key === 'string') module.exports.set(key, { node: expr.right, module });
      }
    }
    return module;
  };
  const current = index(filename, program);
  const lookup = (module, node, name) => {
    for (let at = node; at; at = module.parents.get(at)) {
      const binding = module.declarations.get(at)?.get(name);
      if (binding) return binding;
    }
    return null;
  };
  const load = (module, source) => {
    if (!source.startsWith('.')) return null;
    let target = path.resolve(path.dirname(module.file), source);
    try { target = fs.realpathSync(target); }
    catch { return null; }
    if (i_projectRootOf(target) !== root) return null;
    if (modules.has(target)) return modules.get(target);
    try {
      const text = fs.readFileSync(target, 'utf8');
      const options = { ecmaVersion: 'latest', sourceType: 'module', loc: true, range: true };
      const ast = parser.parseForESLint ? parser.parseForESLint(text, options).ast : parser.parse(text, options);
      return index(target, ast);
    } catch { return null; } // 无法静态解析的依赖不猜测其返回类型，语法/加载错误由原有规则负责。
  };
  const resolve = (binding, seen, anchor, argumentsByFunction) => {
    if (!binding || binding.kind === 'unknown') return [];
    if (binding.kind === 'parameter') return argumentsByFunction.get(binding.fn)?.[binding.index] ?? [];
    if (binding.kind === 'property') return resolve(binding.base, seen, anchor, argumentsByFunction).flatMap((value) => value.kind === 'namespace'
      ? resolve(value.module.exports.get(binding.key), seen, anchor, argumentsByFunction) : value.kind === 'object' ? value.members.get(binding.key) ?? [] : []);
    if (binding.kind === 'import') {
      const target = load(binding.module, binding.source);
      if (!target) return [];
      if (binding.name === '*') return [{ kind: 'namespace', module: target }];
      const exported = target.exports.get(binding.name);
      if (!exported || seen.has(exported)) return [];
      return resolve(exported, new Set([...seen, exported]), anchor, argumentsByFunction);
    }
    return evaluate(binding.node, binding.module, seen, anchor, argumentsByFunction);
  };
  const returns = (fn, args, seen, anchor) => {
    const bindings = new Map(fn.bindings);
    bindings.set(fn.node, args);
    if (fn.node.body.type !== 'BlockStatement') return evaluate(fn.node.body, fn.module, seen, anchor, bindings);
    const values = [];
    const walk = (node) => {
      if (node.type === 'ReturnStatement') values.push(...evaluate(node.argument, fn.module, seen, anchor, bindings));
      else if (!['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'].includes(node.type)) f_children(node).forEach(walk);
    };
    walk(fn.node.body);
    return values;
  };
  const evaluate = (node, module, seen = new Set(), anchor = null, bindings = new Map()) => {
    if (!node || seen.has(node)) return [];
    seen = new Set([...seen, node]);
    if (module === current) anchor = node;
    if (['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'].includes(node.type)) return [{ kind: 'function', node, module, bindings, anchor }];
    if (node.type === 'Identifier') return resolve(lookup(module, node, node.name), seen, anchor, bindings);
    if (node.type === 'ConditionalExpression') return [...evaluate(node.consequent, module, seen, anchor, bindings), ...evaluate(node.alternate, module, seen, anchor, bindings)];
    if (node.type === 'LogicalExpression') return [...evaluate(node.left, module, seen, anchor, bindings), ...evaluate(node.right, module, seen, anchor, bindings)];
    if (node.type === 'AwaitExpression') return evaluate(node.argument, module, seen, anchor, bindings);
    if (node.type === 'MemberExpression') {
      const key = node.computed ? node.property.value : node.property.name;
      return evaluate(node.object, module, seen, anchor, bindings).flatMap((value) => value.kind === 'namespace'
        ? resolve(value.module.exports.get(key), seen, anchor, bindings) : value.kind === 'object' ? value.members.get(key) ?? [] : []);
    }
    if (node.type === 'CallExpression') {
      const callee = node.callee;
      if (callee.type === 'Identifier' && callee.name === 'require' && !lookup(module, callee, 'require') && typeof node.arguments[0]?.value === 'string') {
        const target = load(module, node.arguments[0].value);
        if (!target) return [];
        return target.exports.has('default') ? resolve(target.exports.get('default'), seen, anchor, bindings) : [{ kind: 'namespace', module: target }];
      }
      if (callee.type === 'MemberExpression' && callee.object.name === 'Object' && !lookup(module, callee, 'Object') && ['freeze', 'seal'].includes(callee.property.name)) return evaluate(node.arguments[0], module, seen, anchor, bindings);
      const args = node.arguments.map((arg) => evaluate(arg, module, seen, anchor, bindings));
      return evaluate(callee, module, seen, anchor, bindings).flatMap((value) => value.kind === 'function' ? returns(value, args, seen, anchor) : []);
    }
    if (node.type === 'ObjectExpression') {
      let objects = [new Map()];
      for (const prop of node.properties) {
        if (prop.type === 'SpreadElement') {
          const spreads = evaluate(prop.argument, module, seen, anchor, bindings).filter((value) => value.kind === 'object');
          if (spreads.length) objects = objects.flatMap((members) => spreads.map((value) => new Map([...members, ...value.members])));
          else objects = [new Map()]; // 未知展开可能覆盖已有键，不把不确定来源误报成确定公开定义。
        } else {
          const name = prop.computed ? prop.key.value : prop.key.name ?? prop.key.value;
          if (typeof name !== 'string') continue;
          const values = evaluate(prop.value, module, seen, anchor, bindings).map((value) => ({ ...value, anchor: module === current ? prop.key : anchor }));
          for (const members of objects) members.set(name, values);
        }
      }
      return objects.map((members) => ({ kind: 'object', members }));
    }
    return [];
  };
  const visit = (value, name, visited = new Set()) => {
    if (visited.has(value.node ?? value)) return;
    visited = new Set([...visited, value.node ?? value]);
    if (value.kind === 'function') {
      if (!onFace(value.module.file)) {
        const anchor = value.anchor ?? program;
        const key = `${name}:${value.module.file}:${value.node.range?.[0]}:${anchor.range?.[0]}`;
        if (!reported.has(key)) {
          reported.add(key);
          context.report({ node: anchor, messageId: 'publicMethodOffFace', data: { name, file: path.relative(root, value.module.file).split(path.sep).join('/') } });
        }
        return;
      }
      for (const result of returns(value, [], new Set(), value.anchor ?? program)) visit(result, name, visited);
    }
    if (value.kind === 'object') for (const [key, members] of value.members) {
      if (/^(?:i_|f_|t_)/.test(key)) continue;
      for (const member of members) visit(member, key, visited);
    }
  };
  for (const [name, binding] of current.exports) {
    if (/^(?:i_|f_)/.test(name)) continue;
    for (const value of resolve(binding, new Set(), program, new Map())) visit(value, name);
  }
}
