// 仓库根 package.json 守护测试：真实加载清单并断言关键字段（name / exports）——配置是行为面，
// 改动须经测试覆盖。读取经 lite-fs 门面并完成 mock 装配（排除仓库根透传真实清单，内存卷不
// 遮蔽）；new URL(import.meta.url) 是 no-missing-config-tests 的真实读取证据形态（lite-fs
// mock 分派对 file: URL 归一为真实路径）；import 插件入口自引用满足 config 分区入口要求，
// 顺带守护规则注册面。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import fs from 'litenvi-node/lite-fs.mjs';
import plugin from 'atb-eslint-plugin/plugin.mjs';

const REAL_ROOT = fileURLToPath(new URL('../../../', import.meta.url));

/** 场景：清单关键字段在位——包名是生态引用锚点，规则通配导出面是单规则导入通道。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：清单关键字段在位', function test_valid_清单关键字段在位() {
  fs.t_mock({ exclude: [REAL_ROOT] });
  try {
    const manifest = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));
    assert.equal(manifest.name, 'atb-eslint-plugin', '包名即生态引用锚点');
    assert.ok(Object.hasOwn(manifest.exports, './rules/*.mjs'), '规则通配导出面在位');
    assert.ok(Object.hasOwn(manifest.exports, './config.mjs'), '工厂导出面在位');
  } finally { fs.t_unmock(); }
});

/** 场景：exports 面真实可加载——自引用导入插件入口，守护规则注册面完整。 输入：用例内登记的夹具与给定输入。预期：夹具按用例名所述放行，零相关诊断。*/
test('valid：exports 面加载与规则注册', function test_valid_exports_面加载与规则注册() {
  fs.t_mock({ exclude: [REAL_ROOT] });
  try {
    const manifest = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));
    assert.equal(manifest.exports['./plugin.mjs'], './scripts/plugin.mjs', '当前验证的插件入口须由真实清单导出');
    assert.ok(plugin.rules['no-blacklist-module-imports'] !== undefined, '环境模块黑名单规则在注册面');
    assert.ok(plugin.rules['no-missing-config-tests'] !== undefined, '本守护规则自身在注册面');
  } finally { fs.t_unmock(); }
});

/** 场景：TypeScript 支持的两个包以运行时依赖声明——工厂运行时解析 typescript-eslint，
 * 测试期可用（devDependencies）不能代替运行时声明。
 * 输入：仓库根真实清单的 dependencies 字段。
 * 预期：typescript-eslint 与 typescript 均在 dependencies（REQ-20261215-003 SPEC-05）。 */
test('valid：TS 支持依赖以运行时依赖声明', function test_valid_TS_支持依赖以运行时依赖声明() {
  fs.t_mock({ exclude: [REAL_ROOT] });
  try {
    const manifest = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));
    assert.ok(manifest.dependencies['typescript-eslint'], 'typescript-eslint 应在 dependencies（运行时依赖）');
    assert.ok(manifest.dependencies['typescript'], 'typescript 应在 dependencies（运行时依赖）');
  } finally { fs.t_unmock(); }
});

/**
 * 场景：核对本次发布工作区的 npm 发行版本。
 * 输入：实际的 package.json、package-lock.json 和通过包清单加载的插件入口。
 * 预期：包清单、锁文件顶层及锁文件根项目版本均为 1.4.0。
 * 单号：REQ-20261226-001 SPEC-01（沿 REQ-20261218-002 SPEC-01 的发行版本守护；发布检查随目标
 * 版本更新断言，1.4.0 起按本版口径核对）。
 */
test('发行版本在包清单和锁文件中统一为 1.4.0', function test_release_version_for_1_4_0() {
  // 输入：从条目工作区加载真实发行配置。
  fs.t_mock({ exclude: [REAL_ROOT] });
  try {
    const manifest = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));
    const lock = JSON.parse(fs.readFileSync(new URL('../../../package-lock.json', import.meta.url), 'utf8'));

    // 预期 1：包清单仍能加载公共插件入口。
    assert.equal(manifest.name, 'atb-eslint-plugin', '应读取实际插件的包清单');
    assert.ok(plugin.rules['no-missing-config-tests'], '包清单应仍能解析公共插件入口');

    // 预期 2：所有根项目发行版本必须与本次发布目标一致。
    assert.deepEqual(
      [manifest.version, lock.version, lock.packages?.['']?.version],
      ['1.4.0', '1.4.0', '1.4.0'],
      'package.json、锁文件顶层、锁文件根项目的版本均应为 1.4.0',
    );
  } finally {
    fs.t_unmock();
  }
});

const RELEASE_ITEMS = [
  'REQ-20261214-003',
  'REQ-20261215-001',
  'REQ-20261215-002',
  'REQ-20261215-005',
  'REQ-20261216-001',
  'REQ-20261216-002',
  'REQ-20261217-002',
  'REQ-20261217-003',
  'REQ-20261218-001',
  'REQ-20261221-002',
  'REQ-20261222-001',
  'REQ-20261222-002',
  'BUG-20261220-001',
  'BUG-20261221-001',
  'BUG-20261222-001',
  'BUG-20261224-001',
  'BUG-20261224-002',
];
const RELEASE_DIR = '../../../agent-team-board/data/requirements/REQ-20261226-001/';

/**
 * 场景：核对中英文发布日志。
 * 输入：两份实际 CHANGELOG 的 1.4.0 段。
 * 预期：各段都记录本轮 17 个有使用方可见变化的条目。
 * 单号：REQ-20261226-001 SPEC-03（沿 REQ-20261218-002 SPEC-02 的日志守护；发布检查随目标版本
 * 与本轮条目清单更新断言）。
 */
test('中英文 1.4.0 日志覆盖本轮条目', function test_release_changelog_1_4_0() {
  fs.t_mock({ exclude: [REAL_ROOT] });
  try {
    // 输入：读取发布日志并提取本版本。
    const manifest = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));
    for (const file of ['CHANGELOG.md', 'CHANGELOG_en.md']) {
      const text = fs.readFileSync(new URL(`../../../${file}`, import.meta.url), 'utf8');
      const section = text.split(/^## /m).find(block => block.split('\n', 1)[0].trim() === manifest.version);
      // 预期 1：有独立版本段，且条目编号位于该版本段。
      assert.equal(manifest.version, section?.split('\n', 1)[0].trim(), `${file} 的版本标题应与包清单一致`);
      for (const item of RELEASE_ITEMS) {
        assert.ok(section.includes(item), `${file} 的 ${manifest.version} 版本段应包含 ${item}`);
      }
    }
  } finally {
    fs.t_unmock();
  }
});

/**
 * 场景：核对供上报使用的发布检查记录。
 * 输入：条目设计文档中的实际发布核对记录。
 * 预期：记录包含检查次数、版本计划、依据条目和双语文档结论。
 * 单号：REQ-20261226-001 SPEC-05（沿 REQ-20261218-002 SPEC-03 的记录守护；随条目目录与本轮
 * 文档清单更新——许可证自 BUG-20261220-001 起只保留无扩展名一份，API-export 双语随本版补入）。
 */
test('发布核对记录包含计划、条目和文档结论', function test_release_review_record_1_4_0() {
  fs.t_mock({ exclude: [REAL_ROOT] });
  try {
    // 输入：读取交给 ATB 上报的核对记录。
    const manifest = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));
    const text = fs.readFileSync(new URL(`${RELEASE_DIR}design.md`, import.meta.url), 'utf8');
    const record = text.split(/^## 发布核对记录\r?$/m)[1] ?? '';
    // 预期 1：发布计划和本轮依据条目均可追查。
    assert.equal(manifest.version, record.match(/\b(\d+\.\d+\.\d+)\b/)?.[1], '核对记录版本应与包清单一致');
    for (const keyword of ['第 1 次检查', 'BLD-20261226-001', ...RELEASE_ITEMS]) {
      assert.ok(record.includes(keyword), `发布核对记录应包含 ${keyword}`);
    }
    // 预期 2：每对双语文档都有处理结论；无扩展名 LICENSE 单独一行留痕（BUG-20261220-001 起无双语变体）。
    for (const file of ['README', 'GUIDE', 'CHANGELOG', 'FEATURES', 'AGENTS', 'DESIGN', 'API-export']) {
      const row = record.split('\n').find(line => line.startsWith(`| ${file}.md / ${file}_en.md |`));
      assert.ok(row?.split('|')[2]?.trim(), `${file} 的双语文档应有处理结论`);
    }
    const licenseRow = record.split('\n').find(line => line.startsWith('| LICENSE |'));
    assert.ok(licenseRow?.split('|')[2]?.trim(), '无扩展名 LICENSE 应有处理结论');
  } finally {
    fs.t_unmock();
  }
});

/**
 * 场景：核对发布中补齐的设计文档及许可证。
 * 输入：实际的设计文档双语版本与无扩展名许可证正文。
 * 预期：设计文档说明本次新增的技术边界，许可证保留 MIT 声明。
 * 单号：REQ-20261218-002 SPEC-04；许可证断言随 BUG-20261220-001 改读无扩展名 LICENSE
 * （LICENSE.md / LICENSE_en.md 已按该单删除，不再存在双语许可证变体）。
 */
test('补齐的双语设计文档和许可证含发布关键字', function test_release_completed_documents() {
  fs.t_mock({ exclude: [REAL_ROOT] });
  try {
    // 输入：读取工作区中的实际文档。
    const manifest = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));
    for (const file of ['DESIGN.md', 'DESIGN_en.md']) {
      const text = fs.readFileSync(new URL(`../../../${file}`, import.meta.url), 'utf8');
      // 预期 1：设计说明覆盖工厂、TypeScript 解析器和浏览器目录。
      assert.equal(manifest.name, text.match(/^# (\S+)/)?.[1], `${file} 标题应标明包名`);
      for (const keyword of ['createConfig', 'typescript-eslint', 'browserDir']) {
        assert.ok(text.includes(keyword), `${file} 应说明 ${keyword}`);
      }
    }
    const licenseText = fs.readFileSync(new URL('../../../LICENSE', import.meta.url), 'utf8');
    // 预期 2：无扩展名许可证正文标明 MIT（BUG-20261220-001 后唯一的许可证文件）。
    assert.match(licenseText, /\bMIT\b/, 'LICENSE 应标明 MIT 许可证');
  } finally {
    fs.t_unmock();
  }
});

/**
 * 场景：仓库根只保留无扩展名 LICENSE——许可证 markdown 变体不得回归。
 * 输入：仓库根真实文件状态（经 lite-fs 排除目录透传）、LICENSE 正文与包清单的许可证字段。
 * 预期：包清单 license 字段为 MIT；LICENSE 在位且标明 MIT；LICENSE.md 与 LICENSE_en.md 不存在。
 * 单号：BUG-20261220-001 EXPECT-01。
 */
test('仓库根仅保留无扩展名 MIT 许可', function test_license_markdown_variants_removed() {
  fs.t_mock({ exclude: [REAL_ROOT] });
  try {
    // 输入：读取包清单的许可证声明与许可证文件的真实存在性（BUG-20261220-001）。
    const manifest = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));
    const licenseUrl = new URL('../../../LICENSE', import.meta.url);
    // 预期 1：许可证本体在位、正文与包清单声明均为 MIT。
    assert.equal(manifest.license, 'MIT', '包清单的 license 字段应仍为 MIT');
    assert.equal(fs.existsSync(licenseUrl), true, '无扩展名 LICENSE 应保留在仓库根');
    assert.match(fs.readFileSync(licenseUrl, 'utf8'), /\bMIT\b/, 'LICENSE 应标明 MIT 许可证');
    // 预期 2：两个 markdown 变体已删除，不再出现在仓库根。
    assert.equal(fs.existsSync(new URL('../../../LICENSE.md', import.meta.url)), false, 'LICENSE.md 应已从仓库根删除');
    assert.equal(fs.existsSync(new URL('../../../LICENSE_en.md', import.meta.url)), false, 'LICENSE_en.md 应已从仓库根删除');
  } finally {
    fs.t_unmock();
  }
});

/**
 * 场景：核对 npm 包的显式分发清单。
 * 输入：仓库根 package.json 的 files 字段。
 * 预期：清单恰好包含既有代码路径、约定的发布文档和无扩展名许可证；
 * 许可证 markdown 变体（LICENSE.md / LICENSE_en.md）不再列入（BUG-20261220-001）。
 * 单号：REQ-20261218-002 SPEC-01；预期清单随 BUG-20261220-001 EXPECT-02 移除两个变体条目。
 */
test('npm files 清单包含完整的代码和文档路径', function test_release_package_files() {
  fs.t_mock({ exclude: [REAL_ROOT] });
  try {
    // 输入：读取用于构建 npm 包的真实清单。
    const manifest = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));
    const expected = [
      'scripts/plugin.mjs',
      'scripts/config.mjs',
      'scripts/rules',
      'scripts/lib',
      'API-export.md',
      'API-export_en.md',
      'CHANGELOG.md',
      'CHANGELOG_en.md',
      'DESIGN.md',
      'DESIGN_en.md',
      'FEATURES.md',
      'FEATURES_en.md',
      'GUIDE.md',
      'GUIDE_en.md',
      'LICENSE',
      'README.md',
      'README_en.md',
    ];

    // 预期 1：忽略排列顺序，检查缺项、多项和重复项——许可证只保留无扩展名一条。
    assert.ok(Array.isArray(manifest.files), 'package.json 的 files 应为数组');
    assert.deepEqual(
      manifest.files.toSorted(),
      expected.toSorted(),
      'npm files 清单应恰好包括四个代码路径、双语发布文档及无扩展名许可证，不含 LICENSE.md / LICENSE_en.md',
    );
  } finally {
    fs.t_unmock();
  }
});

/**
 * 场景：核对 ATB 上传 npm 包所需的仓库配置。
 * 输入：仓库根 package.json 的 publishConfig.registry。
 * 预期：显式配置 npm 官方仓库。
 * 单号：REQ-20261218-002 SPEC-01。
 */
test('发布清单显式指定 npm 官方仓库', function test_release_npm_registry() {
  fs.t_mock({ exclude: [REAL_ROOT] });
  try {
    // 输入：读取真实发布清单。
    const manifest = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));

    // 预期 1：ATB 可从包清单读取指定的上传目标。
    assert.equal(
      manifest.publishConfig?.registry,
      'https://registry.npmjs.org/',
      'package.json 的 publishConfig.registry 应指向 npm 官方仓库',
    );
  } finally {
    fs.t_unmock();
  }
});

/**
 * 场景：发布文档之间的相对链接在 npm 包内逐个可达（BUG-20261214-001 EXPECT-01 第二条验收）。
 * 输入：真实包清单的 files 白名单、npm 固定带入的文件与每份白名单文档的正文。
 * 预期：白名单文档都在仓库根存在；文档正文里 (./… 形态的相对链接，目标都存在且都在包内。
 * 单号：BUG-20261214-001 EXPECT-01。
 */
test('包内发布文档相对链接逐个可达', function test_release_doc_links_resolve_in_package() {
  fs.t_mock({ exclude: [REAL_ROOT] });
  try {
    // 输入：真实打包白名单合并 npm 固定带入的 package.json / README.md / LICENSE，得到包内文件集合。
    const manifest = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));
    const autoIncluded = ['package.json', 'README.md', 'LICENSE'];
    const packaged = new Set([...manifest.files, ...autoIncluded]);
    const packagedDocs = manifest.files.filter(name => name.endsWith('.md'));

    // 预期 1：白名单为真实清单字段且覆盖双语 README（对真实读取结果断言）。
    assert.ok(Array.isArray(manifest.files), 'package.json 的 files 应为真实清单字段');
    assert.ok(
      manifest.files.includes('README.md') && manifest.files.includes('README_en.md'),
      'npm files 白名单应包含双语 README',
    );

    // 预期 2：白名单里的每份文档都在仓库根真实存在（清单条目不得指向已删除的文件）。
    for (const doc of packagedDocs) {
      assert.equal(
        fs.existsSync(new URL(`../../../${doc}`, import.meta.url)),
        true,
        `${doc} 列在 npm files 白名单里但仓库根已不存在`,
      );
    }

    // 预期 3：每份白名单文档正文的相对链接，目标都存在且都在包内——链接指向未随包文件即本单原始缺陷复现。
    for (const doc of packagedDocs) {
      const text = fs.readFileSync(new URL(`../../../${doc}`, import.meta.url), 'utf8');
      for (const [, target] of text.matchAll(/\]\(\.\/([^)#\s]+)/g)) {
        assert.equal(
          fs.existsSync(new URL(`../../../${target}`, import.meta.url)),
          true,
          `包内文档 ${doc} 的相对链接目标不存在：./${target}`,
        );
        assert.equal(
          packaged.has(target),
          true,
          `包内文档 ${doc} 的相对链接目标不在发布包里：./${target}`,
        );
      }
    }
  } finally {
    fs.t_unmock();
  }
});

/**
 * 场景：仓库根新增文档漏列打包清单的兜底检查（BUG-20261214-001 EXPECT-02，方案采用逐项列举）。
 * 输入：仓库根目录真实存在的 .md 文件清单，对照包清单的 files 白名单。
 * 预期：除 AGENTS.md / AGENTS_en.md（Agent 协作规则，是否随包发布待人工确认）外，
 * 仓库根每个 .md 都已列入 files；以后新增发布文档漏列时本用例失败。
 * 单号：BUG-20261214-001 EXPECT-02。
 */
test('仓库根发布文档均已列入 npm files 清单', function test_release_root_docs_all_listed() {
  fs.t_mock({ exclude: [REAL_ROOT] });
  try {
    // 输入：仓库根真实 .md 文件清单与打包白名单。
    const manifest = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));
    const rootMdFiles = fs.readdirSync(REAL_ROOT).filter(name => name.endsWith('.md'));

    // 预期 1：白名单为真实清单字段（对真实读取结果断言）。
    assert.ok(Array.isArray(manifest.files), 'package.json 的 files 应为真实清单字段');

    // 预期 2：除待人工确认的 AGENTS 双语协作规则外，仓库根每个 .md 都在白名单里（漏列即失败）。
    const pendingConfirmation = ['AGENTS.md', 'AGENTS_en.md'];
    const missing = rootMdFiles.filter(name => !pendingConfirmation.includes(name) && !manifest.files.includes(name));
    assert.deepEqual(
      missing,
      [],
      `仓库根存在未列入 npm files 白名单的发布文档：${missing.join(', ')}`,
    );
  } finally {
    fs.t_unmock();
  }
});
