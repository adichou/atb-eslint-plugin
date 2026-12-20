// atb/no-undeclared-env-vars — 未声明环境变量的读写检查（「先声明再使用」undeclared 家族第三条）。
// 声明清单放所属包 package.json 的自定义字段 atb.envVars（字符串数组，逐名精确匹配）：
// 项目登记允许使用的变量清单，代码读写清单外的变量名即报 error——环境变量与依赖、测试入口
// 一样先登记再使用；要加新变量，先把名字加进清单。
// 项目根自锚定：受检文件向上找最近 package.json 即所属包根（与依赖规则同口径），monorepo
// 各包按自身清单自查；不落在任何包内的文件不受检。清单缺失或没有 atb 字段视为空清单
// （任何使用都未声明）；清单存在但形态非法（非数组或含非字符串项）在装配时明确抛 TypeError
// 并点名 atb.envVars 的形态要求，不静默当作空清单。
// 检查形态（SPEC-01）：凡可静态确定变量名的读取与写入都算使用，逐处报告——点访问读写
//（含 =/+=/??= 等赋值与 delete）、方括号字面量（读写同口径）、可解析常量键（与依赖规则解析
// 动态导入说明符同一口径，复用 attributions 的静态字符串求值）、解构读取（声明与赋值两种形态）。
// 每处未声明使用报一条 error，消息包含变量名（messageId undeclaredEnvVar）。
// 静态边界（SPEC-05，README 如实声明，不是放行许可）：动态键且不可解析（process.env[变量]、
// [函数调用结果]）、整对象操作（Object.keys/entries/values、展开、整体传参、for-in）、
// 别名链（globalThis.process / global.process、先存局部变量再按别名访问）、经 node:process 等
// 导入产生的本地 process 绑定，均不报告。局部同名绑定（参数、变量、导入）遮蔽 process 时
// 不检查——影子对象不是真实进程环境；遮蔽判定按绑定归因：作用域链上有用户代码声明的
// process 绑定（含 import）才算影子，配置声明的全局 process（无定义源）仍是真实进程环境。
// 检查只读受检源码与所属包清单，不执行受检代码。
import fs from 'litenvi-node/lite-fs.mjs';
import path from 'node:path';
import { i_evaluateStaticString, i_projectRootOf } from '../lib/attributions.mjs';

// 声明清单（进程级缓存，按项目根独立缓存）：缺失/无 atb 字段按空清单，形态非法在装配时抛错。
// 独立缓存 Map，不复用依赖规则的 __atbManifestCache（其缓存形态与依赖三级清单耦合）。
const envListCache = globalThis.__atbEnvListCache || (globalThis.__atbEnvListCache = new Map());

function f_envListOf(root) {
  if (envListCache.has(root)) return envListCache.get(root);
  let manifest = {};
  try {
    manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  } catch {
    manifest = {};
  }
  const field = manifest && typeof manifest.atb === 'object' && manifest.atb !== null ? manifest.atb.envVars : undefined;
  if (field !== undefined) {
    if (!Array.isArray(field) || field.some(item => typeof item !== 'string')) {
      throw new TypeError('package.json 的 atb.envVars 必须是字符串数组（环境变量名清单），形如 "atb": { "envVars": ["ATB_X"] }；清单存在但形态非法时不能静默当作空清单');
    }
  }
  const declared = new Set(Array.isArray(field) ? field : []);
  envListCache.set(root, declared);
  return declared;
}

export default {
  meta: {
    type: 'problem',
    docs: { description: '未声明环境变量的读写检查：代码读写清单外的 process.env 变量名即报，清单在所属包 package.json 的 atb.envVars 字段' },
    schema: [],
    messages: {
      undeclaredEnvVar: '未声明环境变量：{{name}} 未登记在所属包 package.json 的 atb.envVars 清单，先把变量名加入清单再读写',
    },
  },

  create(context) {
    const filename = path.resolve(context.filename || context.getFilename());
    // 项目根自锚定：受检文件向上找最近 package.json；不落在任何包内的文件不受检。
    const projectRoot = i_projectRootOf(filename);
    if (projectRoot === null) return {};
    // 装配时读取并校验清单形态（非法抛 TypeError 点名 atb.envVars），不静默放行。
    const declared = f_envListOf(projectRoot);
    const sourceCode = context.sourceCode || context.getSourceCode();

    // 遮蔽判定：作用域链上有用户代码声明的 process 绑定（变量/参数/导入等，defs 非空）即影子，
    // 跳过检查；配置声明的全局 process（无定义源）与未声明引用不算影子，仍是真实进程环境。
    function f_isProcessShadowed(identifier) {
      let scope = sourceCode.getScope(identifier);
      while (scope) {
        const binding = scope.set && scope.set.get('process');
        if (binding) return binding.defs.length > 0;
        scope = scope.upper;
      }
      return false;
    }

    // node 是否是「process.env」成员链（点访问 env；遮蔽的 process 不是真实进程环境）。
    function f_isProcessEnvMember(node) {
      if (!node || node.type !== 'MemberExpression' || node.computed) return false;
      if (node.property.type !== 'Identifier' || node.property.name !== 'env') return false;
      if (node.object.type !== 'Identifier' || node.object.name !== 'process') return false;
      return !f_isProcessShadowed(node.object);
    }

    // 解析成员/属性键为静态变量名：点访问 Identifier、方括号字面量与可解析常量键（同一口径）；
    // 解析失败（动态键）返回 null，由调用方按静态边界跳过。
    function f_staticPropertyName(computed, key) {
      if (!computed && key.type === 'Identifier') return key.name;
      if (!computed && key.type === 'Literal' && typeof key.value === 'string') return key.value;
      if (computed) {
        const evaluated = i_evaluateStaticString(key, sourceCode);
        if (evaluated.resolved) return evaluated.value;
      }
      return null;
    }

    function f_reportIfUndeclared(node, name) {
      if (declared.has(name)) return;
      context.report({ node, messageId: 'undeclaredEnvVar', data: { name } });
    }

    // 解构读取：ObjectPattern 逐顶层属性取键名（改名、默认值同一口径按键判定）；
    // RestElement 收集的是无名余量，不点名变量，跳过。
    function f_checkPatternProperties(pattern) {
      for (const property of pattern.properties) {
        if (property.type !== 'Property') continue;
        const name = f_staticPropertyName(property.computed, property.key);
        if (name !== null) f_reportIfUndeclared(property, name);
      }
    }

    return {
      MemberExpression(node) {
        // process.env 本体（整对象传参、展开、枚举）不点名任何变量，不在此报告；
        // 其上的具名成员（process.env.X、process.env['X']、process.env[KEY]）读、写同口径判定。
        if (f_isProcessEnvMember(node)) return;
        if (!f_isProcessEnvMember(node.object)) return;
        const name = f_staticPropertyName(node.computed, node.property);
        if (name !== null) f_reportIfUndeclared(node, name);
      },
      VariableDeclarator(node) {
        if (node.id.type !== 'ObjectPattern') return;
        if (!f_isProcessEnvMember(node.init)) return;
        f_checkPatternProperties(node.id);
      },
      AssignmentExpression(node) {
        // 赋值解构（({ X } = process.env)）与声明解构同一口径；普通成员赋值已由 MemberExpression 覆盖。
        if (node.left.type !== 'ObjectPattern') return;
        if (!f_isProcessEnvMember(node.right)) return;
        f_checkPatternProperties(node.left);
      },
    };
  },
};
