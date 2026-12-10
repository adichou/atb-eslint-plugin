// 每个用例及其实际 helper 调用链必须完成需要的 lite 装配与清理。
// 只继承适用祖先 hook；after 不能提供执行前装配，兄弟用例和未调用函数不能补证。
// 共享 fixture 的文件级 after 可按实际调用模块归属承担卸载，不要求每例重复关闭共享资源。
// 共享调用分析按 AST/绑定处理别名，不再回退到整个 helper 文件的文本匹配。
import { i_caseLifecycle } from '../lib/test-case-lifecycle.mjs';

const DEFAULT_SWITCHES = {
 'lite-fs': 't_mock', 'lite-child_process': 't_mock', 'lite-process': 't_mock',
 'lite-http': 't_mock', 'lite-server': 't_mock', 'lite-timer': 't_mock',
 // lite-browser-timer 随模块退役移出装配清单（REQ-20261208-006）：看板轮询改回原生 setInterval，
 // 页面时间统一由 page.clock（统一入口）控制，页面端不再有该门面装配。
 'lite-cmd-git': 't_install',
};

export default {
 meta: {
 type: 'problem',
 docs: { description: 'litenvi 门面 mock 装配纪律：每例可达调用链使用需开关门面须有适用装配与清理（litenvi 铁律）' },
 schema: [{
 type: 'object',
 properties: {
 testRunnerSource: { type: 'string' },
 switches: { type: 'object', additionalProperties: { type: 'string', enum: ['t_mock', 't_install'] } },
 helperDepth: { type: 'integer', minimum: 1, maximum: 5 },
 },
 additionalProperties: false,
 }],
 messages: {
 caseAnalysisFailed: '无法分析当前用例的环境调用链：{{message}}',
 missingSwitch: "用例「{{test}}」使用 {{module}}，但本例及适用 hook/helper 链内没有对应的 {{switch}} 装配——测试须先装配内存世界（或经共享 helper 装配），不得未 mock 使用 lite 门面",
 missingUnmock: "用例「{{test}}」使用 {{module}} 且有 {{switch}} 装配，但 helper 链内缺少本例或同生命周期的 t_unmock 清理——进程级单例状态会泄漏到后续用例",
 },
 },

 create(context) {
 const switches = { ...DEFAULT_SWITCHES, ...(context.options[0]?.switches || {}) };
 const perCase = i_caseLifecycle(context, 'mock', switches);
 return perCase ? { 'Program:exit'() { perCase.i_check(); } } : {};
 },
};
