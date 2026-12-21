// 测试用例紧邻注释按四要素逐项检查（REQ-20261215-005 SPEC-01/02）：对「场景：」「输入：」「预期：」
// 三个内容要素标记逐项核对（注释文本包含标记即视为具备，块注释按去掉 * 后的文本判定），缺任一项报
// missingElements 并点名缺失项；完全没有紧邻注释视同三项全缺。「单号」沿用 requireItemNumberInTest
// 选项报 missingItemNumber，同一用例先报 missingElements 再报 missingItemNumber。文案自带四要素写法
// 并在末尾经 {{citation}} 引用参考文档出处（lib/references.mjs 接线，目录可由 referencesDir 配置）。
import { i_testRuleContext, i_testComment } from '../lib/test-rule-context.mjs';
import { i_citedContext } from '../lib/references.mjs';

// 私有：四要素中的三个内容要素标记；「单号」由 requireItemNumberInTest 选项单独核对。
const f_ELEMENT_MARKS = ['场景：', '输入：', '预期：'];

// 私有：紧邻注释缺失的内容要素标记（无注释视同三项全缺）。
const f_missingElementsOf = comment => {
  if (!comment) return [...f_ELEMENT_MARKS];
  const text = comment.value.replace(/\*/g, '');
  return f_ELEMENT_MARKS.filter(mark => !text.includes(mark));
};

export default {
  meta: { type: 'problem', docs: { description: '测试用例的紧邻注释须逐项标注场景、输入、预期，可选要求 REQ-/BUG- 单号' }, schema: [{ type: 'object', properties: { requireItemNumber: { type: 'boolean' }, referencesDir: { type: 'string', minLength: 1 } }, additionalProperties: false }], messages: {
    missingElements: '测试用例的紧邻注释缺少：{{items}}。请在用例上方紧邻的多行注释里依次标注四项——场景：验证什么、从哪个真实入口触发；输入：喂给系统的数据或操作；预期：应观察到的结果；单号：归属的 REQ-/BUG- 编号，无归属条目可省 {{citation}}',
    missingItemNumber: '测试注释缺少所要求的 REQ-/BUG- 单号（格式 REQ-YYYYMMDD-NNN / BUG-YYYYMMDD-NNN）：请在用例上方紧邻的多行注释里依次标注四项——场景：验证什么、从哪个真实入口触发；输入：喂给系统的数据或操作；预期：应观察到的结果；单号：归属的 REQ-/BUG- 编号，无归属条目可省 {{citation}}',
  } },
  create(rawContext) {
    const context = i_citedContext(rawContext, 'test-comments.md', '写在哪、写什么');
    const { source, api, report } = i_testRuleContext(context), cases = [];
    return {
      CallExpression(node) { const registration = api.runner(node); if (registration?.kind === 'test' && registration.callback) cases.push(node); },
      'Program:exit'() {
        for (const node of cases) {
          const comment = i_testComment(source, node);
          const missing = f_missingElementsOf(comment);
          if (missing.length) report(node, 'missingElements', { items: missing.map(mark => `「${mark}」`).join('、') });
          if (context.options[0]?.requireItemNumber && comment && !/\b(?:REQ|BUG)-\d{8}-\d{3}\b/.test(comment.value)) report(node, 'missingItemNumber');
        }
      },
    };
  },
};
