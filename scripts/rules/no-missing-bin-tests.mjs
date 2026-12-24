// atb/no-missing-bin-tests — package.json bin 声明的每个命令必须有实际调用其入口的测试用例。
// 现有入口规则（no-undeclared-entry-in-test）从用例出发核对驱动目标；本规则补反方向：往清单
// 新增 bin 命令后，即使没有任何用例调用它，入口检查也可能全绿。锚点为包根的根配置
//（eslint.config.mjs / eslint.config.ts，双形态见 lib/naming-conventions.mjs）
// （家族内置常量——挂在其上必然接线，无需 JSON parser），自锚定包根读真实清单 bin 字段
// （字符串形态按包名短名认定单命令，对象形态逐键枚举），逐命令核对：
// ① 候选用例存在：testDir 的 bin 分区（缺省 scripts/tests/bin）内递归收集，文件名匹配统一命名
//   '以 .test.(mjs|ts|mts|cts) 结尾、后缀段可省'（前缀锚取清单 bin 的命令名，不再是入口文件名，
//   即 <命令名>.test.(ext) 或 <命令名>-<后缀段>.test.(ext)；命名约定单一来源见
//   lib/naming-conventions.mjs，BUG-20261224-002）；
// ② 实际调用入口：经 i_analyzeTestEntries 全文件静态调用图核对——进程驱动的目标路径等于清单
//   解析出的入口绝对路径、且不在收尾（cleanup）阶段才算；直接调用、经实际调用的 helper 驱动
//   与按声明命令名启动等价。只读取清单、提到命令名、驱动其他命令的入口、npm pack/install 交付
//   类调用与无法归因目标的宿主工具调用，都不能归因到具体入口，一律不算覆盖。多个命令共用同一
//   入口文件时，这批用例同时覆盖共用它的全部命令（诊断仍逐命令给出命令名与其入口文件）。
// ③ 存在才要求：bin 指向的入口文件在仓库中不存在时不设该条要求（入口缺失属清单错误，不由本
//   规则报，与配置守护「清单条目不存在不设要求」同口径）。
// ④ 递归命名校验（BUG-20261224-002）：bin 分区内（含任意深度子目录，跳过 node_modules 与点号
//   目录）凡属旧命名形态（-test. 连字符单数与 -tests. 连字符复数）的测试文件，逐个独立报告命名
//   诊断并附相对仓库根的 POSIX 相对路径；命名校验按文件名判定、不解析内容，与覆盖核对分别执行
//   ——错名文件不计入覆盖，即使分区里已有合规用例满足覆盖要求也不省略；点分形态文件（.test.，
//   含非守护名文件）一律放行，不再核前缀是否对应清单命令名。非测试形态的文件（共享 helper 等）
//   不参与命名校验。
// 静态分析不执行受检命令、测试或 helper；候选用例分析失败（解析失败、超出预算）明确报错且不
// 计入覆盖。testDir 为相对仓库根的相对路径，绝对传入即抛（fail-loud，家族口径）。
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { i_projectRootOf } from '../lib/attributions.mjs';
import { i_testEntryManifest, i_analyzeTestEntries } from '../lib/test-entry-analysis.mjs';
import { i_ROOT_CONFIGS, i_isCoverTestName, i_isLegacyCoverTestName, i_parseOptionsOf, i_parserOf } from '../lib/naming-conventions.mjs';
import { i_citedContext } from '../lib/references.mjs';

const DEFAULT_TEST_DIR = 'scripts/tests';
const BIN_PARTITION = 'bin';

// 私有：bin 分区内递归收集全部文件（跳过 node_modules 与点号目录，家族枚举口径）；不做命名
// 过滤——每个入口按自己的命名约定筛选。
function f_walkBinPartition(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) f_walkBinPartition(full, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

// 私有：候选用例的全文件静态调用分析（不逐例、不执行任何被分析代码）。解析与 helper 加载
// 失败转为显式失败结果，不计入覆盖，由调用方明确报告。
function f_analyzeCandidate(file, { parser, cwd, root, testDir, info }) {
  // 候选用例按目标文件扩展名取解析器（TS 系变体命名用 typescript-eslint，未安装回退传入解析器）。
  const parseOptions = i_parseOptionsOf(file);
  const fileParser = i_parserOf(file, parser);
  try {
    const text = fs.readFileSync(file, 'utf8');
    const parsed = fileParser.parseForESLint ? fileParser.parseForESLint(text, parseOptions).ast : fileParser.parse(text, parseOptions);
    const evidence = i_analyzeTestEntries({
      context: { options: [], cwd, filename: file, sourceCode: { ast: parsed }, languageOptions: { parser } },
      filename: file,
      root,
      testDir,
      info,
      testCase: null,
    });
    if (evidence.failures.length) return { ok: false, message: evidence.failures[0].message };
    return { ok: true, drives: evidence.drives };
  } catch (error) {
    return { ok: false, message: error.message };
  }
}

// 私有：候选用例是否实际驱动了指定入口（目标路径相等且不在收尾阶段）。
function f_drivesEntry(analysis, entry) {
  return analysis.drives.some(drive => drive.target === entry && drive.phase !== 'cleanup');
}

export default {
  meta: {
    type: 'problem',
    docs: { description: 'package.json bin 声明的每个命令必须有实际调用其入口的测试用例：testDir 的 bin 分区内按统一命名（以 .test.(mjs|ts 等约定变体) 结尾、后缀段可省，前缀取清单命令名，如 <命令名>.test.mjs / <命令名>-<后缀段>.test.mjs）命名，经静态调用图核对直接、经实际调用的 helper 或按声明命令名启动驱动入口；只读清单、提到命令名与驱动其他命令不算；分区内的旧命名（-test.、-tests.）测试文件逐个报告相对路径' },
    schema: [{
      type: 'object',
      properties: {
        testDir: { type: 'string' },
        referencesDir: { type: 'string', minLength: 1 },
      },
      additionalProperties: false,
    }],
    // 文案末尾 {{citation}} 引用参考文档出处（REQ-20261215-005 SPEC-04，lib/references.mjs 注入）。
    messages: {
      missingBinTestFile: "bin 命令 '{{command}}' 的入口 '{{entry}}' 没有对应测试用例：请在 testDir 的 bin 分区提供 '{{test}}' 命名并实际调用该入口的用例（直接调用、经实际调用的 helper 驱动或按声明命令名启动） {{citation}}",
      binTestNoDrive: "bin 命令 '{{command}}' 的入口 '{{entry}}' 的命名匹配测试没有实际调用该入口：只读取清单、提到命令名或调用其他命令不算覆盖 {{citation}}",
      binTestAnalysisFailed: "无法分析 bin 测试 '{{file}}' 的入口调用链：{{message}} {{citation}}",
      binTestNaming: "bin 分区测试文件 '{{file}}' 不符合统一命名（以 .test.mjs 结尾）：旧命名（-test.、-tests. 连字符形态）判错名，错名文件不计入覆盖 {{citation}}",
      binManifestUnreadable: '无法读取 package.json 的 bin 声明：{{message}} {{citation}}',
    },
  },

  create(rawContext) {
    const context = i_citedContext(rawContext, 'test-entry.md', '入口从哪里读取');
    // 锚点：包根的根配置（eslint.config.mjs 与 eslint.config.ts 双形态，约定见 naming-conventions）；
    // 其他文件不受检，包外文件不受检。
    const filename = path.resolve(context.filename || context.getFilename());
    const root = i_projectRootOf(filename);
    if (root === null) return {};
    if (!i_ROOT_CONFIGS.includes(path.relative(root, filename).split(path.sep).join('/'))) return {};
    // testDir：相对仓库根的相对路径（缺省 scripts/tests，家族同名同语义），绝对传入即抛。
    const cwd = context.cwd || context.getCwd();
    const options = context.options[0] || {};
    const testDirInput = options.testDir || DEFAULT_TEST_DIR;
    if (path.isAbsolute(testDirInput)) {
      throw new Error(`testDir 必须是相对仓库根的相对路径（前提约束：ESLint 运行目录必须在仓库根），不接受绝对路径：${testDirInput}`);
    }
    const testDir = path.resolve(cwd, testDirInput);
    const parser = context.languageOptions && context.languageOptions.parser;
    // 清单 bin 枚举：读取失败明确报告（fail-loud），不静默当作无命令。
    let info;
    try {
      info = i_testEntryManifest(root);
    } catch (error) {
      context.report({ node: context.sourceCode.ast, messageId: 'binManifestUnreadable', data: { message: error.message } });
      return {};
    }
    const display = (file) => path.relative(root, file).split(path.sep).join('/');
    const analyses = new Map();
    // 命令名清单与按入口的命令分组：共用同一入口的命令共享同一批按各命令名命名的用例
    //（REQ-20261214-003 前缀取命令名口径）。
    const commandNames = [...info.commands.keys()];
    const commandsByEntry = new Map();
    for (const [command, entry] of info.commands) {
      if (!commandsByEntry.has(entry)) commandsByEntry.set(entry, []);
      commandsByEntry.get(entry).push(command);
    }

    return {
      Program(node) {
        const binDir = path.join(testDir, BIN_PARTITION);
        const candidates = fs.existsSync(binDir) ? f_walkBinPartition(binDir) : [];
        // 递归命名校验（与覆盖核对分别执行）：旧命名形态（-test. 与 -tests.）的文件逐个报告，
        // 附相对仓库根的 POSIX 相对路径；点分形态（含非守护名文件）一律放行，不再核前缀是否
        // 对应清单命令名；非测试形态的文件（共享 helper 等）不参与。
        for (const file of candidates) {
          const name = path.basename(file);
          if (!i_isLegacyCoverTestName(name)) continue;
          context.report({ node, messageId: 'binTestNaming', data: { file: display(file) } });
        }
        for (const [entry, commands] of commandsByEntry) {
          // 存在才要求：入口文件不在仓库中时不设该条要求（入口缺失属清单错误）。
          if (!fs.existsSync(entry)) continue;
          const matching = candidates.filter(file => commands.some(command => i_isCoverTestName(path.basename(file), command)));
          const entryDisplay = display(entry);
          if (matching.length === 0) {
            context.report({ node, messageId: 'missingBinTestFile', data: { command: commands[0], entry: entryDisplay, test: `${commands[0]}.test.mjs` } });
            continue;
          }
          let analyzedOk = 0;
          let covered = false;
          for (const file of matching) {
            if (!analyses.has(file)) analyses.set(file, f_analyzeCandidate(file, { parser, cwd, root, testDir, info }));
            const analysis = analyses.get(file);
            if (!analysis.ok) {
              context.report({ node, messageId: 'binTestAnalysisFailed', data: { file: display(file), message: analysis.message } });
              continue;
            }
            analyzedOk += 1;
            if (f_drivesEntry(analysis, entry)) covered = true;
          }
          // 全部候选都分析失败时只报分析失败（覆盖结论未知），不叠加缺覆盖报告。
          if (!covered && analyzedOk > 0) {
            for (const command of commands) {
              context.report({ node, messageId: 'binTestNoDrive', data: { command, entry: entryDisplay } });
            }
          }
        }
      },
    };
  },
};
