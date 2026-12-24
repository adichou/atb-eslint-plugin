// 公开入口测试覆盖分析（no-missing-exports-tests 共用）：只解析 AST 与清单，不执行受检模块。
// ① 入口枚举：从清单 exports 取显式子路径与通配模式，条件导出按 node/node-addons/import/
//    require/default 取可解析目标（多个条件目标取并集，null 分支跳过）；通配模式逐文件展开成
//    具体入口（'*' 按 npm exports 语义跨斜杠匹配）；目标文件不存在或模式无法展开记 problem。
// ② 成员识别：入口目标文件的对外成员——命名函数、默认导出函数、默认导出对象与公开类中
//    字面键的静态可识别方法，以及默认导出对象上的访问器（get）与只读数据属性
//   （REQ-20261222-002 SPEC-02）；包内重导出（export { x } from、export * as ns）追踪到真实实现；
//    成员按访问级别前缀分类（naming-conventions 的 i_accessLevelOf，REQ-20261222-001）：i_ 包内
//    协作成员与越级导出的 f_ 成员不列为证据要求（测试按纪律不得调用生产侧 i_，f_ 归
//    no-wrong-access-level 处理），无前缀公开成员与 t_ 测试专用成员仍要求证据；
//    export *、对象未知展开与计算键等无法枚举的形态记入 unresolvable，供规则给出可定位提示。
// ③ 证据核对：只采纳 testDir 的 export 分区内按统一命名「以 .test.(mjs|ts|mts|cts) 结尾、
//    后缀段可省」（前缀锚为入口文件名去扩展名，约定单一来源见 naming-conventions.mjs，
//    BUG-20261224-002）的覆盖
//    文件；只进入注册的测试回调（node:test，skip/todo 不算）与其实际调用的本地及跨文件辅助
//    函数（按调用实参绑定形参）。可调用成员要求实际调用证据：ESM 默认导入入口模块后的
//    `默认导入名.成员` 调用与具名导入同等采信（默认导出对象简写引用的函数/类声明名绑定在
//    所在作用域，REQ-20261222-002 SPEC-01），仅导入、注释提及与清单断言不算；只读成员
//   （访问器 get 与字面量/成员引用等只读数据属性）的读取即构成证据，对象/数组容器成员不单列
//    要求（SPEC-02），写目标（赋值/自更新左侧）不算读取。
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { i_resolveTestModule } from './test-entry-analysis.mjs';
import { i_accessLevelOf, i_entryBaseName, i_isCoverTestName, i_parseOptionsOf, i_parserOf } from './naming-conventions.mjs';

const f_FUNCTIONS = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);
const f_CLASS_NODES = new Set(['ClassDeclaration', 'ClassExpression']);
const f_RUNNERS = new Set(['test', 'it', 'describe', 'suite', 'before', 'after', 'beforeEach', 'afterEach']);
const f_CONDITIONS = ['node', 'node-addons', 'import', 'require', 'default'];
const f_SKIP_DIRS = new Set(['node_modules', 'temp', 'tmp']);
const f_BUDGET = 200000;

// 私有：遍历语法子节点，跳过 ESLint 的父引用和元数据。
function f_children(node) {
  return Object.entries(node).flatMap(([key, value]) => ['parent', 'loc', 'range', 'tokens', 'comments'].includes(key) ? [] : Array.isArray(value) ? value.filter(item => item?.type) : value?.type ? [value] : []);
}

// 私有：正则转义（通配模式的前后缀按字面量匹配）。
function f_escape(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// 私有：目录树递归收集（跳过 node_modules、点号目录与临时目录，家族枚举口径）。
function f_walkFiles(dir, root, out = []) {
  let items;
  try { items = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const item of items) {
    if (item.name.startsWith('.') || f_SKIP_DIRS.has(item.name)) continue;
    const full = path.join(dir, item.name);
    if (item.isDirectory()) f_walkFiles(full, root, out);
    else if (item.isFile()) out.push({ file: full, relative: path.relative(root, full).split(path.sep).join('/') });
  }
  return out;
}

// 私有：条件对象取可解析目标（标准条件并集；数组取首个非否定字符串；null 分支为空）。
function f_conditionTargets(value, out = []) {
  if (!value) return out;
  if (typeof value === 'string') { if (!value.startsWith('!')) out.push(value); return out; }
  if (Array.isArray(value)) {
    const hit = value.find(item => typeof item === 'string' && !item.startsWith('!'));
    if (hit) out.push(hit);
    return out;
  }
  if (typeof value === 'object') for (const key of f_CONDITIONS) if (Object.hasOwn(value, key)) f_conditionTargets(value[key], out);
  return out;
}

// 私有：目标字符串 → 包根内绝对路径；越界目标返回 null。
function f_targetFile(root, target) {
  const file = path.resolve(root, target.replace(/^\.\//, ''));
  const relative = path.relative(root, file);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) return null;
  return file;
}

// 私有：目标文件存在且为文件。
function f_isFile(file) {
  try { return fs.statSync(file).isFile(); } catch { return false; }
}

// 私有：目标文件是否位于 base 目录内。
function f_inside(base, file) {
  const relative = path.relative(base, file);
  return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative);
}

// 内部：读取清单并归一 exports 面（形状与 test-entry-analysis 的清单一致，供模块解析共用）。
export function i_exportsInfo(root, packageJsonPath) {
  const manifest = JSON.parse(fs.readFileSync(path.resolve(root, packageJsonPath), 'utf8'));
  const raw = manifest.exports === undefined || manifest.exports === null
    ? null
    : manifest.exports && typeof manifest.exports === 'object' && !Array.isArray(manifest.exports) && Object.keys(manifest.exports).some(key => key.startsWith('.')) ? manifest.exports : { '.': manifest.exports };
  return { manifest, exports: raw || {}, commands: new Map(), bins: new Set() };
}

// 内部：枚举公开入口——显式子路径与通配模式都展开为具体入口。
// 返回 [{ subpath, base, targets, problem }]：base 为入口文件名去扩展名（命名约定锚），
// problem 非空表示入口无法静态解析（目标缺失、通配符数量不符、目标越界等）。
export function i_exportsEntries(root, info) {
  const raw = info.exports;
  if (!raw || typeof raw !== 'object') return [];
  const entries = [];
  for (const [key, value] of Object.entries(raw)) {
    const templates = [...new Set(f_conditionTargets(value))];
    if (key.includes('*')) {
      const stars = (key.match(/\*/g) || []).length;
      const usable = templates.filter(template => typeof template === 'string' && (template.match(/\*/g) || []).length === stars);
      if (stars !== 1 || usable.length === 0) {
        entries.push({ subpath: key, base: null, targets: [], problem: `通配模式 ${stars !== 1 ? `含 ${stars} 个通配符，无法展开` : '的目标不含可展开通配符'}` });
        continue;
      }
      const found = new Map();
      for (const template of usable) {
        // 从目标模板匹配真实文件，提取通配捕获后再反推清单子路径（子路径树与文件树可能不同）。
        const [filePrefix, fileSuffix] = template.replace(/^\.\//, '').split('*');
        const [subPrefix, subSuffix] = key.replace(/^\.\//, '').split('*');
        const regex = new RegExp(`^${f_escape(filePrefix)}(.+)${f_escape(fileSuffix)}$`);
        for (const { file, relative } of f_walkFiles(root, root)) {
          const match = relative.match(regex);
          if (!match) continue;
          const target = f_targetFile(root, template.replaceAll('*', match[1]));
          if (!target || !f_isFile(target)) continue;
          const subpath = `./${subPrefix}${match[1]}${subSuffix}`;
          if (!found.has(subpath)) found.set(subpath, { subpath, base: i_entryBaseName(path.basename(relative)), targets: [target] });
        }
      }
      if (found.size === 0) {
        entries.push({ subpath: key, base: null, targets: [], problem: '通配模式未匹配到任何已存在的目标文件' });
        continue;
      }
      entries.push(...found.values());
      continue;
    }
    const targets = templates.map(template => f_targetFile(root, template)).filter(Boolean).filter(f_isFile);
    if (targets.length === 0) {
      const detail = templates.length > 0 ? `目标文件不存在（${templates.join('、')}）` : '无条件可解析目标';
      entries.push({ subpath: key, base: null, targets: [], problem: detail });
      continue;
    }
    // 命名约定锚取入口文件名（显式子路径按子路径自身；'.' 无文件名，回退目标文件名）。
    const baseSource = key === '.' ? path.basename(targets[0]) : key.replace(/^\.\//, '');
    entries.push({ subpath: key, base: i_entryBaseName(path.basename(baseSource)), targets });
  }
  return entries;
}

// 私有：模块文件索引——顶层词法作用域内的导入、函数/类、const 初值与导出面。
// ESM 识别 export 声明、名单与重导出；CommonJS 另认顶层 module.exports / exports.<name> 赋值。
function f_indexModule(root, info, file, parser, cache) {
  if (cache.has(file)) return cache.get(file);
  const module = { file, root, info, parser, cache, cjs: /\.(?:c[mt]s)$/.test(file), ast: null, scopes: new WeakMap(), functions: new Map(), values: new Map(), exports: new Map(), allExport: false, parseError: false };
  cache.set(file, module);
  let ast;
  try {
    const sourceText = fs.readFileSync(file, 'utf8');
    const options = i_parseOptionsOf(file);
    // 按目标文件扩展名取解析器（TS 系用 typescript-eslint，未安装回退传入解析器）。
    const fileParser = i_parserOf(file, parser);
    const parsed = fileParser.parseForESLint ? fileParser.parseForESLint(sourceText, options) : fileParser.parse(sourceText, options);
    ast = parsed.ast || parsed;
  } catch {
    module.parseError = true;
    return module;
  }
  module.ast = ast;
  const top = { parent: null, bindings: new Map() };
  // 私有：建词法作用域树；导入、函数/类声明与 const 初值进入绑定，函数/类形参按位置登记。
  function f_declare(scope, pattern, binding) {
    if (!pattern) return;
    if (pattern.type === 'Identifier') scope.bindings.set(pattern.name, binding);
    else if (pattern.type === 'AssignmentPattern') f_declare(scope, pattern.left, binding);
    else if (pattern.type === 'RestElement') f_declare(scope, pattern.argument, binding);
    else if (pattern.type === 'ObjectPattern') for (const property of pattern.properties) f_declare(scope, property.value || property.argument, binding);
    else if (pattern.type === 'ArrayPattern') for (const item of pattern.elements) f_declare(scope, item, binding);
  }
  function f_index(node, scope, parent = null) {
    const declared = scope;
    if (f_FUNCTIONS.has(node.type) || f_CLASS_NODES.has(node.type) || node.type === 'BlockStatement') scope = { parent: scope, bindings: new Map() };
    module.scopes.set(node, scope);
    if ((node.type === 'FunctionDeclaration' || node.type === 'ClassDeclaration') && node.id) {
      // 声明名绑定在所在作用域（JS 语义）：对象简写 `{ fn }` 与别名引用经绑定链解析到实现
      //（REQ-20261222-002 SPEC-01——此前绑定落在函数自身作用域，外层引用解析为空）。
      declared.bindings.set(node.id.name, { type: 'node', node });
      module.functions.set(node.id.name, node);
    }
    if (f_FUNCTIONS.has(node.type)) for (const param of node.params) f_declare(scope, param, { type: 'parameter' });
    if (node.type === 'VariableDeclarator' && node.id.type === 'Identifier' && parent?.kind === 'const') {
      scope.bindings.set(node.id.name, { type: 'node', node: node.init });
      module.values.set(node.id.name, node.init);
    }
    if (node.type === 'ImportDeclaration') {
      for (const spec of node.specifiers) {
        const imported = spec.type === 'ImportDefaultSpecifier' ? 'default' : spec.type === 'ImportNamespaceSpecifier' ? '*' : spec.imported.name;
        const binding = { type: 'import', specifier: node.source.value, imported };
        scope.bindings.set(spec.local.name, binding);
      }
    }
    for (const child of f_children(node)) f_index(child, scope, node);
  }
  f_index(ast, top);
  if (module.cjs) {
    for (const stmt of ast.body) {
      const expr = stmt.type === 'ExpressionStatement' ? stmt.expression : null;
      if (expr?.type !== 'AssignmentExpression' || expr.operator !== '=') continue;
      const left = expr.left;
      if (left.type !== 'MemberExpression' || left.computed || left.property.type !== 'Identifier') continue;
      const objectName = left.object.type === 'Identifier' ? left.object.name : null;
      const shadowed = objectName !== null && (module.functions.has(objectName) || module.values.has(objectName));
      if (shadowed) continue;
      if (objectName === 'module' && left.object.type === 'Identifier' && left.property.name === 'exports') module.exports.set('default', { type: 'node', node: expr.right });
      else if (objectName === 'exports') module.exports.set(left.property.name, { type: 'node', node: expr.right });
      else if (left.object.type === 'MemberExpression' && !left.object.computed && left.object.object.type === 'Identifier' && left.object.object.name === 'module' && left.object.property.name === 'exports') module.exports.set(left.property.name, { type: 'node', node: expr.right });
    }
  }
  for (const stmt of ast.body) {
    if (stmt.type === 'ExportDefaultDeclaration') module.exports.set('default', { type: 'node', node: stmt.declaration });
    if (stmt.type === 'ExportAllDeclaration') module.allExport = true;
    if (stmt.type !== 'ExportNamedDeclaration') continue;
    const decl = stmt.declaration;
    if ((decl?.type === 'FunctionDeclaration' || decl?.type === 'ClassDeclaration') && decl.id) module.exports.set(decl.id.name, { type: 'binding', name: decl.id.name });
    if (decl?.type === 'VariableDeclaration') {
      for (const item of decl.declarations) if (item.id.type === 'Identifier') module.exports.set(item.id.name, { type: 'binding', name: item.id.name });
    }
    for (const spec of stmt.specifiers) {
      const exported = spec.exported?.name ?? spec.exported?.value;
      if (spec.type === 'ExportNamespaceSpecifier') module.exports.set(exported, { type: 'namespace', specifier: stmt.source?.value });
      else if (stmt.source) module.exports.set(exported, { type: 'reexport', specifier: stmt.source.value, imported: spec.local.name });
      else module.exports.set(exported, { type: 'binding', name: spec.local.name });
    }
  }
  return module;
}

// 私有：沿作用域链取绑定（params 为调用点实参绑定，优先于词法绑定）。
function f_bindingOf(module, node, params) {
  if (node?.type !== 'Identifier') return null;
  if (params && params.has(node.name)) return params.get(node.name);
  for (let scope = module.scopes.get(node); scope; scope = scope.parent) {
    if (scope.bindings.has(node.name)) return scope.bindings.get(node.name);
  }
  return null;
}

// 私有：类的静态可识别方法（字面键、非计算、非存取器；constructor 不在方法之列）。
function f_classMethods(classNode) {
  return (classNode.body?.body || [])
    .filter(item => item.type === 'MethodDefinition' && item.kind === 'method' && !item.computed && item.key.type !== 'PrivateIdentifier')
    .map(item => ({ name: item.key.type === 'Identifier' ? item.key.name : String(item.key.value), node: item.value }))
    .filter(item => f_FUNCTIONS.has(item.node?.type));
}

// 私有：创建共享解析上下文（入口识别与证据核对各持一份缓存与预算）。
function f_createAnalysis(root, info, parser) {
  const cache = new Map();
  let budget = f_BUDGET;
  const step = () => { budget -= 1; return budget > 0; };
  const moduleOf = (file) => f_indexModule(root, info, file, parser, cache);
  const resolveSpecifier = (from, specifier) => i_resolveTestModule(root, info, from, specifier);

  // 私有：动态导入说明符取静态字符串字面量（字面量或无插值模板串；其余形态无法静态解析）。
  function f_dynamicImportSpecifierOf(node) {
    if (node?.type === 'Literal') return typeof node.value === 'string' ? node.value : null;
    if (node?.type === 'TemplateLiteral' && node.expressions.length === 0) return node.quasis[0].value.cooked;
    return null;
  }

  // 私有：收集函数体直接 return 的表达式值（装配中转函数：return import(spec).catch(...)）。
  // 多个 return 时取首个可解析值（命名空间中转形态的函数通常单一返回）。
  function f_returnValueOf(fnModule, fnNode, active) {
    const found = [];
    function f_collect(node) {
      if (!node || !step() || active.has(node)) return;
      if (node.type === 'ReturnStatement') {
        if (node.argument) {
          const value = f_valueNode(fnModule, node.argument, new Map(), new Set(active).add(node));
          if (value) found.push(value);
        }
        return;
      }
      for (const child of f_children(node)) f_collect(child);
    }
    f_collect(fnNode.body);
    return found.length > 0 ? found[0] : null;
  }

  // 私有：AST 节点 → 值形态（callable / object / import / instance），标识符沿绑定与 const 初值追踪。
  function f_valueNode(module, node, params, active) {
    if (!node || !step() || active.has(node)) return null;
    if (f_FUNCTIONS.has(node.type) || f_CLASS_NODES.has(node.type)) return { type: 'callable', node, module };
    if (node.type === 'ObjectExpression') return { type: 'object', node, module };
    if (node.type === 'NewExpression') {
      // new X()：X 为本地类或导入的公开类时，产出实例值（实例方法调用按名字登记证据）。
      const callee = f_valueNode(module, node.callee, params, new Set(active).add(node));
      let classNode = null;
      if (callee?.type === 'callable' && f_CLASS_NODES.has(callee.node.type)) classNode = callee.node;
      else if (callee?.type === 'import' && callee.imported !== '*') {
        const resolved = f_exportValue(callee.module, callee.imported, new Set());
        if (resolved?.type === 'callable' && f_CLASS_NODES.has(resolved.node.type)) classNode = resolved.node;
      }
      return classNode ? { type: 'instance', classNode } : null;
    }
    if (node.type === 'ImportExpression') {
      // 动态导入命名空间：import(spec) 与 import * as ns 同一形态（REQ-20261222-002 SPEC-01
      // 补充形态：经 await / catch/finally 装配后以命名空间成员调用，与静态 namespace 导入同等采信）。
      const specifier = f_dynamicImportSpecifierOf(node.source);
      if (specifier === null) return null;
      const target = resolveSpecifier(module.file, specifier);
      if (!target) return null;
      return { type: 'import', module: moduleOf(target), imported: '*' };
    }
    if (node.type === 'AwaitExpression') return f_valueNode(module, node.argument, params, new Set(active).add(node));
    if (node.type === 'CallExpression') {
      // catch/finally 调用透传被包装值：import(spec).catch(...) 的结果是同一命名空间。
      if (node.callee.type === 'MemberExpression' && !node.callee.computed
        && node.callee.property.type === 'Identifier' && (node.callee.property.name === 'catch' || node.callee.property.name === 'finally')) {
        return f_valueNode(module, node.callee.object, params, new Set(active).add(node));
      }
      // 本地装配函数调用结果：解析函数体 return 的表达式值（中转动态导入的常见装配形态）。
      const calleeBinding = node.callee.type === 'Identifier' ? f_bindingOf(module, node.callee, params) : null;
      if (calleeBinding?.type === 'node' && calleeBinding.node && f_FUNCTIONS.has(calleeBinding.node.type)) {
        return f_returnValueOf(module, calleeBinding.node, new Set(active).add(node));
      }
      return null;
    }
    if (node.type !== 'Identifier') return null;
    const binding = f_bindingOf(module, node, params);
    if (!binding) return null;
    if (binding.type === 'import') {
      // 调用点实参绑定携带的是已解析的导入值（含 module），直接复用。
      if (binding.module) return binding;
      const target = resolveSpecifier(module.file, binding.specifier);
      if (!target) return null;
      return { type: 'import', module: moduleOf(target), imported: binding.imported };
    }
    if (binding.type === 'node') return f_valueNode(module, binding.node, params, new Set(active).add(node));
    return null;
  }

  // 私有：解析模块导出名到值形态（追踪包内重导出，active 防环）。
  function f_exportValue(module, name, active = new Set()) {
    const key = `${module.file}:${name}`;
    if (active.has(key)) return null;
    active = new Set(active).add(key);
    const ref = module.exports.get(name);
    if (!ref) return null;
    if (ref.type === 'node') return f_valueNode(module, ref.node, new Map(), active);
    if (ref.type === 'binding') {
      const local = module.functions.get(ref.name);
      if (local) return f_valueNode(module, local, new Map(), active);
      const init = module.values.get(ref.name);
      return init ? f_valueNode(module, init, new Map(), active) : null;
    }
    if (ref.type === 'reexport') {
      const target = resolveSpecifier(module.file, ref.specifier);
      if (!target || !f_inside(root, target)) return null;
      return f_exportValue(moduleOf(target), ref.imported, active);
    }
    if (ref.type === 'namespace') {
      const target = resolveSpecifier(module.file, ref.specifier);
      if (!target || !f_inside(root, target)) return null;
      return { type: 'namespace', module: moduleOf(target) };
    }
    return null;
  }

  // 私有：对象字面量深度 1 的成员需求（字面键；成员值可为函数、类、访问器或只读数据值）。
  function f_objectMembers(value) {
    const result = { requirements: [], spread: false, computed: false };
    for (const property of value.node.properties) {
      if (property.type === 'SpreadElement') { result.spread = true; continue; }
      if (property.computed) { result.computed = true; continue; }
      const name = property.key.type === 'Identifier' ? property.key.name : property.key.type === 'Literal' ? String(property.key.value) : null;
      if (name === null) continue;
      // 访问器（get）：用例读取即构成证据，不要求调用形态（REQ-20261222-002 SPEC-02）；
      // setter 单列保持可调用口径（行为不变）。
      if (property.kind === 'get') {
        result.requirements.push({ name, node: property.value, readable: true });
        continue;
      }
      const resolved = f_valueNode(value.module, property.value, new Map(), new Set());
      if (!resolved || resolved.type !== 'callable') {
        // 只读数据属性（字面量、成员引用等只读值）：读取即构成证据（SPEC-02）；对象/数组容器、
        // new/调用表达式等形态的值面不可静态穷举或解析不到，维持既有口径不单列要求。
        if (property.value.type === 'Literal' || property.value.type === 'MemberExpression') {
          result.requirements.push({ name, node: property.value, readable: true });
        }
        continue;
      }
      if (f_FUNCTIONS.has(resolved.node.type)) result.requirements.push({ name, node: resolved.node });
      else for (const method of f_classMethods(resolved.node)) result.requirements.push({ name: method.name, node: method.node });
    }
    return result;
  }

  // 私有：把值形态展开为成员需求（函数 → 自身；类 → 方法；对象 → 成员；命名空间 → 目标具名成员）。
  function f_collect(value, name, requirements, unresolvable, active = new Set()) {
    if (!value) return;
    if (value.type === 'callable') {
      if (f_FUNCTIONS.has(value.node.type)) requirements.push({ name, node: value.node });
      else for (const method of f_classMethods(value.node)) requirements.push({ name: method.name, node: method.node });
      return;
    }
    if (value.type === 'object') {
      const members = f_objectMembers(value);
      if (members.spread) unresolvable.add('对象包含未知展开，可能注入更多公开成员');
      if (members.computed) unresolvable.add('对象存在计算键成员，方法名无法静态识别');
      requirements.push(...members.requirements);
      return;
    }
    if (value.type === 'namespace' && value.module) {
      for (const [inner, ref] of value.module.exports) {
        if (inner === 'default' || ref?.type === 'namespace') continue;
        const resolved = f_exportValue(value.module, inner, new Set(active));
        if (resolved) f_collect(resolved, inner, requirements, unresolvable, new Set(active));
      }
    }
  }

  return { moduleOf, resolveSpecifier, valueNode: f_valueNode, exportValue: f_exportValue, objectMembers: f_objectMembers, collect: f_collect, stepped: () => budget > 0, spent: () => budget <= 0 };
}

// 内部：识别入口目标文件的可调用成员。
// 返回 { requirements: [{ name, node }], unresolvable: string[] }——unresolvable 为可定位的
// 人工核对提示（export *、未知展开、计算键、解析失败等）。
export function i_entryMembers(root, targets, parser, info) {
  const analysis = f_createAnalysis(root, info, parser);
  const requirements = [];
  const unresolvable = new Set();
  for (const target of targets) {
    const module = analysis.moduleOf(target);
    if (module.parseError) { unresolvable.add(`入口文件解析失败（${path.relative(root, target).split(path.sep).join('/')}）`); continue; }
    if (module.allExport) unresolvable.add('export * 无法枚举导出成员');
    for (const [name, ref] of module.exports) {
      if (ref?.type === 'namespace') {
        analysis.collect(analysis.exportValue(module, name), name, requirements, unresolvable);
        continue;
      }
      const value = analysis.exportValue(module, name);
      // CJS 的 default 是整包导出对象：成员按各自键名登记，不登记 'default' 本身。
      if (module.cjs && name === 'default' && value?.type === 'object') analysis.collect(value, null, requirements, unresolvable);
      else analysis.collect(value, name, requirements, unresolvable);
    }
  }
  const unique = new Map();
  for (const req of requirements) if (!unique.has(`${req.name}:${req.node.range?.[0]}`)) unique.set(`${req.name}:${req.node.range?.[0]}`, req);
  // 按访问级别区分证据要求（REQ-20261222-001，级别判定单一来源见 naming-conventions 的
  // i_accessLevelOf）：i_ 包内协作成员测试本就不可调用，f_ 越级导出归 no-wrong-access-level 等
  // 规则处理，两者不要求证据也不报错；无前缀公开成员与 t_ 测试专用成员仍要求实际调用证据。
  const leveled = [...unique.values()].filter(req => ['公开', 't_'].includes(i_accessLevelOf(req.name)));
  // 同一实现节点共享证据（多个公开名指向同一函数/方法，如 `export default createConfig` 与具名
  // 导出 createConfig——README「同一实现的多个公开名共享证据」口径）：调用组内任一公开名即为
  // 同一实现取证。需求侧与证据侧各持独立解析，AST 节点身份不可跨解析比较，共享按组名集合核对。
  const groups = new Map();
  for (const req of leveled) {
    let names = groups.get(req.node);
    if (!names) groups.set(req.node, (names = new Set()));
    names.add(req.name);
  }
  for (const req of leveled) req.sharedNames = [...groups.get(req.node)];
  return { requirements: leveled, unresolvable: [...unresolvable] };
}

// 内部：export 分区递归枚举（跳过 node_modules、点号目录与临时目录，家族枚举口径）——
// 命名校验与覆盖定位共用同一枚举（REQ-20261214-003）。
export function i_exportsPartitionFiles(partition) {
  if (!fs.existsSync(partition)) return [];
  return f_walkFiles(partition, partition).map(item => item.file);
}

// 内部：按命名约定定位入口的覆盖文件——testDir 的 export 分区内 <base>.test.(mjs|ts|mts|cts)
// 或 <base>-<后缀段>.test.(ext)（统一命名，约定见 naming-conventions，BUG-20261224-002），
// 递归定位；其他分区的同名文件不算。
export function i_exportsTestFiles(testDir, base) {
  if (!base) return [];
  const partition = path.join(testDir, 'export');
  return i_exportsPartitionFiles(partition)
    .filter(file => i_isCoverTestName(path.basename(file), base));
}

// 内部：核对覆盖文件内的实际调用证据。只进入注册的测试回调（node:test，skip/todo 不算）
// 与其实际调用的函数（本地与跨文件 helper，按调用实参绑定形参）；只读成员（访问器 get 与
// 只读数据属性，REQ-20261222-002 SPEC-02）的成员读取单独计入 readNames；返回被覆盖的实现
// 节点与方法名集合，以及预算耗尽标记。
export function i_invocationEvidence(root, info, files, targets, parser) {
  const analysis = f_createAnalysis(root, info, parser);
  const coveredNodes = new Set();
  const coveredNames = new Set();
  const readNames = new Set();
  const writtenMembers = new WeakSet();
  const active = new Set();
  const entryTargets = new Set(targets);

  // 私有：在入口目标模块内解析导出名，登记覆盖证据（名称与实现节点）。
  function f_coverImported(module, name, methodName) {
    const value = analysis.exportValue(module, name);
    if (!value) return;
    if (value.type === 'callable') {
      coveredNames.add(methodName);
      if (f_FUNCTIONS.has(value.node.type)) coveredNodes.add(value.node);
      else for (const method of f_classMethods(value.node)) if (method.name === methodName) coveredNodes.add(method.node);
      return;
    }
    if (value.type === 'object') {
      const member = analysis.objectMembers(value).requirements.find(item => item.name === methodName);
      if (member) { coveredNames.add(methodName); coveredNodes.add(member.node); }
    }
  }

  // 私有：成员调用目标登记证据——导入对象/命名空间/类与本地类别名统一走值解析。
  function f_coverMember(module, objectNode, methodName, params) {
    const value = analysis.valueNode(module, objectNode, params, new Set());
    if (!value) return;
    if (value.type === 'import') {
      if (entryTargets.has(value.module.file)) {
        // 命名空间导入与 CJS 整包对象：成员名即目标模块导出名。
        if (value.imported === '*' || (value.imported === 'default' && value.module.cjs)) f_coverImported(value.module, methodName, methodName);
        else f_coverImported(value.module, value.imported, methodName);
      }
      return;
    }
    if (value.type === 'callable' && f_CLASS_NODES.has(value.node.type)) {
      coveredNames.add(methodName);
      const method = f_classMethods(value.node).find(item => item.name === methodName);
      if (method) coveredNodes.add(method.node);
      return;
    }
    if (value.type === 'instance') {
      coveredNames.add(methodName);
      const method = f_classMethods(value.classNode).find(item => item.name === methodName);
      if (method) coveredNodes.add(method.node);
    }
  }

  // 私有：成员读取登记只读证据（SPEC-02）——归属判定与调用证据同一套（被导入模块须为入口
  // 目标文件，命名空间与 CJS 整包成员名即导出名）；只在可读成员（getter 与只读数据属性）上
  // 计入 readNames，可调用成员的读取不算调用证据。
  function f_coverReadImported(module, name, memberName) {
    const value = analysis.exportValue(module, name);
    if (!value) return;
    if (value.type === 'object') {
      const member = analysis.objectMembers(value).requirements.find(item => item.name === memberName);
      if (member?.readable) readNames.add(memberName);
    }
  }

  // 私有：成员表达式读取归类——赋值/自更新写目标不算读取；计算键按字符串字面量识别。
  function f_noteRead(module, node, params) {
    if (writtenMembers.has(node)) return;
    const memberName = node.computed ? (node.property.type === 'Literal' ? node.property.value : null) : node.property.name;
    if (typeof memberName !== 'string') return;
    const owner = analysis.valueNode(module, node.object, params, new Set());
    if (!owner || owner.type !== 'import' || !entryTargets.has(owner.module.file)) return;
    if (owner.imported === '*' || (owner.imported === 'default' && owner.module.cjs)) f_coverReadImported(owner.module, memberName, memberName);
    else f_coverReadImported(owner.module, owner.imported, memberName);
  }

  // 私有：进入被实际调用的函数体（实参在调用点求值并绑定形参；active 防环）。
  function f_follow(callerModule, impl, args, callerParams) {
    if (active.has(impl.node) || !analysis.stepped()) return;
    active.add(impl.node);
    const bound = new Map();
    (impl.node.params || []).forEach((param, index) => {
      if (param.type !== 'Identifier') return;
      const value = args[index] ? analysis.valueNode(callerModule, args[index], callerParams, new Set()) : null;
      if (value) bound.set(param.name, value);
    });
    f_walk(impl.module, impl.node.body, bound);
    active.delete(impl.node);
  }

  // 私有：识别 node:test 的测试注册；skip/todo 与跳过选项不计入执行路径。
  function f_runner(module, node, params) {
    const callee = node.callee;
    const parts = [];
    let source = null;
    if (callee.type === 'Identifier') {
      source = f_bindingOf(module, callee, params);
      if (source?.type === 'import') parts.push(source.imported);
    } else if (callee.type === 'MemberExpression') {
      let current = callee;
      while (current.type === 'MemberExpression' && !current.computed && current.property.type === 'Identifier') {
        parts.unshift(current.property.name);
        current = current.object;
      }
      const base = current.type === 'Identifier' ? f_bindingOf(module, current, params) : null;
      if (!base || base.type !== 'import') return null;
      source = base;
    }
    if (!source || source.specifier !== 'node:test') return null;
    if (parts.some(name => name === 'skip' || name === 'todo')) return null;
    const method = parts.find(name => f_RUNNERS.has(name));
    if (!method) return null;
    const options = node.arguments.find(arg => arg?.type === 'ObjectExpression');
    if (options && options.properties.some(prop => ['skip', 'todo'].includes(prop.key?.name) && prop.value?.value === true)) return null;
    return method;
  }

  // 私有：处理调用表达式——入口方法调用登记证据，本地/导入 helper 调用跟进实现。
  function f_handleCall(module, node, params) {
    const callee = node.callee;
    if (callee.type === 'Identifier') {
      const binding = f_bindingOf(module, callee, params);
      if (!binding || binding.type !== 'import') return;
      const target = analysis.resolveSpecifier(module.file, binding.specifier);
      if (!target) return;
      const targetModule = analysis.moduleOf(target);
      if (entryTargets.has(target)) {
        const value = analysis.exportValue(targetModule, binding.imported);
        if (value?.type === 'callable' && f_FUNCTIONS.has(value.node.type)) {
          coveredNames.add(binding.imported);
          coveredNodes.add(value.node);
        }
        return;
      }
      const value = analysis.exportValue(targetModule, binding.imported);
      if (value?.type === 'callable' && f_FUNCTIONS.has(value.node.type)) f_follow(module, value, node.arguments, params);
      return;
    }
    if (callee.type !== 'MemberExpression') return;
    const property = callee.computed ? (callee.property.type === 'Literal' ? callee.property.value : null) : callee.property.name;
    if (typeof property !== 'string') return;
    f_coverMember(module, callee.object, property, params);
    // 命名空间/整包导入的成员可能是待执行的 helper：命中本地可调用实现时跟进。
    const owner = analysis.valueNode(module, callee.object, params, new Set());
    if (owner?.type === 'import' && !entryTargets.has(owner.module.file) && (owner.imported === '*' || (owner.imported === 'default' && owner.module.cjs))) {
      const value = analysis.exportValue(owner.module, property);
      if (value?.type === 'callable' && f_FUNCTIONS.has(value.node.type)) f_follow(module, value, node.arguments, params);
    }
  }

  // 私有：只走实际执行的代码路径；测试注册、函数调用与成员读取在此识别。
  function f_walk(module, node, params) {
    if (!node || !analysis.stepped()) return;
    if (node.type === 'CallExpression') {
      f_handleCall(module, node, params);
      if (f_runner(module, node, params)) {
        for (const arg of node.arguments) {
          if (f_FUNCTIONS.has(arg.type)) f_walk(module, arg.body, new Map(params));
        }
      }
    }
    if (node.type === 'MemberExpression') f_noteRead(module, node, params);
    // 赋值/自更新的成员写目标不算读取（子链仍按读取归类：m.env.x = 1 中 m.env 是读取）。
    if ((node.type === 'AssignmentExpression' && node.operator === '=') || node.type === 'UpdateExpression') {
      const target = node.type === 'AssignmentExpression' ? node.left : node.argument;
      if (target?.type === 'MemberExpression') writtenMembers.add(target);
    }
    for (const child of f_children(node)) f_walk(module, child, params);
  }

  for (const file of files) {
    const module = analysis.moduleOf(file);
    if (module.parseError) continue;
    f_walk(module, module.ast, new Map());
  }
  return { nodes: coveredNodes, names: coveredNames, readNames, exhausted: analysis.spent() };
}
