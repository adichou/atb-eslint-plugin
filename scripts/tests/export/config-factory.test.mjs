// REQ-20261212-001 config.mjs 公开入口覆盖：按 <入口文件名去扩展名>-<后缀>-tests.mjs 约定
// 命名的工厂用例（atb/no-missing-exports-tests 的命名与分区口径）——用例实际调用公开方法
// createConfig，验证缺省产出的 flat config 形态；公开面 default 导出与具名导出同一实现。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createConfig } from 'atb-eslint-plugin/config.mjs';

/** 场景：createConfig 缺省调用返回非空 flat config 数组，含 atb 插件注册块与规则块。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
test('createConfig 缺省调用返回含插件注册的配置数组', function testCreateConfigDefaultReturnsArray() {
  const config = createConfig();
  assert.ok(Array.isArray(config), '工厂应返回数组');
  assert.ok(config.length > 0, '配置数组非空');
  assert.ok(config.some((block) => block.plugins?.atb), '应含 atb 插件注册块');
  assert.ok(config.some((block) => block.rules && Object.keys(block.rules).length > 0), '应含规则块');
});
