// 原生模块身份与内置 litenvi 底层边界，模块规则和测试入口检查共用。生产文件按精确路径登记；
// litenvi 测试文件按「文件角色 + 命名约定」识别（REQ-20261222-001），不再写死测试文件名——
// 下游改名或换后缀不再使豁免失效。litenvi-node 包身份校验（i_isLitenviNodeManifest）与
// native-reference 守护名识别（i_isNativeReferenceGuardName）是单一来源：no-missing-exports-tests
// 的命名校验豁免共用同一谓词，保持「角色授权 = 命名豁免」口径一致（REQ-20261222-002 SPEC-03）。
import path from 'node:path';
import { builtinModules } from 'node:module';
import fs from 'litenvi-node/lite-fs.mjs';
import { i_projectRootOf, i_repoRelative } from './attributions.mjs';
import { i_isCoverTestName } from './naming-conventions.mjs';

const f_BUILTINS = new Set(builtinModules);
// 仅内置 litenvi-node 真实门面实现（生产文件，精确路径），不向消费项目开放配置入口。
const f_LITENVI = new Map([
  ['scripts/lite-fs.mjs', ['node:fs']],
  ['scripts/lite-browser.mjs', ['playwright']],
  ['scripts/lite-http.mjs', ['node:http', 'node:https']],
  ['scripts/lite-server.mjs', ['node:http']],
  ['scripts/lite-os.mjs', ['node:os']],
  ['scripts/lite-process.mjs', ['node:os']],
  ['scripts/lite-child_process.mjs', ['node:child_process', 'node:timers', 'node:os']],
  ['scripts/lite-cmd-node.mjs', ['node:worker_threads', 'node:timers', 'node:child_process', 'node:http', 'node:https', 'node:net', 'node:tls']],
]);
// litenvi 测试文件角色表：export 分区内识别出的角色文件授予对应模块集合（REQ-20261222-001）。
const f_LITENVI_TEST_ROLES = new Map([
  ['lite-os', ['node:os']],
  ['native-reference', ['node:child_process', 'node:fs', 'node:http', 'node:net', 'node:os']],
]);
// 角色识别的分区锚：包内缺省 testDir 的 export 分区（家族缺省，不开放配置）。
const f_EXPORT_PARTITION = 'scripts/tests/export/';
// 原生对照旧守护名的点分形态：与 no-undeclared-entry-in-test 现有测试文件身份（.test. 形态，
// REQ-20261214-003 口径 -test. 新形态暂不纳入逐例检查）同源。统一命名翻转（BUG-20261224-002）
// 后该点分形态与新形态 `native-reference[-<后缀>].test.<ext>` 同族（由 i_isCoverTestName 认定），
// 保留正则仅为过渡期语义清晰；lite-os 无此旧形态保留（规格明确只认统一命名，旧点分形态判错名
// 不豁免）。
const f_LEGACY_NATIVE_REFERENCE = /^native-reference\.test\.(?:mjs|ts|mts|cts)$/;
// 原生对照旧统一命名的连字符形态（REQ-20261214-003 旧约定 `native-reference-<后缀>-test.<ext>`）：
// BUG-20261224-002 翻转后不再是统一命名，litenvi-node 侧完成改名前（其 BUG-20261224-001 跟进）
// 过渡期继续放行，保证原生对照的模块豁免与命名豁免不中断；过渡结束后的收敛另行登记。
const f_LEGACY_NATIVE_REFERENCE_UNIFIED = /^native-reference-.+-test\.(?:mjs|ts|mts|cts)$/;

// 内部：裸内置名与 node 前缀采用同一身份，保留包名与模块子路径。
export function i_normalizeTestModule(specifier) {
  if (specifier.startsWith('node:')) return specifier;
  const head = specifier.split('/')[0];
  return !specifier.startsWith('@') && f_BUILTINS.has(head) ? `node:${specifier}` : specifier;
}

// 内部：litenvi-node 包身份（清单 name/type/exports 形状同一套校验）：模块豁免与 export 分区
// native-reference 守护名命名豁免共用（REQ-20261222-002 SPEC-03），防止两处口径漂移。
export function i_isLitenviNodeManifest(manifest) {
  return manifest?.name === 'litenvi-node' && manifest.type === 'module'
    && manifest.exports?.['./lite-*.mjs'] === './scripts/lite-*.mjs';
}

// 内部：native-reference 守护名识别（新形态统一命名与两种过渡期旧形态并行，REQ-20261222-002
// SPEC-03、BUG-20261224-002）：角色授权与命名校验豁免共用同一谓词，保证「模块豁免侧识别 =
// 命名校验豁免」口径一致。
export function i_isNativeReferenceGuardName(name) {
  return i_isCoverTestName(name, 'native-reference')
    || f_LEGACY_NATIVE_REFERENCE.test(name)
    || f_LEGACY_NATIVE_REFERENCE_UNIFIED.test(name);
}

// 私有：export 分区内测试文件的角色匹配——lite-os 覆盖测试按统一命名（前缀 lite-os + 可省
// 后缀段，命名判定与覆盖测试约定单一来源同源，BUG-20261224-002）识别；原生对照经
// i_isNativeReferenceGuardName 识别（新形态与过渡期旧形态，与命名校验豁免同一谓词）。
// 分区外与未命中角色返回 null。
function f_roleAllows(relative) {
  if (!relative.startsWith(f_EXPORT_PARTITION)) return null;
  const name = relative.slice(f_EXPORT_PARTITION.length);
  if (i_isCoverTestName(name, 'lite-os')) return f_LITENVI_TEST_ROLES.get('lite-os');
  if (i_isNativeReferenceGuardName(name)) return f_LITENVI_TEST_ROLES.get('native-reference');
  return null;
}

// 内部：按真实文件所属包校验身份，同名文件、嵌套普通包和越界软链接不能借用权限；测试文件的
// 角色条目与生产文件一样须通过包身份校验。
export function i_builtinModuleAllows(filename, specifier) {
  const root = i_projectRootOf(filename);
  if (!root) return false;
  const relative = i_repoRelative(filename, root);
  if (!relative) return false;
  const allowed = f_LITENVI.get(relative) ?? f_roleAllows(relative);
  if (!allowed) return false;
  let manifest;
  try { manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')); }
  catch { return false; }
  if (!i_isLitenviNodeManifest(manifest)) return false;
  const target = i_normalizeTestModule(specifier);
  return allowed.some(module => target === module || target.startsWith(`${module}/`));
}
