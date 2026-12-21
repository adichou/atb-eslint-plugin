// 参考文档出处段（REQ-20261215-005 SPEC-03/04）：默认目录与出处拼装的单一来源。
// 由 agent-team-board 参考文档衍生的七条规则（no-missing-test-comment、no-fixed-sleep-in-test、
// no-invalid-test-assertions、no-wrong-access-level、no-out-of-level-access、no-undeclared-entry-in-test、
// no-missing-bin-tests）共用本模块，避免默认目录与出处格式在各规则里漂移：规则文案末尾写
// {{citation}} 占位符，create 经 i_citedContext 按规则选项（referencesDir）算好出处并统一注入——
// 规则内所有报告点不必逐处传参。规则脱离工厂独立注册、未传 referencesDir 时按同一默认值拼装
//（规则不做文件存在性检查，只按配置拼路径写进文案）。
export const i_DEFAULT_REFERENCES_DIR = 'agent-team-board/runtime/skills/references';

// 私有：取规则选项里的参考文档目录；非字符串或空字符串按未传处理，回落默认值（工厂另有 fail-loud 校验）。
const f_referencesDirOf = options => {
  const dir = options?.referencesDir;
  return typeof dir === 'string' && dir ? dir : i_DEFAULT_REFERENCES_DIR;
};

// 私有：出处段「见 <referencesDir>/<文档名>.md › <章节名>」，追加在规则报错文案末尾。
const f_referenceCitation = (doc, section, options) => `见 ${f_referencesDirOf(options)}/${doc} › ${section}`;

// 内部：派生带出处注入的规则上下文：report 统一补 citation 数据（占位符 {{citation}} 随文案渲染）。
// 派生沿 ESLint 自身的 FileContext.extend 惯例（Object.create + Object.assign，引用层 report 为
// 冻结只读属性，不能就地改写），复制既有 own 属性后以同款 report 覆盖。
export function i_citedContext(context, doc, section) {
  const citation = f_referenceCitation(doc, section, context.options[0]);
  return Object.assign(Object.create(Object.getPrototypeOf(context)), context, {
    report(descriptor) {
      context.report({ ...descriptor, data: { ...descriptor.data, citation } });
    },
  });
}
