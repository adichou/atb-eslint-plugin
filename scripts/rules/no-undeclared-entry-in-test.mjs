// 测试文件按 bin/export/ui/config 声明类型，并核验实际业务入口或配置读取与字段断言。
// 静态分析只证明可解析的调用关系，不执行测试、业务模块或字符串形式的受检代码。
import path from 'node:path';
import { i_testCaseScopes } from '../lib/test-case-scopes.mjs';
import { i_projectRootOf } from '../lib/attributions.mjs';
import { i_hookEntries } from '../lib/hook-entries.mjs';
import { i_builtinModuleAllows } from '../lib/test-module-exceptions.mjs';
import { i_configEntries, i_configTestName, i_configTestEvidence } from '../lib/config-test-analysis.mjs';
import { i_testEntryManifest, i_testCommandWords, i_resolveTestModule, i_isTestImportEntry, i_analyzeTestEntries, i_isHostAdapterInit } from '../lib/test-entry-analysis.mjs';
import { i_isConfigCoverTestName, i_configTestNames, i_isTestFileName } from '../lib/naming-conventions.mjs';
import { i_citedContext } from '../lib/references.mjs';

// 私有：路径包含关系按完整目录段判定。
function f_inside(root, file) {
  const relative = path.relative(root, file);
  return relative === '' || (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith(`..${path.sep}`));
}

// 私有：动态值只允许出现在端口或查询参数，主机与首页路径必须可确认。
function f_matchesIndex(url, index) {
  if (typeof url !== 'string') return false;
  const match = url.match(/^http:\/\/127\.0\.0\.1:(\d+|__dynamic__)(\/[^?#]*)?(?:[?#].*)?$/);
  if (!match) return false;
  const port = match[1];
  return (port === '__dynamic__' || Number(port) > 0 && Number(port) <= 65535) && (match[2] || '/') === index;
}

export default {
  meta: {
    type: 'problem',
    docs: { description: '按每个用例检查入口：bin 调用声明命令、export 导入公开入口、ui 启动并导航首页、config 读取登记配置并断言关键字段；追踪实际调用的 helper' },
    schema: [{
      type: 'object',
      properties: {
        testDir: { type: 'string' },
        hooksDir: { type: 'string' },
        skillsDir: { type: 'string' },
        packageJsonPath: { type: 'string' },
        referencesDir: { type: 'string', minLength: 1 },
        uiTest: {
          type: ['object', 'null'],
          properties: { enabled: { type: 'boolean' }, startup: { type: 'string' }, index: { type: 'string' } },
          additionalProperties: false,
        },
      },
      additionalProperties: false,
    }],
    // 文案末尾 {{citation}} 引用参考文档出处（REQ-20261215-005 SPEC-04，lib/references.mjs 注入）。
    messages: {
      testOutsidePartitions: "测试文件 '{{file}}' 不在测试分区（bin/export/ui/config）内：每篇测试必须归入一个分区声明所测业务 {{citation}}",
      undeclaredConfigTest: 'config 分区只能测试已登记的 packageJsonPath、eslint.config.mjs、hooksDir 配置或 skillsDir 下的技能文件，文件名须采用对应的约定守护名 {{citation}}',
      configTestNoRead: 'config 分区测试必须实际导入或通过已绑定的 fs API 读取对应配置；路径字符串、未调用函数和假读取对象不算证据 {{citation}}',
      configTestNoFieldAssertion: 'config 分区测试必须用 node:assert 对真实配置读取结果断言字段（逐例不限定字段，关键字段由约定守护用例负责），假对象与断言说明文本不能代替 {{citation}}',
      undeclaredEntry: "bin 分区测试的驱动目标 '{{file}}' 不在 package.json bin 声明块或 hooksDir 的 hook 命令声明中 {{citation}}",
      unresolvableEntry: '进程驱动的脚本目标无法静态解析，请改为明确路径常量以便入口核验 {{citation}}',
      importOffExportFace: "export 分区测试 import 的 '{{file}}' 不在 package.json exports/main 声明面：导出 API 业务测试只能经声明面文件测试 {{citation}}",
      driveOffStartup: "ui 分区测试没有执行 uiTest.startup（'{{startup}}'）要求的命令参数 {{citation}}",
      configStartupMissing: 'uiTest 已启用但未声明 startup：必须声明启动命令 {{citation}}',
      startupOffBin: "uiTest.startup 的入口文件 '{{file}}' 不在 package.json bin 声明块 {{citation}}",
      invalidIndexConfig: 'uiTest.index 必须是站内首页路径，例如 / 或 /index.html，不能包含协议、查询或片段 {{citation}}',
      spawnInExportPartition: 'export 分区测试的进程驱动放错分区：本包 bin 应移至 bin/ 或 ui/；本包公开子进程 API 可自测，仅 litenvi-node 内置的原生对照文件可调用原生进程 {{citation}}',
      missingBinEntry: 'bin 分区测试必须实际调用 package.json bin 声明块或 hooksDir 的 hook 命令文件；只导入 helper 或运行测试 runner 不算业务入口 {{citation}}',
      missingExportEntry: 'export 分区每个用例必须实际使用 package.json exports/main 声明的入口；内建、第三方依赖和未调用的 helper 不算被测入口 {{citation}}',
      missingStartupCall: "ui 分区测试必须实际执行 uiTest.startup 命令（'{{startup}}'），可通过已调用的 helper 完成 {{citation}}",
      missingIndexNavigation: "ui 分区测试必须通过浏览器页面导航到 http://127.0.0.1:{port}{{index}}，可通过已调用的 helper 完成 {{citation}}",
      invalidIndexNavigation: "未找到符合约定的首页导航：应访问 http://127.0.0.1:{port}{{index}}，实际 '{{url}}' {{citation}}",
      helperAnalysisFailed: "无法分析测试入口调用链 '{{file}}'：{{message}} {{citation}}",
    },
  },
  create(rawContext) {
    const context = i_citedContext(rawContext, 'test-entry.md', '入口从哪里读取');
    const options = context.options[0] || {};
    const cwd = context.cwd || context.getCwd();
    const testDirInput = options.testDir || 'scripts/tests';
    if (path.isAbsolute(testDirInput)) throw new Error(`testDir 必须是相对仓库根的相对路径，不接受绝对路径：${testDirInput}`);
    const testDir = path.resolve(cwd, testDirInput);
    const filename = path.resolve(context.filename || context.getFilename());
    // 测试文件身份（单一来源见 naming-conventions）：`.test.[cm]?js`、`.test.(ts|mts|cts)` 与
    // `-tests.(mjs|ts|mts|cts)`（旧连字符复数形态）——TS 测试文件与 JS 同一分区与入口纪律
    // （REQ-20261215-003 SPEC-04、REQ-20261215-004 命名变体），不因扩展名绕过检查。
    if (!f_inside(testDir, filename) || !i_isTestFileName(path.basename(filename))) return {};
    const root = i_projectRootOf(filename);
    if (!root) return {};
    const ui = options.uiTest;
    const uiEnabled = !!ui && ui.enabled !== false;
    const partition = path.relative(testDir, filename).split(path.sep)[0];

    return {
      'Program:exit'(node) {
        let reported = false;
        const report = (messageId, data = {}, location = node) => { reported = true; context.report({ node: location, messageId, data }); };
        if (!['bin', 'export', 'config', ...(uiEnabled ? ['ui'] : [])].includes(partition)) {
          report('testOutsidePartitions', { file: path.relative(testDir, filename) }); return;
        }
        let info;
        try {
          info = i_testEntryManifest(root);
          const hooks = i_hookEntries(root, options.hooksDir);
          info.scriptEntries = new Set([...info.bins, ...hooks.scripts]);
          info.hookConfigs = new Set(hooks.configs.map(entry => path.resolve(root, entry.config)));
        }
        catch (error) { report('helperAnalysisFailed', { file: 'package.json', message: error.message }); return; }
        const cases = i_testCaseScopes(context);
        for (const testCase of cases.length ? cases : [null]) checkCase(testCase);
        function checkCase(testCase) {
        reported = false;
        const report = (messageId, data = {}, location = testCase?.node || node) => { reported = true; context.report({ node: location, messageId, data }); };
        if (partition === 'config') {
          // 守护名按既有点分名族认定（行为不变），并扩族到统一命名候选谓词（BUG-20261224-002
          // SPEC-04）：`<配置主干>.test.(ext)` 与 `<配置主干>-<后缀段>.test.(ext)` 任一即对应
          // 配置的守护测试。
          const guardName = path.basename(filename);
          const entries = i_configEntries(root, options).filter(entry => i_configTestName(entry.config) === guardName || i_configTestNames(entry.config).includes(guardName) || i_isConfigCoverTestName(guardName, entry.config));
          if (!entries.length) { report('undeclaredConfigTest'); return; }
          const evidence = entries.map(entry => ({ fields: entry.fields, ...i_configTestEvidence(filename, path.resolve(root, entry.config), entry.fields, context.languageOptions.parser, context.sourceCode.text, root, testCase) }));
          // 逐例只要求对真实读取结果断言字段；关键字段（entry.fields）由守护用例按文件级负责（no-missing-config-tests）。
          // 技能文件没有固定关键字段（fields 为空）：文件级也只要求对读到的原文有断言。
          const asserted = item => testCase ? item.assertOrigin : item.fieldAssert || !item.fields.length && item.assertOrigin;
          if (!evidence.some(item => item.read && asserted(item))) report(evidence.some(item => item.read) ? 'configTestNoFieldAssertion' : 'configTestNoRead');
          return;
        }
        const startup = uiEnabled ? i_testCommandWords(ui.startup) || [] : [];
        if (startup[0] === 'node' || startup[0] === 'node.exe') startup.shift();
        if (uiEnabled && !startup.length) { report('configStartupMissing'); return; }
        const startupFile = startup.length ? info.commands.get(startup[0]) || path.resolve(root, startup[0]) : null;
        if (uiEnabled && !info.bins.has(startupFile)) { report('startupOffBin', { file: startup[0] }); return; }
        const indexInput = ui?.index ?? '/';
        if (uiEnabled && (!indexInput || /[:?#]|__dynamic__/.test(indexInput))) { report('invalidIndexConfig'); return; }
        const index = `/${indexInput.replace(/^\/+/, '')}`;
        const evidence = i_analyzeTestEntries({ context, filename, root, testDir, info, testCase });
        for (const failure of evidence.failures) report('helperAnalysisFailed', { file: failure.file, message: failure.message }, failure.node);
        if (partition === 'export') {
          let found = testCase ? evidence.uses.some(item => item.phase !== 'cleanup') : false;
          for (const item of evidence.imports) {
            const target = i_resolveTestModule(root, info, item.file, item.specifier);
            if (target && f_inside(testDir, target)) continue;
            if (target && i_isTestImportEntry(root, info, target)) { if (!testCase) found = true; continue; }
            const self = item.specifier === info.manifest.name || item.specifier.startsWith(`${info.manifest.name}/`);
            if (self || target && f_inside(root, target)) report('importOffExportFace', { file: target ? path.relative(root, target) : item.specifier }, item.node);
          }
          const nativeReference = i_builtinModuleAllows(filename, 'node:child_process');
          for (const drive of evidence.drives) {
            // 启动本包 bin 优先按命令分区处理；API 自测与原生对照登记均不能覆盖它。
            const ownBin = info.scriptEntries.has(drive.target);
            const native = drive.source === 'node:child_process' || drive.source === 'child_process';
            if (!ownBin && (drive.selfPublicApi || native && nativeReference)) continue;
            report('spawnInExportPartition', {}, drive.node);
          }
          if (!found && !reported && !testCase?.container) report('missingExportEntry');
          return;
        }
        let found = false;
        const mismatches = [];
        // 宿主工具（终端 Bash / exec_command 与文件 Write / Read / Edit / apply_patch）只证明出自 lite-ai-agent；
        // 同一用例的调用链里见过 initAdapter 才认定是宿主实例上的调用。遍历模式下 initAdapter 调用会记入 calls；
        // 取值器等求值模式路径不记 calls，但驱动的值链自带 initAdapter（viaAdapter）。
        const hostReady = drive => !drive.host || drive.viaAdapter || evidence.calls.some(call => i_isHostAdapterInit(call.callee));
        for (const drive of evidence.drives) {
          // 宿主终端工具的命令串是被测输入：bin 分区里只要是经宿主实例发起的调用就算入口，不按命令模式（裸命令等）提前排除。
          if (drive.host && partition === 'bin') { if (drive.phase !== 'cleanup' && hostReady(drive)) found = true; continue; }
          // 宿主终端调用含 shell 控制符、命令串未解析：bin 分区已按宿主发起判定；ui 分区没有可匹配的启动命令，不参与判定。
          if (drive.mode === 'hostCommand') continue;
          // 交付类用例：交付包由 `npm pack` 生成、命令由 `npm install` 安装，本产品不提供对应入口；bin 分区里执行了
          // 这类命令就算走过入口，之后对产物与安装结果的读取与断言由用例运行时保证。其他分区不认。
          if (drive.mode === 'pack') { if (partition === 'bin' && drive.phase !== 'cleanup') found = true; continue; }
          // 内联脚本可用于测试进程装配，但不能充当清单文件或服务启动的正向证据。
          if (drive.mode === 'inline' || drive.mode === 'command') continue;
          if (drive.mode === 'hostTool') { if (drive.phase !== 'cleanup' && hostReady(drive)) found = true; continue; }
          if (!drive.target) { report('unresolvableEntry', {}, drive.node); continue; }
          if (partition === 'bin') {
            if (info.scriptEntries.has(drive.target)) { if (drive.phase !== 'cleanup') found = true; }
            else if (!f_inside(testDir, drive.target)) report('undeclaredEntry', { file: drive.head }, drive.node);
          } else if (drive.phase !== 'cleanup' && hostReady(drive) && drive.target === startupFile && startup.slice(1).every((word, index) => drive.args?.[index + 1] === word)) found = true;
          else mismatches.push(drive);
        }
        if (partition === 'bin') {
          if (!found && !reported && !testCase?.container) report('missingBinEntry');
          return;
        }
        // 没有可定位的调用节点时，把报告落到这条用例的声明处，而不是整个文件的根节点——否则诊断不带用例名与行号，难以定位。
        if (!found && !reported && !testCase?.container) report(mismatches.length ? 'driveOffStartup' : 'missingStartupCall', { startup: ui.startup }, mismatches[0]?.node || testCase?.node || node);
        if (!evidence.navigations.some(item => item.phase !== 'cleanup' && f_matchesIndex(item.url, index)) && !reported && !testCase?.container) {
          const navigation = evidence.navigations[0];
          report(navigation ? 'invalidIndexNavigation' : 'missingIndexNavigation', { index, url: String(navigation?.url ?? '无法静态解析') }, navigation?.node || testCase?.node || node);
        }
        }
      },
    };
  },
};
