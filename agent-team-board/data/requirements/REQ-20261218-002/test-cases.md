# 测试用例 — REQ-20261218-002

## 用例统计

6 项可执行用例分别核对发行版本、npm 分发清单、npm 上传仓库、双语更新日志、发布核对记录和补齐的双语文档。运行 `node --test scripts/tests/config/package.test.mjs`，原有 3 项守护用例与本单 6 项用例均通过，`npm run lint` 通过。

### 场景登记

- SCEN-01 核对 dev 提交中的发行版本（对应：SPEC-01 SC-01）
- SCEN-02 逐份核对发行文档（对应：SPEC-02 SC-02）
- SCEN-03 核对发布检查记录（对应：SPEC-03 SC-03）
- SCEN-04 核对缺失文档的补建（对应：SPEC-04 SC-04）
- SCEN-05 核对 npm 分发清单的完整组成（对应：SPEC-01 SC-05）
- SCEN-06 核对 npm 上传仓库（对应：SPEC-01 SC-06）

## 具体用例

### SPEC-01 目标分支 dev 包含本次发布内容时，核对 package.json、package-lock.json 的根项目版本字段和实际存在的插件清单等本项目版本字段，将它们统一更新为 1.3.0，并在 dev 提交。验收以 dev 对应提交中的版本值为准，依赖版本不随本项目版本更新。

##### SC-01 核对包清单及锁文件的发行版本

从条目工作区加载真实 npm 文件，检查公共插件入口可加载，断言包清单、锁文件顶层和锁文件根项目版本均为 1.3.0。开发阶段在对应 dev 提交复核其他实际存在的插件清单及依赖版本差异。

```code-ref-js
{"path":"scripts/tests/config/package.test.mjs","method":"test_release_version_for_1_3_0"}
```

##### SC-05 核对 npm 分发清单

读取实际 package.json 的 files，忽略顺序，断言四个代码路径和十五个文档及许可证路径均恰好登记一次，且无额外条目。

```code-ref-js
{"path":"scripts/tests/config/package.test.mjs","method":"test_release_package_files"}
```

##### SC-06 核对 npm 上传仓库

读取实际 package.json，断言 publishConfig.registry 指向 npm 官方仓库。

```code-ref-js
{"path":"scripts/tests/config/package.test.mjs","method":"test_release_npm_registry"}
```

### SPEC-02 核对 README.md、GUIDE.md、CHANGELOG.md、FEATURES.md、AGENTS.md、DESIGN.md、LICENSE.md 及对应语言变体。按本次合入范围更新需要调整的文档，通过「文档与翻译」流程同步各语言版本。CHANGELOG.md 及其语言变体须有 1.3.0 变更段，并覆盖本次四个已合入条目。

##### SC-02 逐份核对发行文档

读取两份 CHANGELOG，断言包清单版本所对应的章节均包含四个条目编号。各发布文档的内容和翻译仍需逐份检查。

```code-ref-js
{"path":"scripts/tests/config/package.test.mjs","method":"test_release_changelog"}
```


### SPEC-03 完成版本与文档核对后，在条目 test-report.md 记录第 1 次检查、版本计划 BLD-20261218-001、作为依据的四个条目，以及每份文档及语言变体的处理结论，供人工逐项核对。

##### SC-03 核对发布检查记录

读取 design.md 中上报前的发布核对记录，检查版本、检查次数、版本计划、四个条目编号和七对文档的处理结论。正式 test-report.md 由 ATB 上报生成，生成后核对其中的检查结论。

```code-ref-js
{"path":"scripts/tests/config/package.test.mjs","method":"test_release_review_record"}
```


### SPEC-04 发现待核对的发布文档缺失时，创建缺失文档，并通过「文档与翻译」流程补齐对应语言版本。缺失 LICENSE.md 时按 MIT 准备，验收时核对实际文件和报告中的创建结论。

##### SC-04 核对缺失文档的补建

读取实际 DESIGN.md、DESIGN_en.md、LICENSE.md 和 LICENSE_en.md，检查设计文档包含包名、配置工厂、TS 解析器和浏览器目录关键字，许可证均包含 MIT 声明。文档创建与翻译流程仍需按实际提交核对。

```code-ref-js
{"path":"scripts/tests/config/package.test.mjs","method":"test_release_completed_documents"}
```
