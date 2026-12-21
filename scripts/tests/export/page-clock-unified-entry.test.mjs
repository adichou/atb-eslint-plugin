// 页面时钟统一入口用例：用例文件里直接 install / pauseAt（含与安装同刻的 new Date() 竞态写法）
// 报 error；fastForward / runFor 推进与 resume 恢复放行；pauseAt 须在同一用例或适用收尾钩子配
// resume；helper 文件（无用例注册）与经统一入口的调用不在此列。REQ-20261208-006。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Linter } from 'eslint';
import plugin from 'atb-eslint-plugin';

const f_PREFIX = "import { test, beforeEach, afterEach } from 'node:test';\n";

// 私有：对虚拟用例文件跑真实引擎，返回排序后的 messageId（只启用本规则，不串扰其他规则）。
function f_messages(code) {
  return new Linter().verify(f_PREFIX + code, [{ plugins: { atb: plugin }, rules: { 'atb/no-direct-page-clock-in-test': 'error' } }])
    .map(item => item.messageId).sort();
}

const f_CASES = [
  { name: '直接 install 报错', code: "test('A', async function a() { await page.clock.install({ time: new Date('2026-10-08T04:00:00Z') }); await page.clock.resume(); });", errors: ['directInstall'] },
  { name: '直接 pauseAt 报错且 t.after 恢复不补报', code: "test('A', async function a(t) { await fixture.page.clock.pauseAt(new Date()); t.after(() => fixture.page.clock.resume()); });", errors: ['directPauseAt'] },
  { name: '同刻 new Date 暂停同样报错', code: "test('A', async function a() { await page.clock.install(); await page.clock.pauseAt(new Date()); await page.clock.resume(); });", errors: ['directInstall', 'directPauseAt'] },
  { name: '暂停漏配恢复加报 missingResume', code: "test('A', async function a() { await page.clock.pauseAt(new Date()); });", errors: ['directPauseAt', 'missingResume'] },
  { name: '推进与恢复不报', code: "test('A', async function a() { await page.clock.runFor(2000); await page.clock.fastForward(300); await page.clock.resume(); });", errors: [] },
  { name: '统一入口调用与导入的 helper 不报', code: "import { i_pausePageClock } from './helper.mjs'; test('A', async function a(t) { const f = await i_open(t); await i_pausePageClock(t, f); });", errors: [] },
  { name: 'hook 内直接暂停同样报错且 afterEach 恢复可配对', code: "beforeEach(async function prepare() { await page.clock.pauseAt(new Date()); }); afterEach(async function reset() { await page.clock.resume(); }); test('A', async function a() {});", errors: ['directPauseAt'] },
  { name: '非时钟成员调用不误报', code: "test('A', async function a() { await clockwork.install({}); await timer.pauseAt(1); });", errors: [] },
];

for (const entry of f_CASES) {
  /** 场景：页面时钟只经统一入口安装与暂停，直接调用按调用形状报错，推进与恢复放行。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
  test(entry.name, function test_page_clock_unified_entry_name() {
    assert.deepEqual(f_messages(entry.code), entry.errors,
      `${entry.name}：诊断应符合统一入口口径：${JSON.stringify(f_messages(entry.code))}`);
  });
}

/** 场景：helper 文件没有用例注册，内部实现（lite-board pageClock 选项、i_pausePageClock）不在检查面。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
test('无用例注册的 helper 文件不检查', function test_page_clock_helper_file_exempt() {
  const code = "export async function i_pausePageClock(t, fixture) {\n  await fixture.page.clock.install({ time: new Date() });\n  await fixture.page.clock.pauseAt(new Date(Date.now() + 3600000));\n  t.after(() => fixture.page.clock.resume());\n}\n";
  assert.deepEqual(f_messages(code), [], `helper 文件不应被检查：${JSON.stringify(f_messages(code))}`);
});
