import { i_caseLifecycle } from '../lib/test-case-lifecycle.mjs';
// 每例持续故障注入必须确认移除函数被调用或有效卸载清理；once 按既有契约消费。
import { i_testRuleContext } from '../lib/test-rule-context.mjs';
import { i_testProperty } from '../lib/test-quality-analysis.mjs';
export default {
  meta: { type: 'problem', docs: { description: '逐例确认持续故障注入与登记装配的有效清理' }, schema: [], messages: { caseAnalysisFailed: '无法分析当前用例的环境调用链：{{message}}',
    unregisteredInject: '未确认持续故障注入已清理：仅保存句柄无效，请调用对应移除函数或登记有效卸载',
    unregisteredAssembly: '用例「{{test}}」调用装配「{{assembly}}」后，未确认在本例或同生命周期清理钩子内调用「{{cleanup}}」——装配出的内存实现与观察记录会泄漏到后续用例',
  } },
  create(context) {
    const perCase = i_caseLifecycle(context, 'injection');
    if (perCase) return { 'Program:exit'() { perCase.i_check(); } };
    const { api, value, report } = i_testRuleContext(context);
    return { CallExpression(node) {
      api.runner(node);
      const target = node.callee.type === 'MemberExpression' ? node.callee.object : null;
      if (i_testProperty(node.callee) !== 't_inject' || !api.symbol(target)?.source.startsWith('litenvi-node/lite-') || node.parent.type !== 'ExpressionStatement') return;
      const once = node.arguments[0]?.properties?.find(property => property.key?.name === 'once');
      if (!value(once?.value).value) report(node, 'unregisteredInject');
    } };
  },
};
