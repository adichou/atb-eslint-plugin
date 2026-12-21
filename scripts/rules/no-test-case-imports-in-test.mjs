// 测试可以复用普通 helper，不能加载另一个可执行测试用例文件。
import path from 'node:path';
import { i_testBoundaryContext, i_testPathInside } from '../lib/test-rule-context.mjs';
import { i_testSourceTarget } from '../lib/test-quality-analysis.mjs';
import { i_isDotTestName, i_isSuffixTestsName } from '../lib/naming-conventions.mjs';
export default {
  meta: { type: 'problem', docs: { description: '禁止测试导入或再导出其他可执行测试用例文件' }, schema: [{ type: 'object', properties: { testDir: { type: 'string' } }, additionalProperties: false }], messages: {
    testFileDependency: '不能导入另一个测试文件；共享准备、操作和观察放在普通 helper',
  } },
  create(context) {
    const state = i_testBoundaryContext(context);
    if (!state) return {};
    const { filename, global, report, testDir } = state;
    const dependency = (node, specifier) => {
      if (typeof specifier !== 'string') return;
      const target = i_testSourceTarget(filename, specifier);
      // 测试文件识别与入口规则同口径（单一来源见 naming-conventions）：.test.[cm]?js 与
      // .test.(ts|mts|cts) 全局禁导（TS 测试文件同口径，REQ-20261215-003）；连字符复数
      // -tests.(mjs|ts|mts|cts) 是 testDir 内的测试文件名，只对 testDir 内的目标禁导——
      // 生产侧同名后缀文件（如本仓规则模块 no-missing-config-tests.mjs）不在禁令之列。
      // REQ-20261214-003 起覆盖测试统一命名收敛为 -test. 单数形态，但本规则的测试文件
      // 身份口径维持 .test. 与 -tests. 两类不变（不因改名外溢检查面）。
      if (target && (i_isDotTestName(path.basename(target)) || i_testPathInside(testDir, target) && i_isSuffixTestsName(path.basename(target)))) report(node, 'testFileDependency');
    };
    return {
      ImportDeclaration(node) { dependency(node, node.source.value); },
      ExportNamedDeclaration(node) { if (node.source) dependency(node, node.source.value); },
      ExportAllDeclaration(node) { dependency(node, node.source.value); },
      ImportExpression(node) { if (node.source.type === 'Literal') dependency(node, node.source.value); },
      CallExpression(node) { if (global(node.callee, 'require') && node.arguments[0]?.type === 'Literal') dependency(node, node.arguments[0].value); },
    };
  },
};
