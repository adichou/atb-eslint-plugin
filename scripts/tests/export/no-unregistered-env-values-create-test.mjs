// REQ-20261217-002 no-unregistered-env-values 出口覆盖：出口分区约定命名文件内实际调用规则装配
// 方法 create（atb/no-missing-exports-tests 的证据口径），并核对装配返回的访客形态。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import rule from 'atb-eslint-plugin/rules/no-unregistered-env-values.mjs';

/** 场景：no-unregistered-env-values 的 create 装配在最小规则上下文上返回访客对象，键值全为处理函数。
 * 输入：最小规则上下文桩（filename 指向普通受管源码而非根配置——本规则对根配置文件提前返回空访客，
 * 用非根配置文件名才走到真实装配路径；无规则选项，桩只满足 create 装配期读取面），实际调用该规则
 * 默认导出对象的 create。
 * 预期：create 返回访客对象，访客键恰为 ['MemberExpression']（process.env 读取的唯一挂载点），键值全为处理函数。
 * 单号：REQ-20261217-002
 */
test('no-unregistered-env-values 的 create 装配返回访客对象', function testNoUnregisteredEnvValuesCreateReturnsVisitor() {
  // 最小规则上下文桩：只满足 create 装配期的读取面（options、filename、sourceCode），访客处理函数不执行。
  const context = {
    id: 'atb/no-unregistered-env-values',
    options: [],
    report() {},
    filename: 'src/app.mjs',
    getFilename: () => 'src/app.mjs',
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
  assert.deepEqual(Object.keys(visitor), ['MemberExpression'], '访客应只在 MemberExpression 上挂载 process.env 读取核对');
  assert.ok(Object.values(visitor).every(handler => typeof handler === 'function'), '访客键值应全为处理函数');
});
