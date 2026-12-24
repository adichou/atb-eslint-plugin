// atb/no-missing-exports-tests — 检查 npm 包的每个公开入口的对外方法是否有对应测试用例。
// 现有检查从用例出发确认它走了公开入口；新增导出路径或公开方法后，没有用例使用也能通过
// 检查。本规则反向核对：从清单 exports 枚举公开入口（显式子路径与通配符，条件导出取标准
// 条件的可解析目标），识别每个入口对外提供的成员——命名函数、默认导出的函数，默认导出对象
// 和公开类中字面键的静态可识别公开方法，以及默认导出对象上的访问器（get）与只读数据属性
//（REQ-20261222-002 SPEC-02）；包内重导出追踪到真实实现，不执行受检模块。成员按访问级别前缀
// 分类（naming-conventions 的 i_accessLevelOf，REQ-20261222-001）：无前缀公开成员与 t_ 测试专用
// 成员要求证据；i_ 包内协作成员不要求证据也不报错（访问级别纪律规定测试不得调用生产侧 i_，
// 这类成员无法合规取证）；越级导出的 f_ 成员归 no-wrong-access-level 等规则处理，本规则不重复
// 报告。测试证据只采纳 testDir 的 export 分区内按统一命名（以 .test.(mjs|ts|mts|cts) 结尾、
// 后缀段可省，前缀锚为入口文件名去扩展名，即 <入口>.test.(ext) 或 <入口>-<后缀段>.test.(ext)，
// 同一入口可按不同后缀拆分多文件，约定单一来源见 lib/naming-conventions.mjs，
// BUG-20261224-002）的用例：可调用成员须实际调用（直接调用或经
// 实际调用的辅助函数间接调用，本地与跨文件 helper，按调用实参绑定形参），ESM 默认导入入口
// 模块后的「默认导入名.成员」调用与具名导入同等采信（REQ-20261222-002 SPEC-01）；访问器
//（get）与只读数据属性的读取即构成证据，可调用成员的成员读取不算（SPEC-02）；只导入、只在
// 注释中提到方法、只断言 package.json 中有该路径均不算。一个方法有用例不能替代同入口其他
// 方法；缺少用例时按具体 exports 子路径和方法名报告。对静态无法解析的公开入口（目标缺失、
// 通配无法展开）或成员（export *、未知展开、计算键、解析失败），给出可定位的提示供维护者
// 核对，不静默放过。
// 递归命名校验（BUG-20261224-002）：export 分区内（含任意深度子目录，跳过 node_modules 与
// 点号目录）凡属旧命名形态（-test. 连字符单数与 -tests. 连字符复数）的测试文件，逐个独立报告
// 命名诊断并附相对仓库根的 POSIX 相对路径；命名校验按文件名判定、不解析内容，与覆盖核对分别
// 执行——错名文件不计入覆盖，即使入口方法已由合规用例覆盖也不省略；点分形态文件（.test.，
// 含非守护名文件）一律放行，不再核前缀是否对应已识别的入口名。例外：包身份为 litenvi-node
//（清单 name/type/exports 形状校验与模块豁免侧同一套，REQ-20261222-002 SPEC-03）时，原生对照
// 守护文件不判错名——新形态 native-reference[-<后缀>].test.<ext>，及过渡期并存的两种旧形态
//（旧统一命名 native-reference-<后缀>-test.<ext> 与旧点分 native-reference.test.<ext>，
// 识别谓词与角色授权共用）；不开放项目例外配置。非测试形态的文件（分区内共享 helper 等）
// 不参与命名校验。
// 锚点为包根的根配置（eslint.config.mjs / eslint.config.ts——挂在可选 parser 上的规则在未接线
// 时静默失效，违背 fail-loud），自锚定包根，报告落在根配置的 Program 节点；无根配置文件的项目
// 不接线本规则。testDir 为相对仓库根的相对路径（前提约束：ESLint 运行目录必须在仓库根），
// packageJsonPath 为相对包根的相对路径，两者绝对传入即抛（fail-loud，防配置错误静默失效）。
import path from 'node:path';
import { i_projectRootOf } from '../lib/attributions.mjs';
import { i_isLitenviNodeManifest, i_isNativeReferenceGuardName } from '../lib/test-module-exceptions.mjs';
import { i_exportsEntries, i_exportsInfo, i_entryMembers, i_exportsPartitionFiles, i_exportsTestFiles, i_invocationEvidence } from '../lib/exports-test-analysis.mjs';
import { i_ROOT_CONFIGS, i_isLegacyCoverTestName } from '../lib/naming-conventions.mjs';

const DEFAULT_TEST_DIR = 'scripts/tests';

export default {
 meta: {
  type: 'problem',
  docs: { description: '每个公开入口的对外方法必须有对应测试用例：从清单 exports 枚举入口（显式子路径与通配符），识别命名函数、默认导出函数与默认导出对象/公开类的静态可识别方法及访问器与只读数据属性（追踪重导出，不执行模块），成员按访问级别区分——无前缀与 t_ 成员要求证据，i_ 包内成员不要求也不报，越级导出的 f_ 成员归访问级别规则，只采纳 export 分区内统一命名（以 .test.mjs 结尾、后缀段可省，前缀为入口名，如 <入口>.test.mjs / <入口>-<后缀段>.test.mjs）文件中的证据：可调用成员经实际调用（直接或经实际调用的辅助函数），ESM 默认导入入口模块后的成员调用与具名导入同等采信，访问器（get）与只读数据属性的读取即算；缺少用例按子路径和方法名报告，分区内的旧命名（-test.、-tests.）测试文件逐个报告相对路径（litenvi-node 身份的 native-reference 守护名不判错名），无法静态解析的入口或成员给出可定位提示' },
  schema: [{
   type: 'object',
   properties: {
    testDir: { type: 'string' },
    packageJsonPath: { type: 'string' },
   },
   additionalProperties: false,
  }],
  messages: {
   missingExportsMethod: "公开入口 '{{subpath}}' 的公开方法 '{{method}}' 缺少测试证据：在 testDir 的 export 分区按统一命名（以 .test.mjs 结尾、后缀段可省，前缀为入口文件名去扩展名，如 <入口>.test.mjs / <入口>-<后缀段>.test.mjs）的文件内实际调用该方法（直接调用或经实际调用的辅助函数），访问器（get）与只读数据属性的读取即算；仅导入、注释提及或断言清单不算",
   exportsTestNaming: "export 分区测试文件 '{{file}}' 不符合统一命名（以 .test.mjs 结尾）：旧命名（-test.、-tests. 连字符形态）判错名，错名文件不计入覆盖",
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
    // 递归命名校验（与覆盖核对分别执行）：export 分区内旧命名形态（-test. 与 -tests.）的文件
    // 逐个报告，附相对仓库根的 POSIX 相对路径；点分形态（含非守护名文件）一律放行，不再核前缀
    // 是否对应已识别入口名；非测试形态的文件（共享 helper 等）不参与。
    const partition = path.join(testDir, 'export');
    for (const file of i_exportsPartitionFiles(partition)) {
     const name = path.basename(file);
     if (!i_isLegacyCoverTestName(name)) continue;
     // litenvi-node 身份的原生对照守护文件不判错名（REQ-20261222-002 SPEC-03）：包身份校验与
     // 守护名识别均与模块豁免侧（test-module-exceptions）同一套，识别口径一致；旧形态守护名在
     // 过渡期继续放行（BUG-20261224-002）；其他项目或非守护名文件照报。
     if (i_isLitenviNodeManifest(info.manifest) && i_isNativeReferenceGuardName(name)) continue;
     context.report({ node: programNode, messageId: 'exportsTestNaming', data: { file: path.relative(root, file).split(path.sep).join('/') } });
    }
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
      : { nodes: new Set(), names: new Set(), readNames: new Set(), exhausted: false };
     if (covered.exhausted) {
      context.report({ node: programNode, messageId: 'unresolvableMembers', data: { subpath: entry.subpath, detail: '覆盖文件静态分析超出预算，请收敛用例或辅助函数调用链' } });
     }
     for (const requirement of requirements) {
      if (covered.nodes.has(requirement.node) || covered.names.has(requirement.name)) continue;
      // 同一实现共享证据：调用组内任一公开名即为同一实现取证（如 default 与具名导出同函数）。
      if (requirement.sharedNames?.some((name) => covered.names.has(name))) continue;
      // 只读成员（访问器 get 与只读数据属性，REQ-20261222-002 SPEC-02）：用例读取即构成证据。
      if (requirement.readable && covered.readNames.has(requirement.name)) continue;
      context.report({ node: programNode, messageId: 'missingExportsMethod', data: { subpath: entry.subpath, method: requirement.name } });
     }
    }
   },
  };
 },
};
