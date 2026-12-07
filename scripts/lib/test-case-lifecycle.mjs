// 用例级环境纪律：仅使用本例可达调用及适用 hooks 的证据，不借用同文件其他用例。
import path from 'node:path';
import { i_projectRootOf } from './attributions.mjs';
import { i_testCaseScopes } from './test-case-scopes.mjs';
import { i_testEntryManifest, i_analyzeTestEntries } from './test-entry-analysis.mjs';
import { i_builtinModuleAllows } from './test-module-exceptions.mjs';

const f_CACHE = new WeakMap();

// 私有：相同 ESLint 源码对象内复用按例调用图，不跨 lint/文件系统世界缓存。
function f_cases(context) {
  const key = JSON.stringify([context.options[0]?.testDir, context.options[0]?.testRunnerSource, context.options[0]?.helperDepth]);
  const cache = f_CACHE.get(context.sourceCode) || new Map();
  if (cache.has(key)) return cache.get(key);
  const root = i_projectRootOf(context.filename);
  if (!root) return [];
  const cases = i_testCaseScopes(context);
  const info = i_testEntryManifest(root);
  const parts = path.relative(root, context.filename).split(path.sep);
  const partition = parts.findIndex(part => ['bin', 'export', 'ui', 'config'].includes(part));
  const inferred = partition >= 0 ? path.join(...parts.slice(0, partition)) : path.dirname(path.relative(root, context.filename));
  const testDir = path.resolve(root, context.options[0]?.testDir || inferred || '.');
  const result = cases.map(testCase => ({ testCase, evidence: i_analyzeTestEntries({ context, filename: context.filename, root, testDir, info, testCase }) }));
  cache.set(key, result);
  f_CACHE.set(context.sourceCode, cache);
  return result;
}

// 私有：模块原始引用身份；同一进程字段恢复须来自保存的同一字段。
function f_state(value) {
  if (!['node:process', 'process'].includes(value?.source)) return null;
  const name = value.chain.join('.');
  return /^env\.[^.]+$/.test(name) || ['argv', 'exitCode'].includes(name) ? name : null;
}

// 内部：返回逐例检查 visitor；没有用例注册的 helper 文件继续由原规则核对本地契约。
export function i_caseLifecycle(context, kind, switches = {}) {
  const cases = f_cases(context);
  if (!cases.length) return null;
  return { i_check() {
    for (const { testCase, evidence } of cases) {
      const emit = (node, messageId, data) => context.report({ node: node || testCase.node, messageId, ...(data ? { data } : {}) });
      for (const failure of evidence.failures) emit(testCase.node, 'caseAnalysisFailed', { message: failure.message });
      const calls = evidence.calls;
      if (kind === 'mock') {
        if (i_builtinModuleAllows(context.filename, 'node:fs')) continue;
        const uses = new Map();
        for (const access of [...evidence.accesses, ...calls.map(call => ({ ...call, value: call.callee, invocation: true }))]) {
          const value = access.value;
          if (!value?.source?.startsWith('litenvi-node/')) continue;
          const module = value.source.slice('litenvi-node/'.length).replace(/\.mjs$/, '');
          const method = value.chain.at(-1);
          if (!switches[module] || ['t_mock', 't_unmock', 't_install'].includes(method) || access.phase === 'cleanup') continue;
          // 从模块命名空间取出门面对象本身只取得引用。调用或读取其运行字段仍需装配。
          const facadeExport = method === 'default' || module === 'lite-process' && method === 'liteProcess';
          if (!access.invocation && value.namespace && value.chain.length === 1 && facadeExport) continue;
          uses.set(module, value.source);
        }
        for (const [module, source] of uses) {
          const on = calls.filter(call => call.callee.source === source && call.callee.chain.at(-1) === switches[module] && call.phase !== 'cleanup');
          const off = calls.filter(call => call.callee.source === source && call.callee.chain.at(-1) === 't_unmock' && call.phase === 'cleanup');
          const test = testCase.node.arguments[0]?.value ?? testCase.callback.id?.name ?? '(匿名用例)';
          if (!on.length) emit(testCase.node, 'missingSwitch', { test, module: source, switch: switches[module] });
          else if (switches[module] === 't_mock' && on.some(start => !off.some(end => {
            if (end.inCase) return true;
            // 文件/套件的 after，或实际 fixture 的共享收尾，都可承担资源卸载；无关模块不能补证。
            const owner = end.lifecycle?.file ?? end.file;
            const owned = owner === context.filename || start.viaModules?.includes(owner);
            return owned && (end.lifecycle?.shared || !start.inCase && !end.inCase);
          }))) emit(testCase.node, 'missingUnmock', { test, module: source, switch: switches[module] });
        }
      }
      if (kind === 'process') {
        const restores = evidence.assignments.filter(item => item.phase === 'cleanup' && f_state(item.left) && f_state(item.left) === f_state(item.right));
        for (const mutation of evidence.assignments) if (mutation.phase !== 'cleanup' && f_state(mutation.left)
          && !restores.some(item => f_state(item.left) === f_state(mutation.left) && !!item.inCase === !!mutation.inCase)) emit(mutation.node, 'globalStateLeak');
      }
      if (kind === 'onRun') {
        const hooks = calls.filter(call => call.callee.source === 'litenvi-node/lite-cmd-mgr.mjs' && call.callee.chain.at(-1) === 't_onRun');
        for (const install of hooks) if (install.args[0] !== null && !hooks.some(reset => reset.args[0] === null && reset.phase === 'cleanup'
          && reset.callee.resource === install.callee.resource && !!reset.inCase === !!install.inCase)) emit(install.node, 'missingHookReset');
      }
      if (kind === 'injection') {
        const installs = calls.filter(call => call.callee.source?.startsWith('litenvi-node/lite-') && call.callee.chain.at(-1) === 't_inject' && !call.callee.removes && !call.expectedFailure && call.args[0]?.members?.get('once') !== true);
        for (const install of installs) {
          const removed = calls.some(reset => reset.callee === install.result && (reset.phase === 'cleanup' || calls.indexOf(reset) > calls.indexOf(install)) && !!reset.inCase === !!install.inCase);
          const disposed = calls.some(reset => reset.callee.source === install.callee.source && ['litenvi-node/lite-fs.mjs', 'litenvi-node/lite-http.mjs', 'litenvi-node/lite-server.mjs'].includes(reset.callee.source)
            && reset.callee.chain.at(-1) === 't_unmock' && reset.phase === 'cleanup' && !!reset.inCase === !!install.inCase);
          if (!removed && !disposed) emit(install.node, 'unregisteredInject');
        }
      }
    }
  } };
}
