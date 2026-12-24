// atb/no-missing-config-tests — 关键配置文件必须有「真实读取 + 关键字段断言」的守护测试。
// 配置文件（package.json、eslint.config.mjs）是行为面——清单、入口、纪律都在里面，改动
// 没有测试守护就会静默漂移。守护对象为固定双配置，另自动追加 hooksDir 中发现的 JSON：
// - eslint.config.mjs（包根，家族内置常量——本规则锚点本身），关键字段 rules / plugins；
// - packageJsonPath 条目（清单语义，缺省 'package.json'，与工厂同名入参桥接），关键字段
//   name / exports。
// - hooksDir 下每份 hook JSON：关键字段 hooks；目录由同名工厂入参指定，不执行 hook 命令。
// - skillsDir（可选，与工厂同名入参桥接）下每份 */SKILL.md：技能文件是交付给 Agent 的配置，
//   只参与命名校验（技能目录名计入已登记配置名），guard: false 不设守护要求——不强制每个
//   技能都有守护测试；非法值沿配置登记的 fail-loud 校验抛错，与 hooksDir 同口径。
// 证据三级（不满足即报，messageId 分列）：
// ① 守护测试文件存在：按统一命名定位——「以 .test.(mjs|ts|mts|cts) 结尾、后缀段可省」，
//   配置 basename 去扩展名作前缀锚（package.json → package.test.mjs 或
//   package-fields.test.mjs、eslint.config.mjs → eslint.config.test.mjs 或
//   eslint.config-rules.test.mjs，命名约定单一来源见 lib/naming-conventions.mjs，
//   BUG-20261224-002），只在 testDir 的 config 目录内递归查找；其他分区的同名文件不算守护载体。
// ② 真实读取：与 config 分区共用 AST 证据，识别实际配置 import 或绑定到 fs 的读取调用。
//   路径须可静态确认，可追踪常量别名；仅提到路径、未调用函数与普通同名读取对象不算。
// ③ 关键字段断言：node:assert 按词法绑定归因，实际比较值须来自配置读取结果，且验证
//   关键字段；局部假对象、遮蔽绑定与断言说明里的字段文字不能代替证据。不执行源码。
// 递归命名校验（BUG-20261224-002）：config 分区内（含任意深度子目录，跳过 node_modules 与
// 点号目录）凡属旧命名形态（-test. 连字符单数与 -tests. 连字符复数）的测试文件逐个独立报告
// 命名诊断并附相对仓库根的 POSIX 相对路径；命名校验按文件名判定、不解析内容，与守护证据核对
// 分别执行——错名文件不计入守护，即使已登记配置的守护齐备也不省略；点分形态文件（.test.，
// 含非守护名文件）一律放行，不再核前缀是否对应已登记配置名。非测试形态的文件（分区内共享
// helper 等）不参与命名校验。
// 锚点为包根的根配置（eslint.config.mjs / eslint.config.ts，无需 JSON parser——挂在可选 parser
// 上的规则在未接线时静默失效，违背 fail-loud），自锚定包根，报告落在根配置的 Program 节点；
// 无根配置文件的项目不接线本规则。存在才要求：packageJsonPath 指向的清单在仓库中不存在时
// 不设该条要求；根配置守护对象按实际存在的形态登记。
// testDir 与 packageJsonPath 均为相对路径，绝对传入即抛（fail-loud，防配置错误静默失效）。
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { i_projectRootOf } from '../lib/attributions.mjs';
import { i_configEntries, i_configTestEvidence } from '../lib/config-test-analysis.mjs';
import { i_ROOT_CONFIGS, i_isConfigCoverTestName, i_configCoverTestName, i_isLegacyCoverTestName } from '../lib/naming-conventions.mjs';

const DEFAULT_TEST_DIR = 'scripts/tests';
// 私有：目录树递归收集全部文件（跳过 node_modules 与点号目录，家族枚举口径）。
function f_walkFiles(dir, out = []) {
 for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
  if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
  const full = path.join(dir, entry.name);
  if (entry.isDirectory()) f_walkFiles(full, out);
  else if (entry.isFile()) out.push(full);
 }
 return out;
}

export default {
 meta: {
  type: 'problem',
  docs: { description: '关键配置文件必须有守护测试：根配置、packageJsonPath 清单与 hooksDir 中的 hook JSON 须有统一命名（以 .test.mjs 结尾、后缀段可省，如 package.test.mjs / package-fields.test.mjs）的测试，真实读取并断言关键字段（node:assert 绑定归因）；config 分区内的旧命名（-test.、-tests.）测试文件逐个报告相对路径' },
  schema: [{
   type: 'object',
   properties: {
    testDir: { type: 'string' },
    packageJsonPath: { type: 'string' },
    hooksDir: { type: 'string' },
    skillsDir: { type: 'string' },
   },
   additionalProperties: false,
  }],
  messages: {
   missingConfigTestFile: "配置 '{{config}}' 的守护测试文件 '{{test}}' 不存在：按统一命名（以 .test.mjs 结尾、后缀段可省，如 package.json → package.test.mjs 或 package-fields.test.mjs）放在 testDir 的 config 目录内提供守护测试，其他分区的文件不算",
   configTestNoRead: "守护测试 '{{test}}' 未真实读取配置 '{{config}}'：须实际导入该配置，或通过已绑定的 fs API 读取可静态确认的路径；只提到路径或未调用的函数不能作证",
   configTestNoFieldAssertion: "守护测试 '{{test}}' 未断言配置 '{{config}}' 的关键字段（{{fields}}）：node:assert 的实际比较值须来自配置读取结果，假对象与说明文本不能代替",
   configTestNaming: "config 分区测试文件 '{{file}}' 不符合统一命名（以 .test.mjs 结尾）：旧命名（-test.、-tests. 连字符形态）判错名，错名文件不计入守护",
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
  // packageJsonPath：清单条目路径（相对包根，与工厂同名入参桥接），绝对传入即抛。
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
  const entries = i_configEntries(root, { packageJsonPath: packageJsonPathInput, hooksDir: options.hooksDir, skillsDir: options.skillsDir });

  // 守护测试定位与证据核验；扫描读取意外失败不吞——fail-loud，交给 ESLint 暴露
  //（testDir 缺失按无守护测试文件如实报告）。
  function guardOf(entry) {
   const configPath = path.join(root, entry.config);
   const displayName = i_configCoverTestName(entry.config);
   // 守护测试只认 testDir 下 config 分区内的统一命名文件（以 .test.(mjs|ts|mts|cts) 结尾、
   // 后缀段可省，前缀锚为配置主干）：其他分区的同名文件各有入口纪律，不能充当配置守护。
   const configDir = path.join(testDir, 'config');
   const candidates = fs.existsSync(configDir) ? f_walkFiles(configDir).filter((file) => i_isConfigCoverTestName(path.basename(file), entry.config)) : [];
   const existing = candidates.filter((file) => fs.existsSync(file));
   if (existing.length === 0) {
   return { ok: false, messageId: 'missingConfigTestFile', data: { config: entry.config, test: displayName } };
   }
   const fields = entry.fields;
   const analyses = existing.map((file) => ({ file, evidence: i_configTestEvidence(file, configPath, fields, parser, fs.readFileSync(file, 'utf8'), root) }));
   const satisfied = (evidence) => evidence.read && evidence.fieldAssert;
   if (analyses.some((item) => satisfied(item.evidence))) return { ok: true };
   // 全候选不满足：有读取缺字段断言优先报（可定位到具体文件），全无读取报 configTestNoRead。
   const withRead = analyses.find((item) => item.evidence.read);
   if (withRead) {
    return { ok: false, messageId: 'configTestNoFieldAssertion', data: { config: entry.config, test: path.relative(testDir, withRead.file).split(path.sep).join('/'), fields: fields.join('、') } };
   }
   return { ok: false, messageId: 'configTestNoRead', data: { config: entry.config, test: path.relative(testDir, analyses[0].file).split(path.sep).join('/') } };
  }

  return {
  Program(node) {
   // 递归命名校验（与守护证据核对分别执行）：config 分区内旧命名形态（-test. 与 -tests.）的
   // 文件逐个报告，附相对仓库根的 POSIX 相对路径；点分形态（含非守护名文件）一律放行，不再核
   // 前缀是否对应已登记配置名；非测试形态的文件（共享 helper 等）不参与。
   const configDir = path.join(testDir, 'config');
   if (fs.existsSync(configDir)) {
    for (const file of f_walkFiles(configDir)) {
     const name = path.basename(file);
     if (!i_isLegacyCoverTestName(name)) continue;
     context.report({ node, messageId: 'configTestNaming', data: { file: path.relative(root, file).split(path.sep).join('/') } });
    }
   }
   for (const entry of entries) {
    // 技能条目（skillsDir 下的 SKILL.md，guard: false）不设守护要求：不强制每个技能都有
    // 守护测试（README 既有契约）；命名校验按结尾形态独立执行，与登记清单无关。
    if (entry.guard === false) continue;
    // 存在才要求：清单条目在仓库中不存在时不设该条要求（根配置条目由锚点判定保证存在）。
    if (!fs.existsSync(path.join(root, entry.config))) continue;
    const guard = guardOf(entry);
    if (!guard.ok) context.report({ node, messageId: guard.messageId, data: guard.data });
   }
  },
  };
 },
};
