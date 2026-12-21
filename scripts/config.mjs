// atb-eslint-plugin 公共配置工厂：createConfig(options) 组合 atb 规则集，按「仓库布局契约 v2」
// 产出 flat config 数组——布局事实全部有默认值，最佳模板形态下调用方无需传参。
// 布局模型：
// - 管辖面 = 项目内全部 js/mjs/cjs 与 ts/tsx（两个文件家族），除全局忽略层外一律有角色；
// - 角色目录（相对路径，互不重叠）：testDir（测试身份——t_ 授权 + 测试规则）、
//   depsDir（第三方依赖——全局忽略）、
//   buildToolDir（构建工具目录——devDependencies 开放面，缺省不启用）；
// - 未落入角色的受管文件默认生产角色；根配置 eslint.config.mjs（内置常量）受越级访问/f_
//   分级/吞错与依赖三级链管辖（规则内置识别为开发代码：devDependencies 合法，未声明依赖照抓），
//   不受依赖循环检查约束；
// - 全局忽略八层（内置于产出，不可配置）：depsDir、点号开头目录（隐藏目录及点号文件）、
//   temp/tmp 目录、coverage/output 产物目录、*.min.js 压缩文件、image 资产目录、
//   agent-team-board 看板数据目录（生态约定），不接受调用方追加；
// 默认启用基础质量、依赖与访问级别、入口、测试装配、测试质量、黑盒边界及清单规则。
// 清单块的 JSON parser 与版本范围政策均来自本包的运行时依赖 eslint-plugin-package-json：
// parser 取其 recommended 配置的解析面，范围政策以 ['error', { rangeType: 'pin' }] 接线其
// restrict-dependency-ranges 规则（REQ-20261215-001）——插件注册局限在清单块，不进全局注册块，
// 也不继承第三方 recommended 的其余规则。
// TS 解析器由本包的运行时依赖 typescript-eslint 提供（REQ-20261215-003）：ts/tsx 家族以独立
// 解析面块覆盖与 JS 家族同一批规则，.tsx 的 JSX 由解析器按文件名自动启用；typescript 编译器
// 作为其伴生运行时依赖随清单声明（peer 伴生认定见 no-unused-runtime-dependencies-in-package）。
// 规则 ID 家族内唯一：JS 与 TS 两个文件家族的规则块同名同参（块级 languageOptions 解析面不同），
// 两家族 files 互不重叠，块间仍无覆盖语义。本模块经 atb-eslint-plugin/config.mjs 提供公共工厂；
// 不经工厂、手动注册插件按需组合同样受支持（见 README 接入示例）。
// 路径基准沿规则既有实现：context.cwd 或受检文件最近的 package.json；工厂不接收 root。
// options 契约（随规则块启用逐步回归）：
// - testDir（缺省 'scripts/tests'）：测试代码目录——测试规则块的管辖面（t_ 授权随越级规则回归）。
// - libDir：兼容旧调用，内部库边界由项目自行配置。
// - depsDir（缺省 'node_modules'）：依赖目录——全局忽略第一层。
// - buildToolDir（缺省 ''）：构建工具目录——构建期/开发期辅助支撑代码的角色目录，devDependencies
//   对它开放（依赖三级链块同名桥接）；空字符串表示不启用。
// - packageJsonPath（缺省 'package.json'）：package.json 面规则的文件目标（相对项目根）。
// - hooksDir（缺省 ''，不启用）：AI Agent 的 hook JSON 目录（相对项目根，递归扫描）。命令文件
//   加入 bin 测试入口，JSON 配置加入 no-missing-config-tests 的读取与字段断言守护。
// - skillsDir（缺省 ''，不启用）：交付给 Agent 的技能目录（相对项目根，只看一级子目录下的 SKILL.md）。
//   技能文件登记为 config 分区可测的配置，守护用例按技能目录名命名（skills/<name>/SKILL.md → <name>.test.mjs），
//   须真实读取并对原文断言；不强制每个技能都有守护测试。
// - uiTest（缺省 null，关闭）：UI 分区接线——{ enabled（缺省 true）, startup, index（缺省 /） }
//   启动命令为「入口文件 + 参数」词序列，入口文件须在 bin 中声明；UI 用例还须导航到
//   http://127.0.0.1:{port}/{index}，端口可动态，首页 index 缺省 /。
// - deniedModules（缺省环境组）：在统一原生环境禁令上追加的模块黑名单，不可清空原生环境组；
//   playwright 属规则内部的固定禁令集合（与原生环境模块同级，任何配置都关不掉，REQ-20261216-002），
//   不进本参数缺省值——调用方传值（含空数组）只影响追加清单，固定组不受影响。
// - requireItemNumberInTest（缺省 false）：是否要求测试用例紧邻注释包含 REQ-/BUG- 单号。
// - referencesDir（缺省 'agent-team-board/runtime/skills/references'）：规则报错文案里引用参考
//   文档的目录（相对项目根，REQ-20261215-005 SPEC-03/04）。七条由参考文档衍生的规则
//   （no-missing-test-comment、no-fixed-sleep-in-test、no-invalid-test-assertions、
//   no-wrong-access-level、no-out-of-level-access、no-undeclared-entry-in-test、no-missing-bin-tests）
//   的文案末尾按「见 <referencesDir>/<文档名>.md › <章节名>」引用出处；规则脱离工厂独立注册时
//   按同一默认值拼装。规则不做文件存在性检查，只按配置拼路径写进文案。
// - packageJsonPath 守护同名桥接：配置测试守护（no-missing-config-tests）的守护对象为固定
//   双配置——根配置（eslint.config.mjs / eslint.config.ts 家族内置常量，按实际存在登记）与
//   packageJsonPath 指向的清单（缺省 'package.json'），并追加 hooksDir 下的 JSON；不设自由守护
//   清单入参。守护测试按约定命名（*.test.(mjs|ts|mts|cts)，如 package.test.mjs /
//   eslint.config.test.ts）在 testDir 内定位，须真实读取并断言关键字段。
// - browserDir（缺省 ''，不启用）：浏览器环境代码目录（相对项目根）——该目录下的受管 JS 与 TS
//   声明浏览器内置全局 + 语言内置（es 预设），其余受管文件声明 Node 内置全局 + 语言内置。
// - browserGlobalEntries（缺省 []）：页面全局合法入口登记清单（REQ-20261217-001），每项含
//   file（相对项目根的登记文件）、property（精确全局属性名）与 description（用途说明，必填）；
//   配置 browserDir 时随规则选项透传给浏览器目录专属块（JS 与 TS 家族各一份），条目深校验由
//   规则装配时完成（缺字段以明确错误拒绝）。
// - envEntries（缺省 null，不接线）：环境变量登记清单（REQ-20261217-002），每项含变量名（name，
//   必填非空字符串）与用途说明（description，必填非空字符串）；传数组即在 JS 与 TS 两个受管家族
//   各以 error 接线 atb/no-unregistered-env-values 并透传 { entries }（生产与测试统一，不设排除
//   配置），空数组同样接线（语义为「本项目不使用环境变量」）；条目深校验由规则装配时完成
//  （缺字段或重复登记以明确错误拒绝装配）。
// - eslintDisableEntries（缺省 []）：ESLint 行内禁用指令豁免登记清单（REQ-20261215-002），每项含
//   file（相对项目根的登记文件 posix 路径）、ruleId（被禁用的单个规则 ID）、line（去除首尾空白后
//   的完整目标源码行）与 description（用途说明，必填）；随规则选项透传给两个受管文件家族的
//   atb/no-unregistered-eslint-disable 块，条目深校验由规则装配时完成（缺字段或绝对路径以明确
//   错误拒绝，ruleId 为审查规则自身的登记拒绝）。
// - no-undef 默认启用（error，使用方无须也不应另行开关）：工厂按目录角色声明运行环境全局，
//   名字未在任何环境定义即报。
import atbRules from './plugin.mjs';
import packageJsonPlugin from 'eslint-plugin-package-json';
import tsEslint from 'typescript-eslint';
import globals from 'globals';
import { i_DEFAULT_REFERENCES_DIR } from './lib/references.mjs';

// 目录 → JS 受管面：统一覆盖 js/mjs/cjs 三扩展名（glob 由 ESLint 配置作用域解析）。
const f_jsFilesUnder = (dir) => [`${dir}/**/*.js`, `${dir}/**/*.mjs`, `${dir}/**/*.cjs`];
// 目录 → TS 受管面：ts/tsx 两扩展名，与 JS 家族同一布局约定（REQ-20261215-003 SPEC-04）。
const f_tsFilesUnder = (dir) => [`${dir}/**/*.ts`, `${dir}/**/*.tsx`];

export function createConfig({
  testDir = 'scripts/tests',
  depsDir = 'node_modules',
  buildToolDir = '',
  browserDir = '',
  browserGlobalEntries = [],
  envEntries = null,
  eslintDisableEntries = [],
  uiTest = null,
  packageJsonPath = 'package.json',
  hooksDir = '',
  skillsDir = '',
  referencesDir,
  requireItemNumberInTest = false,
  fixedSleepAllowedFiles = [],
  deniedModules = ['node:fs', 'node:http', 'node:https', 'node:child_process', 'node:process'],
  ...unsupportedOptions
} = {}) {
  const unsupported = Object.keys(unsupportedOptions).filter(key => key !== 'libDir');
  if (unsupported.length) throw new TypeError(`createConfig 不支持配置参数：${unsupported.join(', ')}`);
  // referencesDir：fail-loud（与 requireItemNumberInTest 同款）；未传按默认值处理（SPEC-03）。
  if (referencesDir !== undefined && (typeof referencesDir !== 'string' || !referencesDir)) {
    throw new TypeError(`referencesDir 必须为字符串（相对项目根的参考文档目录，缺省 ${i_DEFAULT_REFERENCES_DIR}）`);
  }
  const resolvedReferencesDir = referencesDir ?? i_DEFAULT_REFERENCES_DIR;
  if (typeof requireItemNumberInTest !== 'boolean') throw new TypeError('requireItemNumberInTest 必须为布尔值');
  if (typeof browserDir !== 'string') throw new TypeError('browserDir 必须为字符串（相对项目根的目录，空字符串表示不启用）');
  if (!Array.isArray(browserGlobalEntries)) throw new TypeError('browserGlobalEntries 必须为数组（页面全局入口登记清单）；条目完整性由规则装配时校验');
  if (envEntries !== null && !Array.isArray(envEntries)) throw new TypeError('envEntries 必须为数组（环境变量登记清单）或 null（不接线）；条目完整性由规则装配时校验');
  if (!Array.isArray(eslintDisableEntries)) throw new TypeError('eslintDisableEntries 必须为数组（行内禁用指令豁免登记清单）；条目完整性由规则装配时校验');
  if (!Array.isArray(fixedSleepAllowedFiles) || fixedSleepAllowedFiles.some(item => typeof item !== 'string')) {
    throw new TypeError('fixedSleepAllowedFiles 必须为字符串数组（相对项目根的文件路径清单）');
  }
  const uiEnabled = Boolean(uiTest) && uiTest.enabled !== false;
  const jsLanguage = { ecmaVersion: 'latest' }; // 解析面不锁 sourceType：按扩展名与清单 type 推断（.mjs=module、.cjs=commonjs、.js 按最近 package.json）
  const tsLanguage = { ecmaVersion: 'latest', parser: tsEslint.parser }; // typescript-eslint 解析器；.tsx 的 JSX 按文件名自动启用，.ts 不开放 JSX
  const jsGlobs = ['**/*.js', '**/*.mjs', '**/*.cjs'];
  const tsGlobs = ['**/*.ts', '**/*.tsx'];
  // 受管规则序列（REQ-20261215-003）：同一批规则块对 JS 与 TS 两个文件家族各产出一份，家族间
  // 块级 languageOptions 隔离——JS 家族保持既有 Espree 解析面与三扩展名不变（SPEC-01 硬约束），
  // TS 家族接 typescript-eslint 解析器（SPEC-02）。browserDir 非空时家族首块（基线环境）忽略
  // 浏览器目录文件，浏览器全局由目录专属块独立声明（globals 跨块按名字合并，不能混入 Node 全局）。
  const f_familyBlocks = (globs, roleGlobs, languageOptions) => [
  // ---------- 运行环境与未定义名字：no-undef 默认启用，全局按目录角色声明 ----------
  // 基线为 Node 全局（es 预设补语言内置）。跨环境文件由调用方追加文件级 globals 声明。
  {
    files: globs,
    ...(browserDir ? { ignores: roleGlobs(browserDir) } : {}),
    languageOptions: { ...languageOptions, globals: { ...globals.node, ...globals.es2025 } },
    rules: { 'no-undef': 'error' },
  },
  ...(browserDir ? [{
    files: roleGlobs(browserDir),
    languageOptions: { ...languageOptions, globals: { ...globals.browser, ...globals.es2025 } },
    rules: { 'no-undef': 'error' },
  }] : []),
  // ---------- 页面全局导出面：浏览器源码向页面全局写自定义接口须按文件 + 属性名登记
  // （REQ-20261217-001）：与浏览器环境声明块同款条件块，仅 browserDir 非空时产出；登记清单
  // 透传给规则选项 entries，未配置 browserDir 不接线。登记项深校验由规则装配时完成。
  ...(browserDir ? [{
    files: roleGlobs(browserDir),
    languageOptions: { ...languageOptions },
    rules: {
      'atb/no-unregistered-browser-global-export': ['error', { browserDir, entries: browserGlobalEntries }],
    },
  }] : []),
  // ---------- 环境变量登记面：读取 process.env 须按「变量名 + 用途说明」先登记
  // （REQ-20261217-002）：envEntries 传数组即在整个受管家族以 error 接线本规则并透传
  // { entries }（生产与测试统一，规则不设排除配置；根配置 eslint.config.mjs / eslint.config.ts
  // 由规则内置识别不受检）；空数组同样接线（语义为「本项目不使用环境变量」，任何读取都报）；
  // 缺省 null 不接线，下游项目升级不受影响。登记项深校验（name / description 必填、拒绝重复）
  // 由规则装配时完成。
  ...(Array.isArray(envEntries) ? [{
    files: globs,
    languageOptions: { ...languageOptions },
    rules: {
      'atb/no-unregistered-env-values': ['error', { entries: envEntries }],
    },
  }] : []),

  // ---------- 行内禁用指令登记审查（REQ-20261215-002）：检测面覆盖本家族全部受管源码（含根
  // 配置 eslint.config.mjs 与测试目录），不设 ignores；豁免登记经 eslintDisableEntries 原样透传，
  // 条目深校验由规则装配时完成。
  {
    files: globs,
    languageOptions: { ...languageOptions },
    rules: {
      'atb/no-unregistered-eslint-disable': ['error', { entries: eslintDisableEntries }],
    },
  },

  // ---------- 导入约束：全局禁止通配符导入 ----------
  {
    files: globs,
    languageOptions: { ...languageOptions },
    rules: {
      'no-restricted-syntax': ['error', {
        selector: 'ImportNamespaceSpecifier',
        message: "禁止 'import * as' 通配符导入：按实际使用的公共导出写具名导入",
      }],
    },
  },

  // ---- 禁止不安全的 finally 语句，例如 finally中直接 return 吞返回值 ----------
  {
    files: globs,
    languageOptions: { ...languageOptions },
    rules: {
      'no-unsafe-finally': 'error',
    },
  },

  // ---------- 禁止静默捕获异常不处理 ----------
  {
    files: globs,
    languageOptions: { ...languageOptions },
    rules: {
      'atb/no-silent-catch': 'error',
    },
  },
  // ---------- 禁止无用代码：无用导出，无用私有代码和无用导入
  {
    files: globs,
    languageOptions: { ...languageOptions },
    rules: {
      'atb/no-unused-exports': ['error', { testDir }],
      'atb/no-unused-file-private-codes': 'error',
      'atb/no-unused-imports': 'error',
    },
  },
  // ---------- 禁止未在 package.json 中声明的依赖导入 ----------
  // 规则自锚定项目根（受检文件向上找最近 package.json，无需 scanPath）。testDir 同名桥接
  //（测试代码 = devDependencies 合法受众），buildToolDir 同名透传（构建工具目录，空字符串
  // 表示不启用）；根配置 eslint.config.mjs 由规则内置识别为开发代码（不经参数，未声明依赖照抓）；
  // 本块不设 ignores，不支持忽略。
  {
    files: globs,
    languageOptions: { ...languageOptions },
    rules: {
      'atb/no-undeclared-dependencies-imports': ['error', { testDir, buildToolDir }],
    },
  },
  // ---------- 环境变量先声明再使用：读写未登记的 process.env 变量名即报（REQ-20261213-001）
  // 声明清单在所属包 package.json 的 atb.envVars 字段；规则自锚定所属包根读清单，无选项。
  // 与依赖、测试入口两条 undeclared 规则同为工厂默认启用（error），JS 与 TS 家族同参同判。
  {
    files: globs,
    languageOptions: { ...languageOptions },
    rules: {
      'atb/no-undeclared-env-vars': 'error',
    },
  },
  // ---------- 禁止导入黑名单模块；browserDir 配置时透传，豁免该目录的全局定时器直接调用检查（REQ-20261211-001）
  // 缺省不带 browserDir 键（规则按未配置处理，不豁免任何目录），保持既有选项形态与调用方兼容。
  // playwright 的拦截由规则内部固定禁令集合承担（不进 deniedModules 缺省值，REQ-20261216-002）。
  {
    files: globs,
    languageOptions: { ...languageOptions },
    rules: {
      'atb/no-blacklist-module-imports': ['error', browserDir ? { deniedModules, browserDir } : { deniedModules }],
    },
  },
  // ----禁止循环导入（项目根自锚定建图，无路径参数与豁免：根配置同样受检） ----
  {
    files: globs,
    languageOptions: { ...languageOptions },
    rules: {
      'atb/no-import-cycles': 'error',
    },
  },
  // ----- 禁止错误的访问级别和注释：非导出方法必须 f_，测试文件导出面必须 t_  --------
  {
    files: globs,
    languageOptions: { ...languageOptions },
    rules: {
      'atb/no-wrong-access-level': ['error', { testDir, referencesDir: resolvedReferencesDir }],
    },
  },

  // ----禁止越级访问------
  {
    files: globs,
    languageOptions: { ...languageOptions },
    rules: {
      'atb/no-out-of-level-access': ['error', { testDir, referencesDir: resolvedReferencesDir }],
    },
  },
  ];
  return [
  // -- 全局忽略：八层内置（依赖 / 隐藏目录 / 临时目录 / 产物 / 资产 / 看板数据） -----
  { ignores: [
      `${depsDir}/**`, // dependency 角色：第三方代码不参与任何检查
      '**/.*', '**/.*/**', // 点号开头目录（隐藏目录）及内容，顺带覆盖点号文件
      '**/temp/**', '**/tmp/**', // temp / tmp 临时目录及内容
      '**/coverage/**', '**/output/**', // 构建 / 报告产物目录
      '**/*.min.js', // 压缩产物文件
      'image/**', 'agent-team-board/**', // 资产目录与看板数据目录（生态约定）
  ] },
  // ---------- 插件注册：内置 atb 对整个配置数组生效，规则块不再重复声明 ----------
  { plugins: { atb: atbRules } },

  // ---------- JS 受管家族：js/mjs/cjs，保持既有 Espree 解析面与三扩展名 ----------
  ...f_familyBlocks(jsGlobs, f_jsFilesUnder, jsLanguage),

  // ---------- TS 受管家族：ts/tsx，typescript-eslint 解析面覆盖同一批规则 ----------
  ...f_familyBlocks(tsGlobs, f_tsFilesUnder, tsLanguage),

  // ---------- 禁止 package.json 中的无用依赖、错误导出与宽松版本写法 ----
  // parser 与范围政策规则由第三方 eslint-plugin-package-json 提供，插件注册局限在本清单块
  //（只取 parser 与 restrict-dependency-ranges 一条规则，不继承其 recommended 其余规则）；
  // atb 三规则自锚定 package.json 所在目录，依赖扫描收集裸导入包名；
  // 入口面核验禁止 bin/main/exports 指向 testDir 测试文件与 buildToolDir 构建工具文件；
  // 版本政策分工（REQ-20261215-001）：atb/no-loose-dependency-specs 禁全部 dist-tag 浮动标签，
  // 精确范围（^/~）由 package-json/restrict-dependency-ranges 以 pin 语义拦下（registry 来源
  // 依赖同受管辖，本地 file:/link: 来源不检——开发分支联调形态，main 分支守护归交付流程，
  // 见看板 REQ-20261116-003）。
  {
    files: [packageJsonPath],
    plugins: {
      'package-json': { rules: { 'restrict-dependency-ranges': packageJsonPlugin.rules['restrict-dependency-ranges'] } },
    },
    languageOptions: { parser: packageJsonPlugin.configs.recommended.languageOptions.parser },
    rules: {
      'atb/no-unused-runtime-dependencies-in-package': 'error',
      'atb/no-wrong-exports-in-package': ['error', { testDir, buildToolDir }],
      'atb/no-loose-dependency-specs': 'error',
      'package-json/restrict-dependency-ranges': ['error', { rangeType: 'pin' }],
    },
  },
  // ---- 禁止配置文件无测试：关键配置文件必须有「真实读取 + 关键字段断言」的守护测试 ----
  // 目前支持根配置双形态（eslint.config.mjs / eslint.config.ts，内置常量）和 package.json（缺省路径），hooksDir 下的 JSON 配置也会被守护；守护测试按约定命名（*.test.(mjs|ts|mts|cts)，如 package.test.mjs / eslint.config.test.ts）在 testDir 内定位，须真实读取并断言关键字段。
  // 同块接线覆盖守护两件（REQ-20261216-001）：
  // - bin（no-missing-bin-tests）：清单 bin 逐命令核对 testDir 的 bin 分区内命名匹配
  //   （<入口名>-<后缀>-tests.(mjs|ts|mts|cts)）且实际调用其入口的用例；
  // - exports（no-missing-exports-tests）：清单 exports 逐入口核对公开方法在 testDir 的 export
  //   分区约定命名用例中的实际调用证据，testDir 与 packageJsonPath 同名透传。
  {
    files: ['eslint.config.mjs', 'eslint.config.ts'],
    languageOptions: { ...jsLanguage },
    rules: {
      'atb/no-missing-config-tests': ['error', { testDir, packageJsonPath, hooksDir }],
      'atb/no-missing-bin-tests': ['error', { testDir, referencesDir: resolvedReferencesDir }],
      'atb/no-missing-exports-tests': ['error', { testDir, packageJsonPath }],
    },
  },
  // -- 禁止不从公开定义的入口进行测试：bin/export/ui/config 分别绑定命令、公开 API、页面和配置证据 ----
  // bin：驱动目标 ∈ package.json bin 或 hooksDir 命令声明；export：import ∈ exports/main 声明面；
  // ui（按 uiTest 启用）：驱动匹配 uiTest.startup 命令（入口文件 ∈ bin）。testDir 同名桥接；
  // uiTest 由调用方传入（{ enabled, startup, index }，enabled 缺省 true）。TS 测试文件由 TS 家族
  // 块按同一约定管辖（REQ-20261215-003 SPEC-04）。
  {
    files: f_jsFilesUnder(testDir),
    languageOptions: { ...jsLanguage },
    rules: {
      'atb/no-undeclared-entry-in-test': ['error', { testDir, packageJsonPath, hooksDir, skillsDir, uiTest, referencesDir: resolvedReferencesDir }],
    },
  },
  // ----- 禁止编写不合规范的测试用例 ----------
  {
    files: f_jsFilesUnder(testDir),
    languageOptions: { ...jsLanguage },
    rules: {
      'atb/no-skip-test-exectution': 'error',
      'atb/no-invalid-test-definition': 'error',
      'atb/no-missing-test-comment': requireItemNumberInTest ? ['error', { requireItemNumber: true, referencesDir: resolvedReferencesDir }] : ['error', { referencesDir: resolvedReferencesDir }],
      'atb/no-invalid-test-assertions': ['error', { referencesDir: resolvedReferencesDir }],
      'atb/no-unawaited-test-operations': 'error',
      // REQ-20261208-006：no-fixed-sleep-in-test 收紧为「测试目录出现真实 setTimeout / setInterval /
      // setImmediate 调用即报错」；fixedSleepAllowedFiles 是文件级豁免清单（缺省空——不传参时保持
      // 与旧形态一致的裸 'error'），供个别必须演示原生定时器的参考用例登记。
      ...(fixedSleepAllowedFiles.length
        ? { 'atb/no-fixed-sleep-in-test': ['error', { fixedSleepAllowedFiles, referencesDir: resolvedReferencesDir }] }
        : { 'atb/no-fixed-sleep-in-test': ['error', { referencesDir: resolvedReferencesDir }] }),
      'atb/no-direct-page-clock-in-test': 'error',
      'atb/no-custom-timers-in-test': ['error', { testDir }],
      'atb/no-business-replacement-in-test': ['error', { testDir }],
      'atb/no-test-case-imports-in-test': ['error', { testDir }],
      'atb/no-observation-data-write-in-test': ['error', { testDir }],
      'atb/no-fake-page-interactions-in-test': 'error',
      // REQ-20261217-003：页面点击后必须有结果断言（无规则选项）
      'atb/no-unasserted-page-click-in-test': 'error',
      'atb/no-external-reference-in-page-evaluate': 'error',
      'atb/no-unreset-onRun-hooks-in-test': ['error', { testDir }],
      'atb/no-unrestored-process-state-in-test': ['error', { testDir }],
      'atb/no-uncleanup-injection-in-test': 'error',
      'atb/no-unmocked-litenvi-in-test': 'error',
    },
  },
  // ---------- TS 测试文件家族：与 JS 测试块同名同参，typescript-eslint 解析面 ----------
  {
    files: f_tsFilesUnder(testDir),
    languageOptions: { ...tsLanguage },
    rules: {
      'atb/no-undeclared-entry-in-test': ['error', { testDir, packageJsonPath, hooksDir, skillsDir, uiTest, referencesDir: resolvedReferencesDir }],
    },
  },
  {
    files: f_tsFilesUnder(testDir),
    languageOptions: { ...tsLanguage },
    rules: {
      'atb/no-skip-test-exectution': 'error',
      'atb/no-invalid-test-definition': 'error',
      'atb/no-missing-test-comment': requireItemNumberInTest ? ['error', { requireItemNumber: true, referencesDir: resolvedReferencesDir }] : ['error', { referencesDir: resolvedReferencesDir }],
      'atb/no-invalid-test-assertions': ['error', { referencesDir: resolvedReferencesDir }],
      'atb/no-unawaited-test-operations': 'error',
      ...(fixedSleepAllowedFiles.length
        ? { 'atb/no-fixed-sleep-in-test': ['error', { fixedSleepAllowedFiles, referencesDir: resolvedReferencesDir }] }
        : { 'atb/no-fixed-sleep-in-test': ['error', { referencesDir: resolvedReferencesDir }] }),
      'atb/no-direct-page-clock-in-test': 'error',
      'atb/no-custom-timers-in-test': ['error', { testDir }],
      'atb/no-business-replacement-in-test': ['error', { testDir }],
      'atb/no-test-case-imports-in-test': ['error', { testDir }],
      'atb/no-observation-data-write-in-test': ['error', { testDir }],
      'atb/no-fake-page-interactions-in-test': 'error',
      // REQ-20261217-003：页面点击后必须有结果断言（无规则选项）
      'atb/no-unasserted-page-click-in-test': 'error',
      'atb/no-external-reference-in-page-evaluate': 'error',
      'atb/no-unreset-onRun-hooks-in-test': ['error', { testDir }],
      'atb/no-unrestored-process-state-in-test': ['error', { testDir }],
      'atb/no-uncleanup-injection-in-test': 'error',
      'atb/no-unmocked-litenvi-in-test': 'error',
    },
  },
  ];
}

export default createConfig;
