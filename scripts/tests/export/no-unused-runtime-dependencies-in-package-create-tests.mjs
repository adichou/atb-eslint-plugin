// REQ-20261216-001 no-unused-runtime-dependencies-in-package 出口覆盖：出口分区约定命名文件内实际调用规则装配方法
// create（atb/no-missing-exports-tests 的证据口径），并核对装配返回的访客形态。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import rule from 'atb-eslint-plugin/rules/no-unused-runtime-dependencies-in-package.mjs';

/** 场景：no-unused-runtime-dependencies-in-package 的 create 装配在最小规则上下文上返回访客对象，键值全为处理函数。
 * 输入：最小规则上下文桩（filename 指向根配置、无规则选项，桩只满足各规则 create 装配期读取面），实际调用该规则默认导出对象的 create。
 * 预期：create 返回访客对象，且访客键值全为处理函数。
 * 单号：REQ-20261216-001
 */
test('no-unused-runtime-dependencies-in-package 的 create 装配返回访客对象', function testNoUnusedRuntimeDependenciesInPackageCreateReturnsVisitor() {
  // 最小规则上下文桩：只满足各规则 create 装配期的读取面，访客处理函数不执行。
  const context = {
    id: 'atb/no-unused-runtime-dependencies-in-package',
    options: [],
    report() {},
    filename: 'eslint.config.mjs',
    getFilename: () => 'eslint.config.mjs',
    cwd: '.',
    getCwd: () => '.',
    languageOptions: { parser: {} },
    sourceCode: {
      text: '',
      ast: { body: [] },
      getScope: () => ({ type: 'global', childScopes: [], set: new Map(), variables: [], through: [] }),
    },
    getSourceCode() { return this.sourceCode; },
    parserServices: {},
  };
  // 调用证据：公开方法 create 的实际调用。
  const visitor = rule.create(context);
  assert.ok(visitor !== null && typeof visitor === 'object', 'create 应返回访客对象');
  assert.ok(Object.values(visitor).every(handler => typeof handler === 'function'), '访客键值应全为处理函数');
});
