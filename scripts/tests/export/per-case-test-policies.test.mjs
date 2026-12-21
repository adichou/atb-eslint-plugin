// 用例级规则回归：每例分别核验入口、装配和清理，不能以其他用例或无关 helper 作证。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'litenvi-node/lite-fs.mjs';
import { Linter } from 'eslint';
import plugin from 'atb-eslint-plugin';
import { i_createFixture } from '../lint-fixture.mjs';

const f_TEST = "import { test, describe, before, after, beforeEach, afterEach } from 'node:test';\n";
const f_FS = "import liteFs from 'litenvi-node/lite-fs.mjs';\n";
const f_MGR = "import mgr from 'litenvi-node/lite-cmd-mgr.mjs';\n";
const f_CASES = [
  { name: 'bin 每例都须执行入口', rule: 'no-undeclared-entry-in-test', code: "import cp from 'node:child_process'; test('A',function a(){cp.spawn('cli');}); test('B',function b(){});", errors: ['missingBinEntry'] },
  { name: '兄弟套件启动不提供入口', rule: 'no-undeclared-entry-in-test', code: "import cp from 'node:child_process'; describe('A',function a(){before(()=>cp.spawn('cli'));test('A',function ca(){});});describe('B',function b(){test('B',function cb(){});});", errors: ['missingBinEntry'] },
  { name: '祖先 beforeEach 入口有效', rule: 'no-undeclared-entry-in-test', code: "import cp from 'node:child_process'; beforeEach(()=>cp.spawn('cli'));test('A',function a(){});test('B',function b(){});", errors: [] },
  { name: 'export 导入但本例未使用不算入口', rule: 'no-undeclared-entry-in-test', partition: 'export', code: "import { run } from '../../../src/api.mjs';test('A',function a(){run();});test('B',function b(){});", errors: ['missingExportEntry'] },
  { name: 'config 每例自己断言真实字段', rule: 'no-undeclared-entry-in-test', partition: 'config', file: 'package.test.mjs', code: "import manifest from '../../../package.json';import assert from 'node:assert/strict';test('A',function a(){assert.ok(manifest.name);});test('B',function b(){assert.ok(1);});", errors: ['configTestNoFieldAssertion'] },
  { name: '动态导入后只比较默认导出身份无需装配', rule: 'no-unmocked-litenvi-in-test', code: f_FS+"import assert from 'node:assert/strict';test('A',async function a(){const selfRef=await import('litenvi-node/lite-fs.mjs');assert.strictEqual(selfRef.default,liteFs);});", errors: [] },
  { name: '动态导入后实际调用仍须装配', rule: 'no-unmocked-litenvi-in-test', code: "test('A',async function a(){const selfRef=await import('litenvi-node/lite-fs.mjs');const fs=selfRef.default;fs.existsSync('/a');});", errors: ['missingSwitch'] },
  { name: '动态导入后读取运行状态仍须装配', rule: 'no-unmocked-litenvi-in-test', code: "test('A',async function a(){const selfRef=await import('litenvi-node/lite-process.mjs');return selfRef.liteProcess.env;});", errors: ['missingSwitch'] },
  { name: '装配不得跨套件', rule: 'no-unmocked-litenvi-in-test', code: f_FS+"describe('A',function a(){beforeEach(()=>liteFs.t_mock());afterEach(()=>liteFs.t_unmock());test('A',function ca(){liteFs.existsSync('/a');});});describe('B',function b(){test('B',function cb(){liteFs.existsSync('/b');});});", errors: ['missingSwitch'] },
  { name: 'after 装配不算执行前装配', rule: 'no-unmocked-litenvi-in-test', code: f_FS+"after(()=>{liteFs.t_mock();liteFs.t_unmock();});test('A',function a(){liteFs.existsSync('/a');});", errors: ['missingSwitch'] },
  { name: '每例 finally 配对有效', rule: 'no-unmocked-litenvi-in-test', code: f_FS+"test('A',function a(){liteFs.t_mock();try{liteFs.existsSync('/a');}finally{liteFs.t_unmock();}});", errors: [] },
  { name: '有效祖先装配钩子', rule: 'no-unmocked-litenvi-in-test', code: f_FS+"beforeEach(()=>liteFs.t_mock());afterEach(()=>liteFs.t_unmock());test('A',function a(){liteFs.existsSync('/a');});test('B',function b(){liteFs.existsSync('/b');});", errors: [] },
  { name: 'helper 别名不能借用未调用函数', rule: 'no-unmocked-litenvi-in-test', code: f_FS+"import {i_bad as f_bad} from './helper.mjs';test('A',function a(){f_bad();liteFs.existsSync('/a');});", helper: "import liteFs from 'litenvi-node/lite-fs.mjs';export function i_good(){liteFs.t_mock();liteFs.t_unmock();}export function i_bad(){}", errors: ['missingSwitch'] },
  { name: '实际调用的别名 helper 装配有效', rule: 'no-unmocked-litenvi-in-test', code: f_FS+"import {i_setup as f_setup} from './helper.mjs';test('A',function a(t){f_setup(t);liteFs.existsSync('/a');});", helper: "import liteFs from 'litenvi-node/lite-fs.mjs';export function i_setup(t){liteFs.t_mock();t.after(()=>liteFs.t_unmock());}", errors: [] },
  { name: '只在 helper 内使用也必须装配', rule: 'no-unmocked-litenvi-in-test', code: "import {i_read} from './helper.mjs';test('A',function a(){i_read();});", helper: "import liteFs from 'litenvi-node/lite-fs.mjs';export function i_read(){return liteFs.existsSync('/a');}", errors: ['missingSwitch'] },
  { name: '只装配未清理', rule: 'no-unmocked-litenvi-in-test', code: f_FS+"test('A',function a(){liteFs.t_mock();liteFs.existsSync('/a');});", errors: ['missingUnmock'] },
  { name: '本例进程恢复不能借另一例', rule: 'no-unrestored-process-state-in-test', code: "const saved=process.env.X;test('A',function a(){process.env.X='a';});test('B',function b(){try{}finally{process.env.X=saved;}});", errors: ['globalStateLeak'] },
  { name: '进程修改经 helper 仍须清理', rule: 'no-unrestored-process-state-in-test', code: "import {i_change} from './helper.mjs';test('A',function a(){i_change();});", helper: "export function i_change(){process.env.X='x';}", errors: ['globalStateLeak'] },
  { name: '本例 finally 恢复进程状态', rule: 'no-unrestored-process-state-in-test', code: "test('A',function a(){const saved=process.env.X;try{process.env.X='a';}finally{process.env.X=saved;}});", errors: [] },
  { name: '全文件 after 不替代每例恢复', rule: 'no-unrestored-process-state-in-test', code: "const saved=process.env.X;after(()=>{process.env.X=saved;});test('A',function a(){process.env.X='a';});", errors: ['globalStateLeak'] },
  { name: 'afterEach 恢复每例修改', rule: 'no-unrestored-process-state-in-test', code: "const saved=process.env.X;afterEach(()=>{process.env.X=saved;});test('A',function a(){process.env.X='a';});", errors: [] },
  { name: '本例 onRun 不能借另一例复位', rule: 'no-unreset-onRun-hooks-in-test', code: f_MGR+"test('A',function a(){mgr.command('git').t_onRun(()=>({}));});test('B',function b(){try{}finally{mgr.command('git').t_onRun(null);}});", errors: ['missingHookReset'] },
  { name: 'onRun helper 不得隐藏未清理', rule: 'no-unreset-onRun-hooks-in-test', code: "import {i_install} from './helper.mjs';test('A',function a(){i_install();});", helper: f_MGR+"export function i_install(){mgr.command('git').t_onRun(()=>({}));}", errors: ['missingHookReset'] },
  { name: 'onRun 命令必须同一目标', rule: 'no-unreset-onRun-hooks-in-test', code: f_MGR+"test('A',function a(){try{mgr.command('git').t_onRun(()=>({}));}finally{mgr.command('node').t_onRun(null);}});", errors: ['missingHookReset'] },
  { name: 'onRun 本例 finally 复位', rule: 'no-unreset-onRun-hooks-in-test', code: f_MGR+"test('A',function a(){try{mgr.command('git').t_onRun(()=>({}));}finally{mgr.command('git').t_onRun(null);}});", errors: [] },
  { name: '只保存移除句柄不算清理', rule: 'no-uncleanup-injection-in-test', code: f_MGR+"test('A',function a(){const dispose=mgr.command('git').t_inject({exit:1});});", errors: ['unregisteredInject'] },
  { name: '正确移除句柄在 finally 调用', rule: 'no-uncleanup-injection-in-test', code: f_MGR+"test('A',function a(){const dispose=mgr.command('git').t_inject({exit:1});try{}finally{dispose();}});", errors: [] },
  { name: '不同移除句柄不能顶替', rule: 'no-uncleanup-injection-in-test', code: f_MGR+"test('A',function a(){const one=mgr.command('git').t_inject({exit:1});const two=mgr.command('node').t_inject({exit:1});try{}finally{two();}});", errors: ['unregisteredInject'] },
  { name: 'once 注入自动消费', rule: 'no-uncleanup-injection-in-test', code: f_MGR+"test('A',function a(){mgr.command('git').t_inject({exit:1,once:true});});", errors: [] },
  { name: '注入 helper 内注册清理', rule: 'no-uncleanup-injection-in-test', code: "import {i_install} from './helper.mjs';test('A',function a(t){i_install(t);});", helper: f_MGR+"export function i_install(t){const dispose=mgr.command('git').t_inject({exit:1});t.after(dispose);}", errors: [] },
  { name: 'UI 启动与导航不能分属两个用例', rule: 'no-undeclared-entry-in-test', partition: 'ui', options: {uiTest:{enabled:true,startup:'cli --serve',index:'/'}}, code: "import cp from 'node:child_process';import {chromium} from 'playwright';test('A',async function a(){cp.spawn('cli',['--serve']);});test('B',async function b(){const browser=await chromium.launch();const page=await browser.newPage();await page.goto('http://127.0.0.1:1234/');});", errors:['missingIndexNavigation','missingStartupCall'] },
  { name: 'mock 仅在兄弟用例中调用无效', rule: 'no-unmocked-litenvi-in-test', code: f_FS+"test('A',function a(){liteFs.t_mock();try{liteFs.existsSync('/a');}finally{liteFs.t_unmock();}});test('B',function b(){liteFs.existsSync('/b');});", errors:['missingSwitch'] },
  { name: 'onRun 返回清理函数由本例登记', rule:'no-unreset-onRun-hooks-in-test', code:"import {i_install} from './helper.mjs';test('A',function a(t){t.after(i_install());});", helper:f_MGR+"export function i_install(){mgr.command('git').t_onRun(()=>({}));return ()=>mgr.command('git').t_onRun(null);}", errors:[] },
  { name: 'process 返回清理函数由本例登记', rule:'no-unrestored-process-state-in-test', code:"import {i_install} from './helper.mjs';test('A',function a(t){t.after(i_install());});", helper:"export function i_install(){const saved=process.env.X;process.env.X='a';return ()=>{process.env.X=saved;};}", errors:[] },

  { name: 'HTTP 世界卸载清理持续注入', rule:'no-uncleanup-injection-in-test', code:"import http from 'litenvi-node/lite-http.mjs';test('A',function a(){http.t_mock();try{http.t_inject({path:'/a',status:500});}finally{http.t_unmock();}});", errors:[] },
  { name: '移除句柄实际调用即可确认清理', rule:'no-uncleanup-injection-in-test', code:f_MGR+"test('A',function a(){const dispose=mgr.command('git').t_inject({exit:1});dispose();});", errors:[] },
  { name: '不执行的 cleanup 不计入证据', rule:'no-uncleanup-injection-in-test', code:f_MGR+"test('A',function a(){const dispose=mgr.command('git').t_inject({exit:1});function unused(){dispose();}});", errors:['unregisteredInject'] },
  { name: '嵌套子用例独立检查入口', rule:'no-undeclared-entry-in-test', code:"import cp from 'node:child_process';test('P',async function p(t){await t.test('A',function a(){cp.spawn('cli');});await t.test('B',function b(){});});", errors:['missingBinEntry'] },

  { name: 'Playwright 生命周期也按所属套件检查', rule:'no-unmocked-litenvi-in-test', runner:"import { test } from '@playwright/test';\n", code:f_FS+"test.describe('A',function a(){test.beforeEach(()=>liteFs.t_mock());test.afterEach(()=>liteFs.t_unmock());test('A',function ca(){liteFs.existsSync('/a');});});test.describe('B',function b(){test('B',function cb(){liteFs.existsSync('/b');});});", errors:['missingSwitch'] },
  { name: '模块 before after 成对共享装配有效', rule:'no-unmocked-litenvi-in-test', code:f_FS+"before(()=>liteFs.t_mock());after(()=>liteFs.t_unmock());test('A',function a(){liteFs.existsSync('/a');});test('B',function b(){liteFs.existsSync('/b');});", errors:[] },

  { name: 'after 中调用 CLI 不能冒充本例驱动', rule:'no-undeclared-entry-in-test', code:"import cp from 'node:child_process';after(()=>cp.spawn('cli'));test('A',function a(){});", errors:['missingBinEntry'] },
  { name: '配置关键字段断言必须属于用例体', rule:'no-undeclared-entry-in-test', partition:'config', file:'package.test.mjs', code:"import manifest from '../../../package.json';import assert from 'node:assert/strict';before(()=>assert.ok(manifest.name));test('A',function a(){assert.ok(1);});", errors:['configTestNoFieldAssertion'] },

  { name: '自定义测试目录的 helper 按本例追踪', rule:'no-unmocked-litenvi-in-test', testDir:'spec', code:f_FS+"import {i_setup} from './helper.mjs';test('A',function a(t){i_setup(t);liteFs.existsSync('/a');});", helper:f_FS+"export function i_setup(t){liteFs.t_mock();t.after(()=>liteFs.t_unmock());}", errors:[] },

  { name: '预期注入参数校验失败不产生移除责任', rule:'no-uncleanup-injection-in-test', code:f_MGR+"import assert from 'node:assert/strict';test('A',function a(){assert.throws(()=>mgr.command('git').t_inject({exit:0}),/exit/,'非法参数必须拒绝');});", errors:[] },
  { name: '预期异常不能掩盖此前成功注入', rule:'no-uncleanup-injection-in-test', code:f_MGR+"import assert from 'node:assert/strict';test('A',function a(){assert.throws(()=>{mgr.command('git').t_inject({exit:1});throw new Error('later');},/later/,'后续异常');});", errors:['unregisteredInject'] },
  { name: '移除句柄先后复用仍分别核对', rule:'no-uncleanup-injection-in-test', code:f_MGR+"test('A',function a(){let remove;try{remove=mgr.command('git').t_inject({exit:1});remove();remove=mgr.command('node').t_inject({exit:1});}finally{remove?.();}});", errors:[] },
  { name: '数组保存的移除句柄实际逐个清理', rule:'no-uncleanup-injection-in-test', code:f_MGR+"test('A',function a(){const removers=[];try{removers.push(mgr.command('git').t_inject({exit:1}));removers.push(mgr.command('node').t_inject({exit:1}));}finally{for(const remove of removers)remove();}});", errors:[] },
  { name: '数组保存但不执行仍须报错', rule:'no-uncleanup-injection-in-test', code:f_MGR+"test('A',function a(){const removers=[];removers.push(mgr.command('git').t_inject({exit:1}));});", errors:['unregisteredInject'] },

  { name: '共享 fixture 懒初始化由模块 after 收尾', rule:'no-unmocked-litenvi-in-test', code:f_FS+"import {i_open as f_open} from './helper.mjs';test('A',function a(){f_open();liteFs.existsSync('/a');});test('B',function b(){f_open();liteFs.existsSync('/b');});", helper:f_FS+"import {after} from 'node:test';let booted=false;after(()=>liteFs.t_unmock());export function i_open(){if(booted)return;liteFs.t_mock();booted=true;}", errors:[] },
  { name: '共享收尾缺少对应门面仍逐例报错', rule:'no-unmocked-litenvi-in-test', code:f_FS+"import {i_open} from './helper.mjs';test('A',function a(){i_open();liteFs.existsSync('/a');});test('B',function b(){i_open();liteFs.existsSync('/b');});", helper:f_FS+"import {after} from 'node:test';import server from 'litenvi-node/lite-server.mjs';after(()=>server.t_unmock());export function i_open(){liteFs.t_mock();}", errors:['missingUnmock','missingUnmock'] },
  { name: '无关 helper 的模块 after 不能顶替 fixture 收尾', rule:'no-unmocked-litenvi-in-test', code:f_FS+"import {i_open} from './helper.mjs';import {i_other} from './other.mjs';test('A',function a(){i_open();i_other();liteFs.existsSync('/a');});", helper:f_FS+"export function i_open(){liteFs.t_mock();}", files:{'scripts/tests/bin/other.mjs':f_FS+"import {after} from 'node:test';after(()=>liteFs.t_unmock());export function i_other(){return 1;}"}, errors:['missingUnmock'] },
  { name: '文件 after 可收尾本文件显式装配的门面', rule:'no-unmocked-litenvi-in-test', code:f_FS+"after(()=>liteFs.t_unmock());test('A',function a(){liteFs.t_mock();liteFs.existsSync('/a');});", errors:[] },
  { name: '兄弟套件 after 不能收尾当前用例', rule:'no-unmocked-litenvi-in-test', code:f_FS+"describe('A',function a(){after(()=>liteFs.t_unmock());test('A',function ca(){liteFs.t_mock();liteFs.existsSync('/a');});});describe('B',function b(){test('B',function cb(){liteFs.t_mock();liteFs.existsSync('/b');});});", errors:['missingUnmock'] },

  { name: '模块顶层装配也不能借无关模块收尾', rule:'no-unmocked-litenvi-in-test', code:f_FS+"import {i_open} from './helper.mjs';import {i_other} from './other.mjs';test('A',function a(){i_open();i_other();liteFs.existsSync('/a');});", helper:f_FS+"liteFs.t_mock();export function i_open(){}", files:{'scripts/tests/bin/other.mjs':f_FS+"import {after} from 'node:test';after(()=>liteFs.t_unmock());export function i_other(){}"}, errors:['missingUnmock'] },
  { name: 'fixture 共享收尾可以委托另一 helper 执行', rule:'no-unmocked-litenvi-in-test', code:f_FS+"import {i_open} from './helper.mjs';test('A',function a(){i_open();liteFs.existsSync('/a');});", helper:f_FS+"import {after} from 'node:test';import {i_close} from './other.mjs';after(i_close);export function i_open(){liteFs.t_mock();}", files:{'scripts/tests/bin/other.mjs':f_FS+"export function i_close(){liteFs.t_unmock();}"}, errors:[] },

  { name:'模块重复 mock 由本例统一卸载', rule:'no-unmocked-litenvi-in-test', code:f_FS+"import {i_open} from './helper.mjs';test('A',function a(t){i_open();t.after(()=>liteFs.t_unmock());liteFs.existsSync('/a');});", helper:f_FS+"liteFs.t_mock();export function i_open(){liteFs.t_mock();}", errors:[] },
  { name:'已知条件不创建故障注入', rule:'no-uncleanup-injection-in-test', code:f_MGR+"test('A',function a(){const enabled=false;const remove=enabled?mgr.command('git').t_inject({exit:1}):null;try{}finally{if(remove)remove();}});", errors:[] },
  { name:'提前 return 后的注入不可达', rule:'no-uncleanup-injection-in-test', code:f_MGR+"test('A',function a(){const stop=true;if(stop)return;mgr.command('git').t_inject({exit:1});});", errors:[] },
  { name:'提前抛错后的门面调用不可达', rule:'no-unmocked-litenvi-in-test', code:f_FS+"import assert from 'node:assert/strict';test('A',function a(){assert.throws(()=>{throw new Error('invalid');liteFs.existsSync('/a');});});", errors:[] },
  { name:'返回对象保留初始化局部状态和闭包', rule:'no-undeclared-entry-in-test', code:"import {i_create} from './helper.mjs';test('A',function a(){const {run}=i_create();run();});", helper:"import cp from 'node:child_process';export function i_create(){if(process.env.INVALID)throw new Error('invalid');let adapter;const command='cli';function get(){adapter ??= {exec(){cp.spawn(command);}};return adapter;}return Object.freeze({run(){return get().exec();}});}", errors:[] },

  { name:'不可达入口不能满足用例', rule:'no-undeclared-entry-in-test', code:"import cp from 'node:child_process';test('A',function a(){const stop=true;if(stop)return;cp.spawn('cli');});", errors:['missingBinEntry'] },
  { name:'动态端口初始化占位不代替启动后的值', rule:'no-undeclared-entry-in-test', partition:'ui', options:{uiTest:{enabled:true,startup:'cli --serve',index:'/'}}, code:"import cp from 'node:child_process';import {chromium} from 'playwright';import server from 'litenvi-node/lite-server.mjs';let port=0;function start(){cp.spawn('cli',['--serve']);port=server.t_port();}test('A',async function a(){start();const browser=await chromium.launch();const page=await browser.newPage();await page.goto(`http://127.0.0.1:${port}/`);});", errors:[] },

];
for (const entry of f_CASES) {
  /** 场景：以单个用例及其有效生命周期检查入口和环境责任，其他用例不能补证。 输入：用例内登记的夹具与给定输入。预期：按用例内断言成立。*/
  test(entry.name, function test_用例级规则() {
    const partition=entry.partition ?? 'bin';
    const testDir=entry.testDir ?? 'scripts/tests';
    const file=`${testDir}/${partition}/${entry.file ?? 'sample.test.mjs'}`;
    const code=(entry.runner ?? f_TEST)+entry.code;
    const root=i_createFixture({ 'package.json': JSON.stringify({name:'fixture',type:'module',bin:{cli:'src/cli.mjs'},exports:'./src/api.mjs'}), 'src/cli.mjs':'', 'src/api.mjs':'export function run(){}', [file]:code,
      [`${testDir}/${partition}/helper.mjs`]:entry.helper ?? '', ...entry.files, });
    try {
      const actual=new Linter({cwd:root}).verify(code,[{plugins:{atb:plugin},rules:{[`atb/${entry.rule}`]:entry.options ? ['error',entry.options] : 'error'}}],{filename:path.join(root,file)});
      assert.deepEqual(actual.map(message=>message.messageId),entry.errors,`本例必须独立满足规则：${JSON.stringify(actual)}`);
    } finally { fs.t_unmock(); }
  });
}
