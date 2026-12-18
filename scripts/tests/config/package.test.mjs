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

/** 场景：清单关键字段在位——包名是生态引用锚点，规则通配导出面是单规则导入通道。 */
test('valid：清单关键字段在位', function test_valid_清单关键字段在位() {
  fs.t_mock({ exclude: [REAL_ROOT] });
  try {
    const manifest = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));
    assert.equal(manifest.name, 'atb-eslint-plugin', '包名即生态引用锚点');
    assert.ok(Object.hasOwn(manifest.exports, './rules/*.mjs'), '规则通配导出面在位');
    assert.ok(Object.hasOwn(manifest.exports, './config.mjs'), '工厂导出面在位');
  } finally { fs.t_unmock(); }
});

/** 场景：exports 面真实可加载——自引用导入插件入口，守护规则注册面完整。 */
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
 * 预期：包清单、锁文件顶层及锁文件根项目版本均为 1.3.0。
 * 单号：REQ-20261218-002 SPEC-01。
 */
test('发行版本在包清单和锁文件中统一为 1.3.0', function test_release_version_for_1_3_0() {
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
      ['1.3.0', '1.3.0', '1.3.0'],
      'package.json、锁文件顶层、锁文件根项目的版本均应为 1.3.0',
    );
  } finally {
    fs.t_unmock();
  }
});

const RELEASE_ITEMS = [
  'REQ-20261211-001',
  'REQ-20261215-003',
  'REQ-20261215-004',
  'REQ-20261217-001',
];
const RELEASE_DIR = '../../../agent-team-board/data/requirements/REQ-20261218-002/';

/**
 * 场景：核对中英文发布日志。
 * 输入：两份实际 CHANGELOG 的 1.3.0 段。
 * 预期：各段都记录本次四项变更。
 * 单号：REQ-20261218-002 SPEC-02。
 */
test('中英文 1.3.0 日志覆盖四个条目', function test_release_changelog() {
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
 * 单号：REQ-20261218-002 SPEC-03。
 */
test('发布核对记录包含计划、条目和文档结论', function test_release_review_record() {
  fs.t_mock({ exclude: [REAL_ROOT] });
  try {
    // 输入：读取交给 ATB 上报的核对记录。
    const manifest = JSON.parse(fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));
    const text = fs.readFileSync(new URL(`${RELEASE_DIR}design.md`, import.meta.url), 'utf8');
    const record = text.split(/^## 发布核对记录\r?$/m)[1] ?? '';
    // 预期 1：发布计划和四项依据均可追查。
    assert.equal(manifest.version, record.match(/\b(\d+\.\d+\.\d+)\b/)?.[1], '核对记录版本应与包清单一致');
    for (const keyword of ['第 1 次检查', 'BLD-20261218-001', ...RELEASE_ITEMS]) {
      assert.ok(record.includes(keyword), `发布核对记录应包含 ${keyword}`);
    }
    // 预期 2：每对双语文档都有处理结论。
    for (const file of ['README', 'GUIDE', 'CHANGELOG', 'FEATURES', 'AGENTS', 'DESIGN', 'LICENSE']) {
      const row = record.split('\n').find(line => line.startsWith(`| ${file}.md / ${file}_en.md |`));
      assert.ok(row?.split('|')[2]?.trim(), `${file} 的双语文档应有处理结论`);
    }
  } finally {
    fs.t_unmock();
  }
});

/**
 * 场景：核对发布中补齐的设计文档及许可证。
 * 输入：实际的设计文档与许可证双语版本。
 * 预期：设计文档说明本次新增的技术边界，许可证保留 MIT 声明。
 * 单号：REQ-20261218-002 SPEC-04。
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
    for (const file of ['LICENSE.md', 'LICENSE_en.md']) {
      const text = fs.readFileSync(new URL(`../../../${file}`, import.meta.url), 'utf8');
      // 预期 2：两种语言均标明 MIT。
      assert.match(text, /\bMIT\b/, `${file} 应标明 MIT 许可证`);
    }
  } finally {
    fs.t_unmock();
  }
});

/**
 * 场景：核对 npm 包的显式分发清单。
 * 输入：仓库根 package.json 的 files 字段。
 * 预期：清单恰好包含既有代码路径及约定的发布文档和许可证。
 * 单号：REQ-20261218-002 SPEC-01。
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
      'LICENSE.md',
      'LICENSE_en.md',
      'README.md',
      'README_en.md',
    ];

    // 预期 1：忽略排列顺序，检查缺项、多项和重复项。
    assert.ok(Array.isArray(manifest.files), 'package.json 的 files 应为数组');
    assert.deepEqual(
      manifest.files.toSorted(),
      expected.toSorted(),
      'npm files 清单应恰好包括四个代码路径、双语发布文档及许可证',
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
