// 仓库布局命名约定单一来源（REQ-20261215-004）：根配置锚、覆盖/守护测试命名、测试文件
// 身份、入口名去扩展名集合、模块目标解析候选与「按扩展名取解析器」的内部路由。各规则与分析
// 库引用本模块，不在多个文件重复写尾巴，避免同一夹具这条规则认、那条规则不认的口径漂移。
// 覆盖测试统一命名「以 .test.(mjs|ts|mts|cts) 结尾、后缀段可省」（BUG-20261224-002 翻转
// REQ-20261214-003 的旧约定）：bin 前缀取清单命令名、config 前缀取配置名去扩展名、export 前缀
// 取入口文件名去扩展名，形态 `<前缀>.test.(ext)` 或 `<前缀>-<后缀段>.test.(ext)`；旧 `-test.`
// 与 `-tests.` 连字符形态退出覆盖候选并判错名。
// TS 系扩展集合为 ts/mts/cts/tsx（与配置工厂受管范围一致）；TS 解析器（typescript-eslint）
// 随 REQ-20261215-003 以运行时依赖引入，本模块懒加载同一 specifier 的解析器单例，未安装时
// 回退传入解析器（仍失败由调用方按既有「解析失败」口径显式报告，不静默跳过）。
import { createRequire } from 'node:module';
import path from 'node:path';

// js 系与 TS 系扩展的受管集合：入口名去扩展名、扫描面与解析路由共用。
const f_JS_EXT = /\.(?:js|mjs|cjs)$/;
const f_TS_EXT = /\.(?:ts|mts|cts|tsx)$/;
const f_TS_EXTENSIONS = ['ts', 'mts', 'cts', 'tsx'];

// 私有：typescript-eslint 解析器懒加载单例（与配置工厂同一 specifier，实例共用）；未安装返回 null。
let f_tsParser;
function f_tsParserOf() {
  if (f_tsParser === undefined) {
    try {
      f_tsParser = createRequire(import.meta.url)('typescript-eslint').parser || null;
    } catch {
      f_tsParser = null;
    }
  }
  return f_tsParser;
}

// 内部：根配置锚双形态——三条锚定规则锚点、配置守护登记、开发代码认定与工厂接线共用。
export const i_ROOT_CONFIGS = ['eslint.config.mjs', 'eslint.config.ts'];

// 内部：入口文件名去扩展名（bin/export 覆盖测试与通配入口的命名约定锚）：js/mjs/cjs/ts/mts/cts/tsx。
export function i_entryBaseName(name) {
  return name.replace(/\.(?:js|mjs|cjs|ts|mts|cts|tsx)$/, '');
}

// 内部：f_/i_/t_/无前缀公开四级前缀的级别判定单一来源（REQ-20261217-001）：页面全局导出面
// 规则引用本函数核级，与 no-out-of-level-access 的 f_classify、no-wrong-access-level 的
// levelOfName 是同一套前缀定义；两条既有规则的内联等价判定按条目口径本轮不迁移（行为不变），
// 新消费方一律引用本函数，避免出现第二套前缀口径。
export function i_accessLevelOf(name) {
  if (typeof name !== 'string' || name === '') return '公开';
  if (name.startsWith('f_')) return 'f_';
  if (name.startsWith('i_')) return 'i_';
  if (name.startsWith('t_')) return 't_';
  return '公开';
}

// 私有：统一覆盖测试命名解析（BUG-20261224-002 单一来源翻转）：形态
// `<前缀>[-<后缀段>].test.(mjs|ts|mts|cts)`——按字面 `.test.<ext>` 尾切出主干，前缀锚定与
// 后缀段有无由 i_isCoverTestName 按主干比对承担。旧 `-test.` 连字符单数与 `-tests.` 连字符
// 复数形态不含 `.test.` 点分尾，天然不匹配（返回 null）。
function f_coverTestTrunkOf(name) {
  const match = /^(.+)\.test\.(?:mjs|ts|mts|cts)$/.exec(name);
  return match ? match[1] : null;
}

// 内部：bin/export 覆盖测试名匹配：主干整段等于入口 base（无后缀段），或主干为
// `<base>-<非空后缀段>`（`-` 后必须还有非空字符，`<base>-.test.mjs` 残缺名不算）
//（BUG-20261224-002；旧 `-test.` 与 `-tests.` 连字符形态不再作覆盖候选）。
export function i_isCoverTestName(name, base) {
  if (!base) return false;
  const trunk = f_coverTestTrunkOf(name);
  return trunk !== null && (trunk === base || (trunk.startsWith(`${base}-`) && trunk.length > base.length + 1));
}

// 内部：config 分区守护测试名匹配：同上，前缀锚等于配置主干（SKILL.md 按技能目录名，
// 其余按配置 basename 去扩展名；BUG-20261224-002 后缀段可省）。
export function i_isConfigCoverTestName(name, config) {
  return i_isCoverTestName(name, f_configGuardStem(config));
}

// 内部：配置守护测试的建议名占位（统一命名口径，报告指名用）：`<主干>.test.mjs`。
export function i_configCoverTestName(config) {
  return `${f_configGuardStem(config)}.test.mjs`;
}

// 内部：配置守护测试的主名（`<主干>.test.mjs` 点分形态展示口径）：新约定下它与统一命名同族，
// 保留给 no-undeclared-entry-in-test 的既有识别路径使用（BUG-20261224-002 SPEC-04 扩族后与
// 新候选谓词并存，行为不变）。
export function i_configTestName(config) {
  return `${f_configGuardStem(config)}.test.mjs`;
}

// 内部：配置守护测试的点分命名变体集合（任一变体即认定守护测试；主名 .mjs 在前）。
// 保留给 no-undeclared-entry-in-test 的既有识别路径使用；入口规则的守护名认定同时扩族到
// i_isConfigCoverTestName 的新候选谓词（含带后缀段形态，BUG-20261224-002 SPEC-04）。
export function i_configTestNames(config) {
  const stem = f_configGuardStem(config);
  return ['mjs', 'ts', 'mts', 'cts'].map(ext => `${stem}.test.${ext}`);
}

// 私有：配置守护测试名主干：SKILL.md 按技能目录名，其余按配置 basename 去扩展名。
function f_configGuardStem(config) {
  const base = path.basename(config);
  if (base === 'SKILL.md') return path.basename(path.dirname(config));
  return base.slice(0, base.lastIndexOf('.'));
}

// 内部：`.test.` 形态的测试文件名（js 系 `.test.[cm]?js` 与 TS 系 `.test.(ts|mts|cts)`），
// 全局身份——互导禁令对 testDir 外同样禁导。
export function i_isDotTestName(name) {
  return /\.test\.(?:[cm]?js|ts|mts|cts)$/.test(name);
}

// 内部：`-tests.` 形态的测试文件名（`(mjs|ts|mts|cts)`），按调用方需要限定 testDir 范围。
export function i_isSuffixTestsName(name) {
  return /-tests\.(?:mjs|ts|mts|cts)$/.test(name);
}

// 私有：`-test.` 连字符单数形态的测试文件名（`(mjs|ts|mts|cts)`，REQ-20261214-003 旧统一命名，
// BUG-20261224-002 起为判错的旧形态，仍是分区命名校验的受检集合成员）。
function f_isHyphenTestName(name) {
  return /-test\.(?:mjs|ts|mts|cts)$/.test(name);
}

// 内部：测试文件身份（入口分区纪律用）：`.test.` 形态或 `-tests.` 形态任一即测试文件
//（REQ-20261214-003 口径不变：`-test.` 新形态暂不纳入入口逐例检查，见条目 README 范围与未覆盖）。
export function i_isTestFileName(name) {
  return i_isDotTestName(name) || i_isSuffixTestsName(name);
}

// 私有：分区命名校验的受检测试文件形态集合（REQ-20261214-003 口径）：`.test.`、`-tests.` 与
// `-test.` 三类任一即受检——集合本身不变，变的只是判定方向：统一命名翻转（BUG-20261224-002）
// 后，分区命名校验只对其中结尾非点分的旧形态报告错名（见 i_isLegacyCoverTestName），点分形态
// 一律放行。BUG-20261224-002 后三条分区规则改用 i_isLegacyCoverTestName，本谓词不再跨文件消费，
// 按仓库死导出纪律收敛为本文件私有（f_ 前缀）。
function f_isPartitionTestName(name) {
  return i_isDotTestName(name) || i_isSuffixTestsName(name) || f_isHyphenTestName(name);
}

// 内部：分区命名校验判错的旧形态（BUG-20261224-002）：受检测试文件形态（f_isPartitionTestName
// 的三类集合）中结尾非点分的成员，即 `-test.` 连字符单数与 `-tests.` 连字符复数——统一命名
// 翻转为「以 .test.(ext) 结尾、后缀段可省」后，三条分区规则对这两类旧形态逐个报告错名，不再
// 核前缀是否对应已登记配置/入口/命令；点分形态（含非守护名文件）一律放行。
export function i_isLegacyCoverTestName(name) {
  return f_isPartitionTestName(name) && !i_isDotTestName(name);
}

// 内部：模块目标解析候选（SPEC-02）：显式 TS 系说明符只认自身；显式 js 系说明符同名目标缺失时
// 按 TS NodeNext 口径补齐同名 TS 变体；无扩展名说明符 js 系候选在前、补齐 TS 系（含 index.*）。
// 候选按序取首个存在的目标：纯 JS 项目不存在同名 TS 文件，命中结果与既有行为一致。
// interleaved 控制无扩展名说明符的 js 系候选次序（与既有两处实现逐一保持一致）：
// test-entry-analysis 的 i_resolveTestModule 为逐扩展名交织（base.js, base/index.js, base.mjs…），
// no-unused-exports 的模块解析为先文件名后 index（base.js, base.mjs, base.cjs, index.*）。
export function i_moduleCandidatesOf(base, { interleaved = true } = {}) {
  if (f_TS_EXT.test(base)) return [base];
  if (f_JS_EXT.test(base)) {
    return [base, ...f_TS_EXTENSIONS.map(ext => base.replace(f_JS_EXT, `.${ext}`))];
  }
  const build = (exts) => interleaved
    ? exts.flatMap(ext => [`${base}.${ext}`, path.join(base, `index.${ext}`)])
    : [...exts.map(ext => `${base}.${ext}`), ...exts.map(ext => path.join(base, `index.${ext}`))];
  return [base, ...build(['js', 'mjs', 'cjs']), ...build(f_TS_EXTENSIONS)];
}

// 内部：按目标文件扩展名取解析器（SPEC-01 解析器一致性）：js 系沿用传入解析器（锚点缺省
// Espree）；TS 系用 typescript-eslint 解析器，未安装时回退传入解析器。
export function i_parserOf(file, fallbackParser) {
  return f_TS_EXT.test(file) && f_tsParserOf() ? f_tsParserOf() : fallbackParser;
}

// 内部：模块文件解析选项（SPEC-01）：.cts 与 .cjs 同为 CommonJS，其余按 ESM；range/loc 供
// AST 定位；.tsx 需 jsx 解析支持，随 typescript-eslint 解析时启用；extra 供调用方补充
// （如 no-import-cycles 的 comment/tokens）。
export function i_parseOptionsOf(file, extra = {}) {
  return {
    ecmaVersion: 'latest',
    sourceType: /\.(?:c[mt]s)$/.test(file) ? 'commonjs' : 'module',
    range: true,
    loc: true,
    ...extra,
    ...(f_TS_EXT.test(file) && f_tsParserOf() && /\.tsx$/.test(file) ? { ecmaFeatures: { jsx: true } } : {}),
  };
}
