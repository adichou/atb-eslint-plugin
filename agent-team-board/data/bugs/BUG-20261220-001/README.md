# BUG-20261220-001 删除 LICENSE.md 和LICENSE_en.md

- 状态：submitted（待人工接受）
- 归属：独立 Bug（引入来源见 design.md）
- 创建：2026-12-20T11:31:56.897Z

## 问题现象

仓库根同时存在三个许可证文件：无扩展名的 LICENSE（MIT 原文）、LICENSE.md（中文说明）和 LICENSE_en.md（英文全文）。仓库协作约定许可证文件恒为无扩展名的 LICENSE，不是 LICENSE.md——这一口径已在 agent-team-board 仓库由 REQ-20261220-007 固化为生态约定，本仓库沿用。

偏差的形成过程：发布文档轮 BLD-20261214-001（提交 aab5623）把双语文档口径扩展到了许可证，补建了 LICENSE.md；1.3.0 发布检查 REQ-20261218-002（提交 3cbb256）又补入 LICENSE_en.md，并把两个变体一并写进 package.json 的 files 数组，同轮的守护测试 scripts/tests/config/package.test.mjs 还对「两个变体存在且含 MIT」「files 数组包含这两项」做了断言——错误状态被分发清单和守护测试同时锁死。

实际影响有三处：npm 包随包分发两份冗余的许可证变体，使用者容易把 LICENSE.md 误当作许可证本体（npm 官方机制本就会自动包含无扩展名 LICENSE，变体纯属冗余）；后续双语发布文档维护要为许可证额外养护两份文件；仓库与包内的许可证文件数量偏离生态约定，跨仓对照时产生困惑。

## 复现步骤

1. 检出本仓库 dev 分支（提交 3cbb256 之后任一提交）到本地。
2. 列出仓库根目录：可见 LICENSE、LICENSE.md、LICENSE_en.md 三个许可证文件。
3. 查看 package.json 的 files 数组：其中包含 "LICENSE.md" 与 "LICENSE_en.md" 两项。
4. 在仓库根执行 `npm pack --dry-run`：npm 包内容包含这两个 markdown 变体文件。
5. 在修订前的守护测试上执行 `node --test scripts/tests/config/package.test.mjs`：用例 test_release_completed_documents 断言两个变体文件存在且含 MIT，用例 test_release_package_files 断言 files 数组包含这两项——守护测试在反向锁死错误状态。

## 预期行为

### EXPECT-01 仓库根只保留无扩展名的 MIT 许可证文件

正常流程：从仓库根删除 LICENSE.md 与 LICENSE_en.md（Git 不再跟踪），无扩展名 LICENSE 原样保留，正文仍是 MIT 许可证全文；package.json 的 license 字段保持 "MIT" 不变。删除后仓库文档与源码中不得残留对这两个文件的引用（已全仓排查，除两文件互链外无其他引用，见 test-cases.md 未覆盖范围 UC-03）。

异常防护：任何后续改动若让两个变体重新出现在仓库根，新增守护用例「仓库根仅保留无扩展名 MIT 许可」立即红灯（存在性反向断言），防止回归。

验收条件：仓库根许可证文件恰为 LICENSE 一个且正文含 MIT；LICENSE.md 与 LICENSE_en.md 不存在；package.json 的 license 字段为 MIT。

### EXPECT-02 npm 分发清单不再携带许可证 markdown 变体

正常流程：package.json 的 files 数组移除 "LICENSE.md" 与 "LICENSE_en.md" 两项，其余条目保持不变——四个代码路径（scripts/plugin.mjs、scripts/config.mjs、scripts/rules、scripts/lib）、八对双语发布文档（API-export、CHANGELOG、DESIGN、FEATURES、上手教程、README 及各自 _en 变体）和无扩展名 LICENSE。

异常防护：files 数组是显式分发清单，缺项、多项或重复都算偏差；守护用例「npm files 清单包含完整的代码和文档路径」按精确清单做 deepEqual 断言（含修订后的预期清单），任何漂移立即红灯。

验收条件：files 数组与修订后的预期清单逐项一致（忽略顺序、无缺项、无多项、无重复），且不含 LICENSE.md 与 LICENSE_en.md。

## 规格清单

开发对照用例时以这一份清单为准，编号和文字与 test-cases.md 逐项一致：

- EXPECT-01 仓库根只保留无扩展名的 MIT 许可证文件：前置环境为检出本仓库条目工作区并在删除完成后查看仓库根；操作为列出仓库根文件、读取 LICENSE 正文并核对 package.json 的 license 字段；预期结果是 LICENSE.md 与 LICENSE_en.md 不再存在于仓库根，LICENSE 保留且正文含 MIT 许可证声明，包清单 license 字段保持 MIT，仓库内无对已删文件的引用残留。
- EXPECT-02 npm 分发清单不再携带许可证 markdown 变体：前置环境为仓库根 package.json 当前内容；操作为读取 files 数组并逐项核对；预期结果是 files 数组不含 LICENSE.md 与 LICENSE_en.md，其余条目——四个代码路径、八对双语发布文档与无扩展名 LICENSE——保持不变，数组整体与预期清单逐项一致、无缺项多项或重复。
