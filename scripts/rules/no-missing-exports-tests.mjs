// atb/no-missing-exports-tests — 检查 npm 包的每个公开入口的对外方法是否有对应测试用例。
// 现有检查从用例出发确认它走了公开入口；新增导出路径或公开方法后，没有用例使用也能通过
// 检查。本规则反向核对：从清单 exports 枚举公开入口（显式子路径与通配符，条件导出取标准
// 条件的可解析目标），识别每个入口对外提供的可调用成员——命名函数、默认导出的函数，以及
// 默认导出对象和公开类中字面键的静态可识别公开方法；包内重导出追踪到真实实现，不执行受检
// 模块。测试证据只采纳 testDir 的 export 分区内按约定命名（<入口文件名去扩展名>-<后缀>
// -tests.(mjs|ts|mts|cts)，后缀非空，同一入口可按不同后缀拆分多文件，约定单一来源见
// lib/naming-conventions.mjs）的用例：用例实际调用该方法，或经
// 用例实际调用的辅助函数间接调用（本地与跨文件 helper，按调用实参绑定形参）才算；只导入、
// 只读取成员、只在注释中提到方法、只断言 package.json 中有该路径均不算。一个方法有用例不能
// 替代同入口其他方法；缺少用例时按具体 exports 子路径和方法名报告。对静态无法解析的公开
// 入口（目标缺失、通配无法展开）或成员（export *、未知展开、计算键、解析失败），给出可
// 定位的提示供维护者核对，不静默放过。
// 锚点为包根的根配置（eslint.config.mjs / eslint.config.ts——挂在可选 parser 上的规则在未接线
// 时静默失效，违背 fail-loud），自锚定包根，报告落在根配置的 Program 节点；无根配置文件的项目
// 不接线本规则。testDir 为相对仓库根的相对路径（前提约束：ESLint 运行目录必须在仓库根），
// packageJsonPath 为相对包根的相对路径，两者绝对传入即抛（fail-loud，防配置错误静默失效）。
import path from 'node:path';
import { i_projectRootOf } from '../lib/attributions.mjs';
import { i_exportsEntries, i_exportsInfo, i_entryMembers, i_exportsTestFiles, i_invocationEvidence } from '../lib/exports-test-analysis.mjs';
import { i_ROOT_CONFIGS } from '../lib/naming-conventions.mjs';

const DEFAULT_TEST_DIR = 'scripts/tests';

export default {
 meta: {
  type: 'problem',
  docs: { description: '每个公开入口的对外方法必须有对应测试用例：从清单 exports 枚举入口（显式子路径与通配符），识别命名函数、默认导出函数与默认导出对象/公开类的静态可识别方法（追踪重导出，不执行模块），只采纳 export 分区内约定命名文件中经实际调用（直接或经实际调用的辅助函数）的证据；缺少用例按子路径和方法名报告，无法静态解析的入口或成员给出可定位提示' },
  schema: [{
   type: 'object',
   properties: {
    testDir: { type: 'string' },
    packageJsonPath: { type: 'string' },
   },
   additionalProperties: false,
  }],
  messages: {
   missingExportsMethod: "公开入口 '{{subpath}}' 的公开方法 '{{method}}' 缺少测试证据：在 testDir 的 export 分区按约定命名（入口文件名去扩展名-后缀-tests.mjs）的文件内实际调用该方法（直接调用或经实际调用的辅助函数），仅导入、只读成员、注释提及或断言清单不算",
   unresolvableEntry: "公开入口 '{{subpath}}' 无法静态解析：{{detail}}。请人工核对该入口公开方法的测试覆盖",
   unresolvableMembers: "公开入口 '{{subpath}}' 存在无法静态识别的导出成员：{{detail}}。请人工核对该入口是否有公开方法缺少测试",
  },
 },

 create(context) {
  const options = context.options[0] || {};
  // 锚点：包根的根配置（eslint.config.mjs 与 eslint.config.ts 双形态，约定见 naming-conventions）；
  // 其他文件不受检，包外文件不受检。
  const filename = path.resolve(context.filename || context.getFilename());
  const root = i_projectRootOf(filename);
  if (root === null) return {};
  if (!i_ROOT_CONFIGS.includes(path.relative(root, filename).split(path.sep).join('/'))) return {};
  // packageJsonPath：清单路径（相对包根，与工厂同名入参桥接），绝对传入即抛。
  const packageJsonPathInput = options.packageJsonPath || 'package.json';
  if (path.isAbsolute(packageJsonPathInput)) {
   throw new Error(`packageJsonPath 必须是相对包根的相对路径，不接受绝对路径：${packageJsonPathInput}`);
  }
  // testDir：相对仓库根的相对路径（缺省 scripts/tests，家族同名同语义），绝对传入即抛。
  const cwd = context.cwd || context.getCwd();
  const testDirInput = options.testDir || DEFAULT_TEST_DIR;
  if (path.isAbsolute(testDirInput)) {
   throw new Error(`testDir 必须是相对仓库根的相对路径（前提约束：ESLint 运行目录必须在仓库根），不接受绝对路径：${testDirInput}`);
  }
  const testDir = path.resolve(cwd, testDirInput);
  const parser = context.languageOptions && context.languageOptions.parser;

  return {
   Program(programNode) {
    let info;
    try {
     info = i_exportsInfo(root, packageJsonPathInput);
    } catch {
     // 清单不可读时无入口面可枚举，不设要求（与配置守护的「存在才要求」口径一致）。
     return;
    }
    const entries = i_exportsEntries(root, info);
    for (const entry of entries) {
     if (entry.problem) {
      context.report({ node: programNode, messageId: 'unresolvableEntry', data: { subpath: entry.subpath, detail: entry.problem } });
      continue;
     }
     const { requirements, unresolvable } = i_entryMembers(root, entry.targets, parser, info);
     if (unresolvable.length > 0) {
      context.report({ node: programNode, messageId: 'unresolvableMembers', data: { subpath: entry.subpath, detail: unresolvable.join('；') } });
     }
     if (requirements.length === 0) continue;
     const covering = i_exportsTestFiles(testDir, entry.base);
     const covered = covering.length > 0
      ? i_invocationEvidence(root, info, covering, entry.targets, parser)
      : { nodes: new Set(), names: new Set(), exhausted: false };
     if (covered.exhausted) {
      context.report({ node: programNode, messageId: 'unresolvableMembers', data: { subpath: entry.subpath, detail: '覆盖文件静态分析超出预算，请收敛用例或辅助函数调用链' } });
     }
     for (const requirement of requirements) {
      if (covered.nodes.has(requirement.node) || covered.names.has(requirement.name)) continue;
      context.report({ node: programNode, messageId: 'missingExportsMethod', data: { subpath: entry.subpath, method: requirement.name } });
     }
    }
   },
  };
 },
};
