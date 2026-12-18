// 浏览器源码向页面全局（window、globalThis、self、globalThis.window 及可静态追踪的本地别名）
// 写入自定义接口是模块导出面之外的另一种导出面（REQ-20261217-001）：不经模块语法，模块面的
// no-wrong-access-level 与 no-out-of-level-access 完全看不到。本规则按「文件 + 精确属性名」
// 登记合法入口（entries），登记即声明、未登记即不在导出面上：
// - 未登记写入报 unregisteredGlobalExport（登记门槛先于级别门槛，不叠加级别判定）；
// - f_ 前缀是文件私有界线，任何形态都不得出现在页面全局导出面（filePrivateGlobalExport，
//   先于登记门槛核对）；
// - 已登记入口沿用 f_/i_/t_/无前缀公开同一套级别口径（共享判定见 naming-conventions 的
//   i_accessLevelOf）：双下划线等未声明级别形态不予登记（unnamedLevelGlobalExport），
//   句柄对象字面量顶层的 i_/t_ 成员须与句柄受众相干（globalHandleLevelExceed，
//   无前缀成员随句柄不核级，PascalCase 键视为框架协议分派名不核级）；
// - 生产浏览器源码消费 t_ 入口报 testOnlyGlobalConsumed（no-out-of-level-access 的 t_
//   生产消费禁令；级别由名称自声明，与是否登记无关）。
// 页面全局导出面只由本规则核对；模块导出面与模块导入面仍由上述两条规则全权负责，
// 两层面职责互斥、同一事实不重复报告。
// 属性名无法静态确定时（let/形参等动态键、Object.assign 非字面量来源）报 unstaticGlobalWrite。
// 只做静态分析，不执行受检代码；本文件的局部变量、参数与导入一律遮蔽根名（不猜测）。
import path from 'node:path';
import globals from 'globals';
import { i_evaluateStaticString, i_projectRootOf } from '../lib/attributions.mjs';
import { i_testPathInside } from '../lib/test-rule-context.mjs';
import { i_accessLevelOf } from '../lib/naming-conventions.mjs';

// 页面全局根名集合：标识符在当前作用域无绑定遮蔽时即为页面全局根。
const f_ROOT_NAMES = new Set(['window', 'globalThis', 'self']);
// TS 家族的断言/非空/satisfies 包装：逐层解包后识别根对象（与 config.mjs 同一 typescript-eslint 解析面）。
const f_TS_WRAPPERS = new Set(['TSAsExpression', 'TSTypeAssertion', 'TSNonNullExpression', 'TSSatisfiesExpression']);
// 浏览器内置属性清单（globals.browser 集合）：写入这些名字视为浏览器内置用法，放行，
// 不进入登记与级别核对；清单外的自定义内置形写入走登记出口，不设额外豁免旁路。
const f_BROWSER_BUILTINS = new Set(Object.keys(globals.browser));

// 私有：作用域链取绑定。配置声明（globals.browser 等）的内置全局在全局作用域里有引用而无
// defs，与文件内声明的名字以 defs.length 区分——两者都算「未在本文件声明」。
function f_binding(node, source) {
  for (let scope = source.getScope(node); scope; scope = scope.upper) {
    if (scope.set.has(node.name)) return scope.set.get(node.name);
  }
  return null;
}

// 私有：标识符是否未在本文件声明（无绑定，或绑定是配置内置全局形态的无 defs 变量）。
function f_unboundIdentifier(node, source) {
  const binding = f_binding(node, source);
  return !binding || binding.defs.length === 0;
}

// 私有：解包 TS 断言/非空/satisfies 包装（可叠层），返回内层表达式。
function f_unwrapTs(node) {
  let current = node;
  while (current && f_TS_WRAPPERS.has(current.type)) current = current.expression;
  return current;
}

// 私有：成员属性的静态名（非计算属性的标识符名、字符串字面量、无插值模板）；不可确定返回 null。
function f_staticPropertyName(member) {
  if (!member.computed) return member.property.type === 'Identifier' ? member.property.name : null;
  const key = member.property;
  if (key.type === 'Literal' && typeof key.value === 'string') return key.value;
  if (key.type === 'TemplateLiteral' && key.expressions.length === 0) return key.quasis[0].value.cooked;
  return null;
}

export default {
  meta: {
    type: 'problem',
    docs: { description: '浏览器源码向页面全局写入自定义接口须按「文件 + 精确属性名」登记入口：未登记写入、f_ 文件私有界线、双下划线未声明级别形态、句柄成员越级与生产消费 t_ 入口逐处报告；级别判定与 no-wrong-access-level / no-out-of-level-access 同一套 f_/i_/t_ 前缀口径' },
    schema: [{
      type: 'object',
      properties: {
        browserDir: { type: 'string', default: '' },
        entries: { type: 'array', items: { type: 'object' }, default: [] },
      },
      additionalProperties: false,
    }],
    messages: {
      unregisteredGlobalExport: "'{{property}}' 未登记为页面全局入口：请在规则 entries 中按「文件 + 精确属性名」登记并说明用途，或改用模块导入共享；测试专用入口须以 t_ 前缀命名",
      unstaticGlobalWrite: '无法静态确定写入页面全局的属性名：请改为点访问、字面量方括号键或 Object.assign / Object.defineProperty 的字面量键写法，或按「文件 + 精确属性名」登记精确入口',
      filePrivateGlobalExport: "'{{name}}' 是文件私有接口（f_ 前缀），违反 atb/no-wrong-access-level 的文件私有界线：文件私有实现不得出现在页面全局导出面上",
      globalHandleLevelExceed: "页面全局入口 '{{handle}}'（{{handleLevel}}）的对象字面量成员 '{{member}}' 显式声明级别（{{memberLevel}}）与句柄受众不符：违反 atb/no-wrong-access-level 的返回面相干约束（无前缀键随句柄不核级）",
      unnamedLevelGlobalExport: "'{{property}}' 的形态未声明访问级别：测试专用入口必须以 t_ 开头（双下划线等无级别形态不予登记），包内协作入口以 i_ 开头，无前缀为公开页面接口",
      testOnlyGlobalConsumed: "'{{property}}' 是测试专用入口（t_ 前缀），生产文件 {{file}} 禁止消费：违反 atb/no-out-of-level-access 的 t_ 生产消费禁令；测试侧读取不在本规则受检面",
    },
  },

  create(context) {
    const options = context.options[0] || {};
    const browserDirInput = typeof options.browserDir === 'string' ? options.browserDir : '';
    if (path.isAbsolute(browserDirInput)) {
      throw new Error(`browserDir 必须是相对项目根的相对路径，不接受绝对路径：${browserDirInput}`);
    }
    const entries = Array.isArray(options.entries) ? options.entries : [];
    // 登记项逐条装配校验：file/property/description 必填非空字符串，缺用途说明点名拒绝
    //（登记即入口声明，含糊登记一律 fail-loud，不留半套登记面）。
    for (const entry of entries) {
      if (!entry || typeof entry !== 'object') {
        throw new TypeError('entries 登记项必须为对象：页面全局入口按「登记文件（file）+ 精确属性名（property）+ 用途说明（description）」逐条登记');
      }
      for (const field of ['file', 'property']) {
        if (typeof entry[field] !== 'string' || entry[field] === '') {
          throw new TypeError(`entries 登记项缺少 ${field}（必填非空字符串）：页面全局入口按「登记文件（file）+ 精确属性名（property）+ 用途说明（description）」逐条登记`);
        }
      }
      if (typeof entry.description !== 'string' || entry.description === '') {
        throw new TypeError(`entries 登记项 '${entry.property}' 缺少用途说明（description 必填）：请说明该页面全局入口的用途`);
      }
    }
    // 缺省空字符串：不检查任何文件（受检面由 browserDir 限定，之外是 Node 宿主侧）。
    if (!browserDirInput) return {};
    const filename = path.resolve(context.filename || context.getFilename());
    const projectRoot = i_projectRootOf(filename);
    const browserRoot = path.resolve(projectRoot || context.cwd || context.getCwd(), browserDirInput);
    if (!i_testPathInside(browserRoot, filename)) return {};
    const source = context.sourceCode || context.getSourceCode();
    // 登记按文件绑定：登记文件（项目根相对路径，posix 归一）+ 精确属性名精确匹配，
    // 登记入口仅在其登记文件内放行，其他文件写同名属性照报。
    const relativeFile = projectRoot
      ? path.relative(projectRoot, filename).split(path.sep).join('/')
      : path.basename(filename);
    const registeredHere = new Set(entries.filter(entry => entry.file === relativeFile).map(entry => entry.property));

    // 别名绑定：变量 → 页面全局根名。本文件 const/let 声明且初始化为根表达式（含链式别名）
    // 才登记；对别名重新赋值为非根表达式即断开。函数参数、跨文件传播不追踪（静态边界）。
    const f_aliasRoots = new Map();

    // 页面全局根判定：未声明的 window/globalThis/self 标识符、globalThis.window 链，
    // 或登记在案的本地别名；TS 断言包装解包后识别。返回根名或 null（null = 非页面全局）。
    const f_rootNameOf = (node) => {
      const inner = f_unwrapTs(node);
      if (!inner) return null;
      if (inner.type === 'Identifier') {
        if (f_ROOT_NAMES.has(inner.name) && f_unboundIdentifier(inner, source)) return 'window';
        const variable = f_binding(inner, source);
        if (variable && f_aliasRoots.has(variable)) return f_aliasRoots.get(variable);
        return null;
      }
      if (inner.type === 'MemberExpression') {
        const object = f_unwrapTs(inner.object);
        if (object && object.type === 'Identifier' && object.name === 'globalThis' && f_unboundIdentifier(object, source)) {
          return f_staticPropertyName(inner) === 'window' ? 'window' : null;
        }
      }
      return null;
    };

    // 本文件 const/let 声明且初始化为页面全局根表达式（含链式别名）→ 登记为别名绑定；
    // 解构、var、形参等形态不做根归因（静态边界）。
    const f_registerAlias = (declarator) => {
      if (!declarator.init || declarator.id.type !== 'Identifier') return;
      const declaration = declarator.parent;
      if (!declaration || (declaration.kind !== 'const' && declaration.kind !== 'let')) return;
      const variable = f_binding(declarator.id, source);
      if (!variable) return;
      const root = f_rootNameOf(declarator.init);
      if (root) f_aliasRoots.set(variable, root);
    };

    // 核对一条已确定属性名的页面全局写入（name 为全局属性名）：
    // 内置放行 → f_ 界线 → 登记门槛 → 已登记的级别核对（形态 + 句柄成员相干 + f_ 实现直挂）。
    // literalObject 非空时按对象字面量顶层成员键核级（只核顶层，更深层不递归）。
    const f_checkGlobalWrite = (name, { reportNode, valueNode = null, literalObject = null }) => {
      if (f_BROWSER_BUILTINS.has(name)) return;
      if (name.startsWith('f_')) {
        context.report({ node: reportNode, messageId: 'filePrivateGlobalExport', data: { name } });
        return;
      }
      if (!registeredHere.has(name)) {
        // 登记门槛先于级别门槛：未登记写入只报登记缺失，不叠加级别判定（避免一处双报）。
        context.report({ node: reportNode, messageId: 'unregisteredGlobalExport', data: { property: name } });
        return;
      }
      const handleLevel = i_accessLevelOf(name);
      if (handleLevel === '公开' && name.startsWith('_')) {
        // 既非公开（无前缀）也非 i_/t_ 的形态（双下划线历史暗道惯用名等）：测试专用入口必须 t_。
        context.report({ node: reportNode, messageId: 'unnamedLevelGlobalExport', data: { property: name } });
      }
      if (literalObject) {
        for (const property of literalObject.properties) {
          if (property.type !== 'Property') continue; // 展开成员属静态边界，不猜测键集
          const key = property.key;
          const keyName = key.type === 'Identifier' ? key.name
            : (key.type === 'Literal' && typeof key.value === 'string') ? key.value : null;
          if (!keyName) continue;
          if (keyName.startsWith('f_')) {
            // f_ 键是文件私有界线：对象字面量顶层成员键不得出现在导出面上。
            context.report({ node: key, messageId: 'filePrivateGlobalExport', data: { name: keyName } });
            continue;
          }
          if (/^[A-Z]/.test(keyName)) continue; // PascalCase 键是框架协议分派名，不核级
          const memberLevel = i_accessLevelOf(keyName);
          if ((memberLevel === 'i_' || memberLevel === 't_') && memberLevel !== handleLevel) {
            // 显式 i_/t_ 键须与句柄受众同级：无前缀键随句柄不核级（返回面相干·读法 B 同口径）。
            context.report({
              node: key,
              messageId: 'globalHandleLevelExceed',
              data: { handle: name, handleLevel, member: keyName, memberLevel },
            });
          }
        }
        return;
      }
      // f_ 实现直挂全局：值侧为 f_ 前缀标识符引用（诊断落在被挂的实现引用节点）。
      const value = f_unwrapTs(valueNode);
      if (value && value.type === 'Identifier' && value.name.startsWith('f_')) {
        context.report({ node: value, messageId: 'filePrivateGlobalExport', data: { name: value.name } });
      }
    };

    // 赋值/更新表达式左端与 Object.assign/defineProperty 首参共用的成员写入入口：
    // 属性名可静态确定则走登记与级别核对，不可确定报 unstaticGlobalWrite。
    const f_checkMemberWrite = (member, { valueNode = null, literalObject = null } = {}) => {
      const root = f_rootNameOf(member.object);
      if (!root) return;
      const name = f_staticPropertyName(member);
      if (name === null) {
        context.report({ node: member, messageId: 'unstaticGlobalWrite' });
        return;
      }
      f_checkGlobalWrite(name, { reportNode: member, valueNode, literalObject });
    };

    return {
      VariableDeclarator(node) {
        f_registerAlias(node);
      },

      AssignmentExpression(node) {
        if (node.left.type === 'Identifier') {
          // 别名重新赋值：右端仍是页面全局根则延续别名，否则断开（重新赋值即断开）。
          const variable = f_binding(node.left, source);
          if (variable && f_aliasRoots.has(variable)) {
            const root = f_rootNameOf(node.right);
            if (root) f_aliasRoots.set(variable, root);
            else f_aliasRoots.delete(variable);
          }
          return;
        }
        if (node.left.type === 'MemberExpression') {
          f_checkMemberWrite(node.left, { valueNode: node.right, literalObject: f_unwrapTs(node.right)?.type === 'ObjectExpression' ? f_unwrapTs(node.right) : null });
        }
      },

      UpdateExpression(node) {
        if (node.argument.type === 'MemberExpression') f_checkMemberWrite(node.argument);
      },

      CallExpression(node) {
        const callee = node.callee;
        if (callee.type !== 'MemberExpression' || callee.computed) return;
        const object = f_unwrapTs(callee.object);
        if (!object || object.type !== 'Identifier' || object.name !== 'Object' || !f_unboundIdentifier(object, source)) return;
        const method = f_staticPropertyName(callee);
        if (method === 'assign' && node.arguments.length >= 2) {
          if (!f_rootNameOf(node.arguments[0])) return;
          const literals = [];
          for (const argument of node.arguments.slice(1)) {
            const inner = f_unwrapTs(argument);
            if (inner && inner.type === 'ObjectExpression' && !inner.properties.some(property => property.type === 'SpreadElement')) {
              literals.push(inner);
            } else {
              // 非字面量来源：全局导出面无法静态枚举，指引用字面量写法或登记精确属性名。
              context.report({ node: argument, messageId: 'unstaticGlobalWrite' });
              return;
            }
          }
          for (const literal of literals) {
            for (const property of literal.properties) {
              if (property.type !== 'Property') continue;
              const key = property.key;
              const keyName = key.type === 'Identifier' ? key.name
                : (key.type === 'Literal' && typeof key.value === 'string') ? key.value : null;
              if (!keyName) continue;
              // Object.assign 的字面量键逐个成为页面全局属性：走同一套内置/界线/登记核对。
              f_checkGlobalWrite(keyName, { reportNode: key });
            }
          }
          return;
        }
        if (method === 'defineProperty' && node.arguments.length >= 2) {
          if (!f_rootNameOf(node.arguments[0])) return;
          const evaluated = i_evaluateStaticString(node.arguments[1], source, filename);
          if (!evaluated.resolved || typeof evaluated.value !== 'string') {
            context.report({ node: node.arguments[1], messageId: 'unstaticGlobalWrite' });
            return;
          }
          f_checkGlobalWrite(evaluated.value, { reportNode: node.arguments[1] });
          // 描述对象是 value/get/set 等属性描述符协议形态，不做成员核级（静态边界）。
        }
      },

      MemberExpression(node) {
        // 写入位置的成员由写入检查负责，delete 属静态边界，均不叠加消费诊断。
        const parent = node.parent;
        if (parent
          && ((parent.type === 'AssignmentExpression' && parent.left === node)
            || (parent.type === 'UpdateExpression' && parent.argument === node)
            || (parent.type === 'UnaryExpression' && parent.operator === 'delete'))) return;
        if (!f_rootNameOf(node.object)) return;
        const name = f_staticPropertyName(node);
        if (!name || !name.startsWith('t_')) return;
        // 生产浏览器源码消费 t_ 入口：级别由名称自声明，与是否登记无关。
        context.report({ node, messageId: 'testOnlyGlobalConsumed', data: { property: name, file: relativeFile } });
      },
    };
  },
};
