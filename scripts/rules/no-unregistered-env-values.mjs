// 环境变量登记制（REQ-20261217-002）：process.env 是运行配置进代码的统一入口，却不经任何
// 函数签名或模块接口，静态上只是一处成员访问——谁都能随手新增一个环境变量而不被分析、评审、
// 合回任何环节察觉。本规则按「变量名 + 用途说明」登记制核对一切 process.env 的读取
//（登记清单在规则选项 entries，项目级生效）：
// - 按名读取（点访问、字面量方括号键、无插值模板键、可选链、解构取值含默认值与重命名）逐名
//   核对登记，未登记报 unregisteredEnvValue，同一变量多处读取逐处报告；
// - 整体读取与展开（整体赋值、实参传递、对象展开、in 存在性检查、带剩余成员的解构）拿不到
//   具体变量名，整条报一次 wholeEnvRead，指引改写为按变量名逐个读取并登记，并说明行内豁免口径；
// - 动态键读取（let 变量、函数形参等无法静态确定的方括号键）报 unstaticEnvRead，与未登记
//   诊断不混淆。
// 登记项 name / description 必填非空字符串，重复登记同一变量名在装配时明确报错（fail-loud，
// 不留半套登记面）；已登记变量名精确匹配（区分大小写）放行。登记清单所在的根配置文件自身
// 不受检（与插件既有根配置内置识别 i_ROOT_CONFIGS 同一口径）；TS 家族的断言/非空/satisfies
// 包装解包后识别；本文件的局部变量、参数与导入遮蔽 process 后的一切访问不检查（静态边界，
// 不猜测绑定指向）；普通对象的 env 属性成员访问不是 process.env，不检查。测试代码与生产代码
// 统一检查，规则不提供任何排除配置；具名写入、更新与删除同样核对；只做静态
// 分析，不执行受检代码，不提供自动修复。
import path from 'node:path';
import { i_evaluateStaticString, i_projectRootOf } from '../lib/attributions.mjs';
import { i_ROOT_CONFIGS } from '../lib/naming-conventions.mjs';

// TS 家族的断言/非空/satisfies 包装：逐层解包后识别 process.env（与 config.mjs 同一 typescript-eslint 解析面）。
const f_TS_WRAPPERS = new Set(['TSAsExpression', 'TSTypeAssertion', 'TSNonNullExpression', 'TSSatisfiesExpression']);

// 私有：解包 TS 断言/非空/satisfies 包装（可叠层），返回内层表达式。
const f_unwrapTs = (node) => {
  let current = node;
  while (current && f_TS_WRAPPERS.has(current.type)) current = current.expression;
  return current;
};

// 私有：成员属性的静态名（非计算属性的标识符名、字符串字面量、无插值模板）；不可确定返回 null。
const f_staticPropertyName = (member) => {
  if (!member.computed) return member.property.type === 'Identifier' ? member.property.name : null;
  const key = member.property;
  if (key.type === 'Literal' && typeof key.value === 'string') return key.value;
  if (key.type === 'TemplateLiteral' && key.expressions.length === 0) return key.quasis[0].value.cooked;
  return null;
};

export default {
  meta: {
    type: 'problem',
    docs: { description: '环境变量按「变量名 + 用途说明」登记后才能读取：process.env 的按名读取（点访问、字面量方括号键、无插值模板键、可选链、解构取值）逐名核对登记清单 entries，未登记读取、整体读取与展开、动态键读取分别给出可操作诊断；测试代码与生产代码统一检查，登记项目级生效，精确匹配区分大小写' },
    schema: [{
      type: 'object',
      properties: {
        entries: { type: 'array', items: { type: 'object' }, default: [] },
      },
      additionalProperties: false,
    }],
    messages: {
      unregisteredEnvValue: "环境变量 '{{name}}' 未登记，请先加入清单：在规则配置 entries 清单按 { name, description } 登记变量名与用途说明",
      wholeEnvRead: '整体读取 process.env 无法核对具体变量名：请改写为按变量名逐个读取并在 entries 清单登记；确需整体读取的位置用行内豁免——上一行写 eslint-disable-next-line atb/no-unregistered-env-values -- 并写明理由',
      unstaticEnvRead: '环境变量名无法静态确定：请改为字面量键读取（点访问或字面量方括号键）并在 entries 清单登记，或登记可静态确定的精确变量名',
    },
  },

  create(context) {
    const options = context.options[0] || {};
    const entries = Array.isArray(options.entries) ? options.entries : [];
    // 登记项逐条装配校验：name / description 必填非空字符串，重复登记同一变量名拒绝装配
    // （登记即「变量名 + 用途说明」的声明，含糊登记一律 fail-loud，不留半套登记面）。
    const registered = new Set();
    for (const entry of entries) {
      if (!entry || typeof entry !== 'object') {
        throw new TypeError('entries 登记项必须为对象：环境变量按「变量名（name）+ 用途说明（description）」逐条登记');
      }
      if (typeof entry.name !== 'string' || entry.name === '') {
        throw new TypeError('entries 登记项缺少变量名（name，必填非空字符串）：每项登记须写明读取的环境变量名');
      }
      if (typeof entry.description !== 'string' || entry.description === '') {
        throw new TypeError(`entries 登记项 '${entry.name}' 缺少用途说明（description 必填非空字符串）：请说明该环境变量的用途`);
      }
      if (registered.has(entry.name)) {
        throw new TypeError(`entries 重复登记变量名 '${entry.name}'：同一变量名只能登记一次，请合并用途说明`);
      }
      registered.add(entry.name);
    }

    // 根配置文件自身不受检（登记清单所在地，与插件既有根配置内置识别同一口径）。
    const filename = context.filename || context.getFilename();
    const projectRoot = i_projectRootOf(filename);
    const repoRelative = projectRoot
      ? path.relative(projectRoot, filename).split(path.sep).join('/')
      : path.basename(filename);
    if (i_ROOT_CONFIGS.includes(repoRelative)) return {};

    const source = context.sourceCode || context.getSourceCode();

    // 私有：标识符是否未被本文件声明遮蔽（作用域链无绑定——Node 全局 process 无 defs 或完全
    // 无绑定都算未遮蔽；文件内 const/参数/导入遮蔽则必有绑定）。遮蔽后不猜测绑定指向。
    const f_unshadowed = (identifier) => {
      for (let scope = source.getScope(identifier); scope; scope = scope.upper) {
        const binding = scope.set.get(identifier.name);
        if (binding) return binding.defs.length === 0;
      }
      return true;
    };

    // 私有：节点是否为未遮蔽的 process.env 表达式（成员键 env 静态可定，对象是未遮蔽的 process）。
    const f_isProcessEnv = (node) => {
      if (!node || node.type !== 'MemberExpression') return false;
      if (f_staticPropertyName(node) !== 'env') return false;
      const object = f_unwrapTs(node.object);
      return Boolean(object && object.type === 'Identifier' && object.name === 'process' && f_unshadowed(object));
    };

    // 私有：process.env 引用是否被外层成员访问当作对象消费（含 TS 包装中转）——该读取由外层
    // 成员节点负责核对，本节点不重复报告。
    const f_consumedByMemberObject = (node) => {
      let current = node;
      while (current.parent && f_TS_WRAPPERS.has(current.parent.type)) current = current.parent;
      const parent = current.parent;
      return Boolean(parent && parent.type === 'MemberExpression' && parent.object === current);
    };

    // 私有：按登记清单核对一个已确定变量名的读取（精确匹配，区分大小写）。
    const f_checkNamedRead = (name, reportNode) => {
      if (!registered.has(name)) {
        context.report({ node: reportNode, messageId: 'unregisteredEnvValue', data: { name } });
      }
    };

    // 私有：核对一个从 process.env 解构的对象模式——带剩余成员（...rest）整条按整体读取报
    // 一次（不逐名核对也不叠加未登记诊断）；其余成员逐名核对，键名无法静态确定报 unstaticEnvRead。
    const f_checkObjectPattern = (pattern, wholeNode) => {
      if (pattern.properties.some(property => property.type === 'RestElement')) {
        context.report({ node: wholeNode, messageId: 'wholeEnvRead' });
        return;
      }
      for (const property of pattern.properties) {
        if (property.type !== 'Property') continue;
        const key = property.key;
        let name = null;
        if (!property.computed && key.type === 'Identifier') name = key.name;
        else if (key.type === 'Literal' && typeof key.value === 'string') name = key.value;
        else if (key.type === 'TemplateLiteral' && key.expressions.length === 0) name = key.quasis[0].value.cooked;
        if (name === null && property.computed) {
          const evaluated = i_evaluateStaticString(key, source);
          if (evaluated.resolved) name = evaluated.value;
        }
        if (name === null) {
          context.report({ node: key, messageId: 'unstaticEnvRead' });
          continue;
        }
        f_checkNamedRead(name, key);
      }
    };

    return {
      MemberExpression(node) {
        const parent = node.parent;
        // 具名访问统一核对登记，覆盖读取、写入、更新和删除。
        if (f_isProcessEnv(f_unwrapTs(node.object))) {
          const literalName = f_staticPropertyName(node);
          const evaluated = literalName === null ? i_evaluateStaticString(node.property, source) : null;
          const name = evaluated?.resolved ? evaluated.value : literalName;
          if (name === null) {
            context.report({ node, messageId: 'unstaticEnvRead' });
          } else {
            f_checkNamedRead(name, node);
          }
          return;
        }
        // 整体读取：节点本身就是未遮蔽的 process.env 引用——被外层成员当对象消费的读取已由
        // 外层负责；解构按对象模式核对（带剩余成员整条报整体读取）；其余位置按整体读取报一次。
        if (!f_isProcessEnv(node) || f_consumedByMemberObject(node)) return;
        if (parent?.type === 'AssignmentExpression' && parent.left === node && parent.operator === '=') return;
        if (parent && parent.type === 'VariableDeclarator' && parent.init === node) {
          if (parent.id.type === 'ObjectPattern') {
            f_checkObjectPattern(parent.id, node);
            return;
          }
          context.report({ node, messageId: 'wholeEnvRead' });
          return;
        }
        if (parent && parent.type === 'AssignmentExpression' && parent.right === node && parent.left.type === 'ObjectPattern') {
          f_checkObjectPattern(parent.left, node);
          return;
        }
        context.report({ node, messageId: 'wholeEnvRead' });
      },
    };
  },
};
