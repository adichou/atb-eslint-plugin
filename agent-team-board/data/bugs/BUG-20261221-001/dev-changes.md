## 概览

- 关联提交：1 条（其中纯报告留痕 0 条不计入本报告）
- 开发变更文件：3 个
- 变更行数：无变更

## 配置变更

- 本轮无

## 测试用例变更

- 用例总数：1（test-cases.md 登记引用解析到的现存用例）
- 本轮无

## 公开接口变更

- 本轮无

## 需求说明文档变更

- 9195fff doc: BUG-20261220-001 合回后复验红灯：根文档删除未随收口生效 BUG-20261221-001
  - `agent-team-board/data/bugs/BUG-20261221-001/README.md`（修改文件）：行 +30 −4
    - + ## 问题现象
    - + BUG-20261220-001（删除仓库根 LICENSE.md 与 LICENSE_en.md，只保留无扩展名 LICENSE）已合回 dev，但复验时全量测试真实红灯：
    - + - 守护用例「仓库根仅保留无扩展名 MIT 许可」（scripts/tests/config/package.test.mjs › test_license_markdown_variants_removed）断言 LICENSE.md 已删除，实际文件仍在（expected false, actual true），用例失败。
    - + - 原因是源单的删除动作没有进入 dev：源单的 fix 提交 ebe8df8 只改了 package.json（从 files 数组移除两个文件引用），两个根文件本身仍被 git 追踪、仍在仓库根（上一轮开发在条目工作区删了文件但没有提交删除，收口只带走已提交改动）。
    - + - 已核实事实（2026-12-21，本单条目工作区 atb/BUG-20261221-001）：`git ls-files` 仍列出 LICENSE.md 与 LICENSE_en.md；`node --test scripts/tests/config/package.test.mjs` 10 例中恰好 1 例失败，即本用例，其余 9 例通过。
    - + 
    - + 后果：dev 全量测试持续红灯，阻断后续条目的复验与发布检查；两个许可证 markdown 变体与无扩展名 LICENSE 并存，源单「仓库根只保留一份许可证」的目标实际未达成。
    - + 
    - + 1. 准备环境：在 dev 分支（或与本单工作区同基线）确认仓库根存在两个许可证 markdown 变体——`ls LICENSE*` 可见 LICENSE、LICENSE.md、LICENSE_en.md；`git ls-files` 确认后两者仍被追踪（源单 ebe8df8 之后即如此）。
    - + 2. 从真实入口执行：在仓库根运行 `node --test scripts/tests/config/package.test.mjs`（该用例经 lite-fs 排除目录透传，读的是仓库根真实文件状态）。
    - + 3. 记录出现问题的位置及结果：用例「仓库根仅保留无扩展名 MIT 许可」在 package.test.mjs 第 183 行断言失败——`fs.existsSync(LICENSE.md)` 期望 false、实际 true（LICENSE_en.md 的同型断言在其后，同样不成立）；其余 9 例通过。修复前该红灯稳定复现，非偶发。
    - + ## 预期行为
    - + 
    - + ### EXPECT-01 两个许可证 markdown 变体从仓库根正式删除（删除随本单提交进 dev）
    - + 
    - + 在本单条目工作区用 `git rm LICENSE.md LICENSE_en.md` 删除两文件，并按根第一层产品文档通道随本单提交（持认领锁、显式 pathspec、主题含单号），合回 dev 后：
    - + 
    - + - 仓库根只剩无扩展名 LICENSE；`git ls-files` 不再列出 LICENSE.md 与 LICENSE_en.md（删除是已提交状态，不是工作区遗留改动）。
    - + - 判定（验收）：`node --test scripts/tests/config/package.test.mjs` 全部通过——本单登记的红灯用例「仓库根仅保留无扩展名 MIT 许可」预期 2 的两个存在性断言由「实际 true」转为 false，红灯转绿。
    - + 
    - + ### EXPECT-02 删除不影响既有引用面，dev 全量恢复绿
    - + 
    - + 删除只移除两个文件本身，其余一切不变：
    - + 
    - + - package.json 的 files 数组在源单 ebe8df8 已移除两文件引用，本单不再改动清单；全仓产品源码与发布文档中已无指向两文件的引用（2026-12-21 全仓检索核实，唯一出现处是守护用例自身的「不得存在」断言）。
    - + - 判定（验收）：package.test.mjs 其余用例（清单、版本、日志、发布记录等）保持通过；dev 全量测试在删除合回后整体转绿。
    - + 
    - + ### 界面展示
    - + 
    - + 不涉及界面改动：本单是仓库文件删除操作，无任何界面与交互变化。
    - − ## 现象
    - − BUG-20261220-001 已合回 dev（ebe8df8 仅含 package.json files 数组修订），但 LICENSE.md 与 LICENSE_en.md 的删除属根第一层文档操作且条目 README 未带 atb:root-docs 登记标记，被收口规则扣留未进 dev，主仓工作树两文件仍在，守护用例「仓库根仅保留无扩展名 MIT 许可」（package.test.mjs）复验红灯，全量测试真实失败。处置建议：人工确认后删除主仓根目录 LICENSE.md 与 LICENSE_en.md 并提交（属根文档发布流程），随后复跑全量测试归档；后续同类「删除根文档」条目建议在条目 README 登记标记（如 <!-- atb:root-docs LICENSE.md LICENSE_en.md -->）使删除随 doc 组收口生效。登记来源：AI 开发批量收口（run-20261221-022 合回复验）
    - − 1.
    - − ## 期望行为
  - `agent-team-board/data/bugs/BUG-20261221-001/design.md`（修改文件）：行 +21 −12
    - + - 引入来源：BUG-20261220-001（编号已经 `atb list` 核验真实存在）。该单「删除仓库根 LICENSE.md 与 LICENSE_en.md，只保留无扩展名 LICENSE」已合回 dev，本单修复其删除未实际生效的遗留。
    - + 复验红灯由四个事实叠加造成，缺一不红：
    - + 
    - + 1. **删除没有提交**：源单开发在其条目工作区里删除了两个根文件，但删除停留在工作区未提交状态；收口自动提交只收已提交改动，未提交的删除进不了 dev。
    - + 2. **根文档通道没走**：根第一层文档要随收口 doc 组生效，需条目 README 带 `<!-- atb:root-docs 路径… -->` 登记标记（或持锁按显式 pathspec 合规提交）；源单两条路都没走，删除被收口规则扣留。
    - + 3. **合回的只是引用清理**：真正进 dev 的 fix 提交 ebe8df8 只改 package.json（files 数组移除两个引用条目）；合并后 `git ls-files` 仍列出 LICENSE.md 与 LICENSE_en.md，两文件仍在仓库根。
    - + 4. **守护断言与真实状态相反**：源单新增的守护用例 test_license_markdown_variants_removed（提交 1928119 随单进 dev）按「两文件已删除」断言，仓库真实状态却是「仍在」，于是复验红灯——这正是用例该有的行为，红灯暴露的是仓库状态没改对。
    - + 
    - + 四道检查步骤四（上下文调用链）核查：全仓检索 LICENSE.md / LICENSE_en.md 引用，产品源码、清单与发布文档中已无引用（源单 ebe8df8 已清 package.json），唯一出现处是守护用例自身的「不得存在」断言注释。没有其他使用点受本次删除影响，不存在需要扩大修复的同类问题。
    - + 
    - + 纯仓库文件操作，不引入开源库（三选一理由：无可引入的库——这是 git 文件删除与提交，不是可复用的代码能力）。步骤：
    - + 1. 在本单条目工作区（分支 atb/BUG-20261221-001）执行 `git rm LICENSE.md LICENSE_en.md`，把删除变成已暂存改动。
    - + 2. 持本单认领锁，按根第一层产品文档通道经 Bash 显式 pathspec 提交（主题「类型: 描述 BUG-20261221-001」合规，如「doc: 删除 LICENSE.md 和 LICENSE_en.md BUG-20261221-001」）。
    - + 3. 上报收口合回 dev 后，守护用例「仓库根仅保留无扩展名 MIT 许可」的两个存在性断言转 false，红灯转绿，dev 全量恢复。
    - + 4. 流程预防（建议，随本单留痕）：今后「删除根文档」类条目，开发阶段要么直接在工作分支提交删除，要么在条目 README 加 `<!-- atb:root-docs 路径… -->` 登记标记，让删除随 doc 组收口生效，不依赖工作区未提交状态。
    - + 5. 分析阶段的验证装配（随本单提交）：一是工作区补装依赖（npm ci），否则规则 atb/no-unused-runtime-dependencies-in-package 按包根定位读不到 node_modules/typescript-eslint 的伴生 peer 清单，会把 typescript 误判为死依赖、lint 假红——这是环境装配问题，不是代码问题，未改任何规则与配置；二是按完善回执核验提示在 package.json 既有 atb 块显式声明 `"language": "js"`——本仓 104 个源文件全部为 .mjs、无任何 .ts 源码，属事实上的 JS 项目，声明后既有 .mjs 用例不再被「TypeScript 项目应用 .test.ts」检查拒绝（测试形态与目录布局不变）。
    - + 
    - + 
    - + - 主仓当前有意保留一批未提交差异（REQ-20261213-001 三分法保留的文档差异，以及 package.json / package-lock.json 的依赖残留，属另一条人工待办）：本单所有读写与命令只落在条目工作区与条目目录，不触碰主仓任何未提交文件，不 reset / clean / stash 任何工作区。
    - + - 删除幂等、无运行时行为面：唯一受影响断言是守护用例预期 2；同文件其余用例读取对象（package.json、package-lock.json、CHANGELOG.md、DESIGN.md、LICENSE）均不在删除范围。
    - + - 两文件的许可声明与无扩展名 LICENSE 一致（MIT），删除不丢失信息；合回后如需恢复可从 git 历史回溯，但 Agent 不执行任何回退。
    - − 本 Bug 由哪个需求 / Bug 引入？登记时可暂空或写「未定位」，修复阶段必须归因（三选一，禁止编造）：
    - − - 引入来源：REQ-… / BUG-…（编号需经 `atb list` 核验真实存在）
    - − - 引入来源：未定位（排查过程：…）
    - − - （登记时暂空：尚未排查）
    - − 
    - − **开源选型（REQ-20260909-015）**：动手自研前先评估是否有成熟、维护中的开源库，优先复用——以依赖方式引入
    - − （Node/Web 项目走 npm，Apple 平台走 SPM / CocoaPods），禁止复制开源库源码进项目仓库；仅当库无包分发渠道
    - − 且确需使用时才允许 vendor（内嵌源码），须在 licenses.md 标注复制范围与原因。License 只用开源友好白名单：
    - − MIT / Apache-2.0 / BSD-2-Clause / BSD-3-Clause / ISC / 0BSD / Unlicense；GPL / LGPL / AGPL / SSPL 等
    - − 强传染许可及 License 不明的库禁止引入。自研须写明理由（三选一）：引用了哪些库 / 无合适库的原因 /
    - − 引入成本高于自研的原因。引入开源库须在条目目录维护 licenses.md（库名 / 版本 / 引入方式 / License / 仓库地址），
    - − 未使用开源库的条目不创建该文件。
## 产品文档变更

- 本轮无

## 本次合回的文件

- `agent-team-board/data/bugs/BUG-20261221-001/README.md`
- `agent-team-board/data/bugs/BUG-20261221-001/design.md`
- `package.json`

## 界面数据

```dev-changes-json
{"itemId":"BUG-20261221-001","commits":1,"excluded":0,"unreadable":[],"lineStats":{"added":0,"modified":0,"deleted":0},"timeline":[{"short":"9195fff","subject":"doc: BUG-20261220-001 合回后复验红灯：根文档删除未随收口生效 BUG-20261221-001","config":[{"path":"package.json","status":"M","lines":{"added":["    \"language\": \"js\","],"removed":[],"addedOmitted":0,"removedOmitted":0,"hunks":[{"start":37,"rows":[{"k":"ctx","t":"    \"node\": \">=22.12.0\""},{"k":"ctx","t":"  },"},{"k":"ctx","t":"  \"atb\": {"},{"k":"add","t":"    \"language\": \"js\","},{"k":"ctx","t":"    \"envVars\": ["},{"k":"ctx","t":"      \"ATB_DEBUG_CLEANUP\""},{"k":"ctx","t":"    ]"}]}]},"deps":{"added":[],"changed":[],"removed":[]}}],"tests":[],"api":[],"docs":[{"path":"agent-team-board/data/bugs/BUG-20261221-001/README.md","status":"M","lines":{"added":["## 问题现象","BUG-20261220-001（删除仓库根 LICENSE.md 与 LICENSE_en.md，只保留无扩展名 LICENSE）已合回 dev，但复验时全量测试真实红灯：","- 守护用例「仓库根仅保留无扩展名 MIT 许可」（scripts/tests/config/package.test.mjs › test_license_markdown_variants_removed）断言 LICENSE.md 已删除，实际文件仍在（expected false, actual true），用例失败。","- 原因是源单的删除动作没有进入 dev：源单的 fix 提交 ebe8df8 只改了 package.json（从 files 数组移除两个文件引用），两个根文件本身仍被 git 追踪、仍在仓库根（上一轮开发在条目工作区删了文件但没有提交删除，收口只带走已提交改动）。","- 已核实事实（2026-12-21，本单条目工作区 atb/BUG-20261221-001）：\u0060git ls-files\u0060 仍列出 LICENSE.md 与 LICENSE_en.md；\u0060node --test scripts/tests/config/package.test.mjs\u0060 10 例中恰好 1 例失败，即本用例，其余 9 例通过。","","后果：dev 全量测试持续红灯，阻断后续条目的复验与发布检查；两个许可证 markdown 变体与无扩展名 LICENSE 并存，源单「仓库根只保留一份许可证」的目标实际未达成。","","1. 准备环境：在 dev 分支（或与本单工作区同基线）确认仓库根存在两个许可证 markdown 变体——\u0060ls LICENSE*\u0060 可见 LICENSE、LICENSE.md、LICENSE_en.md；\u0060git ls-files\u0060 确认后两者仍被追踪（源单 ebe8df8 之后即如此）。","2. 从真实入口执行：在仓库根运行 \u0060node --test scripts/tests/config/package.test.mjs\u0060（该用例经 lite-fs 排除目录透传，读的是仓库根真实文件状态）。","3. 记录出现问题的位置及结果：用例「仓库根仅保留无扩展名 MIT 许可」在 package.test.mjs 第 183 行断言失败——\u0060fs.existsSync(LICENSE.md)\u0060 期望 false、实际 true（LICENSE_en.md 的同型断言在其后，同样不成立）；其余 9 例通过。修复前该红灯稳定复现，非偶发。","## 预期行为","","### EXPECT-01 两个许可证 markdown 变体从仓库根正式删除（删除随本单提交进 dev）","","在本单条目工作区用 \u0060git rm LICENSE.md LICENSE_en.md\u0060 删除两文件，并按根第一层产品文档通道随本单提交（持认领锁、显式 pathspec、主题含单号），合回 dev 后：","","- 仓库根只剩无扩展名 LICENSE；\u0060git ls-files\u0060 不再列出 LICENSE.md 与 LICENSE_en.md（删除是已提交状态，不是工作区遗留改动）。","- 判定（验收）：\u0060node --test scripts/tests/config/package.test.mjs\u0060 全部通过——本单登记的红灯用例「仓库根仅保留无扩展名 MIT 许可」预期 2 的两个存在性断言由「实际 true」转为 false，红灯转绿。","","### EXPECT-02 删除不影响既有引用面，dev 全量恢复绿","","删除只移除两个文件本身，其余一切不变：","","- package.json 的 files 数组在源单 ebe8df8 已移除两文件引用，本单不再改动清单；全仓产品源码与发布文档中已无指向两文件的引用（2026-12-21 全仓检索核实，唯一出现处是守护用例自身的「不得存在」断言）。","- 判定（验收）：package.test.mjs 其余用例（清单、版本、日志、发布记录等）保持通过；dev 全量测试在删除合回后整体转绿。","","### 界面展示","","不涉及界面改动：本单是仓库文件删除操作，无任何界面与交互变化。"],"removed":["## 现象","BUG-20261220-001 已合回 dev（ebe8df8 仅含 package.json files 数组修订），但 LICENSE.md 与 LICENSE_en.md 的删除属根第一层文档操作且条目 README 未带 atb:root-docs 登记标记，被收口规则扣留未进 dev，主仓工作树两文件仍在，守护用例「仓库根仅保留无扩展名 MIT 许可」（package.test.mjs）复验红灯，全量测试真实失败。处置建议：人工确认后删除主仓根目录 LICENSE.md 与 LICENSE_en.md 并提交（属根文档发布流程），随后复跑全量测试归档；后续同类「删除根文档」条目建议在条目 README 登记标记（如 <!-- atb:root-docs LICENSE.md LICENSE_en.md -->）使删除随 doc 组收口生效。登记来源：AI 开发批量收口（run-20261221-022 合回复验）","1.","## 期望行为"],"addedOmitted":0,"removedOmitted":0,"hunks":[{"start":4,"rows":[{"k":"ctx","t":"- 归属：独立 Bug（引入来源见 design.md）"},{"k":"ctx","t":"- 创建：2026-12-20T19:11:37.246Z"},{"k":"ctx","t":""},{"k":"del","t":"## 现象"},{"k":"add","t":"## 问题现象"},{"k":"ctx","t":""},{"k":"del","t":"BUG-20261220-001 已合回 dev（ebe8df8 仅含 package.json files 数组修订），但 LICENSE.md 与 LICENSE_en.md 的删除属根第一层文档操作且条目 README 未带 atb:root-docs 登记标记，被收口规则扣留未进 dev，主仓工作树两文件仍在，守护用例「仓库根仅保留无扩展名 MIT 许可」（package.test.mjs）复验红灯，全量测试真实失败。处置建议：人工确认后删除主仓根目录 LICENSE.md 与 LICENSE_en.md 并提交（属根文档发布流程），随后复跑全量测试归档；后续同类「删除根文档」条目建议在条目 README 登记标记（如 <!-- atb:root-docs LICENSE.md LICENSE_en.md -->）使删除随 doc 组收口生效。登记来源：AI 开发批量收口（run-20261221-022 合回复验）"},{"k":"add","t":"BUG-20261220-001（删除仓库根 LICENSE.md 与 LICENSE_en.md，只保留无扩展名 LICENSE）已合回 dev，但复验时全量测试真实红灯："},{"k":"ctx","t":""},{"k":"add","t":"- 守护用例「仓库根仅保留无扩展名 MIT 许可」（scripts/tests/config/package.test.mjs › test_license_markdown_variants_removed）断言 LICENSE.md 已删除，实际文件仍在（expected false, actual true），用例失败。"},{"k":"add","t":"- 原因是源单的删除动作没有进入 dev：源单的 fix 提交 ebe8df8 只改了 package.json（从 files 数组移除两个文件引用），两个根文件本身仍被 git 追踪、仍在仓库根（上一轮开发在条目工作区删了文件但没有提交删除，收口只带走已提交改动）。"},{"k":"add","t":"- 已核实事实（2026-12-21，本单条目工作区 atb/BUG-20261221-001）：\u0060git ls-files\u0060 仍列出 LICENSE.md 与 LICENSE_en.md；\u0060node --test scripts/tests/config/package.test.mjs\u0060 10 例中恰好 1 例失败，即本用例，其余 9 例通过。"},{"k":"add","t":""},{"k":"add","t":"后果：dev 全量测试持续红灯，阻断后续条目的复验与发布检查；两个许可证 markdown 变体与无扩展名 LICENSE 并存，源单「仓库根只保留一份许可证」的目标实际未达成。"},{"k":"add","t":""},{"k":"ctx","t":"## 复现步骤"},{"k":"ctx","t":""},{"k":"del","t":"1."},{"k":"add","t":"1. 准备环境：在 dev 分支（或与本单工作区同基线）确认仓库根存在两个许可证 markdown 变体——\u0060ls LICENSE*\u0060 可见 LICENSE、LICENSE.md、LICENSE_en.md；\u0060git ls-files\u0060 确认后两者仍被追踪（源单 ebe8df8 之后即如此）。"},{"k":"add","t":"2. 从真实入口执行：在仓库根运行 \u0060node --test scripts/tests/config/package.test.mjs\u0060（该用例经 lite-fs 排除目录透传，读的是仓库根真实文件状态）。"},{"k":"add","t":"3. 记录出现问题的位置及结果：用例「仓库根仅保留无扩展名 MIT 许可」在 package.test.mjs 第 183 行断言失败——\u0060fs.existsSync(LICENSE.md)\u0060 期望 false、实际 true（LICENSE_en.md 的同型断言在其后，同样不成立）；其余 9 例通过。修复前该红灯稳定复现，非偶发。"},{"k":"ctx","t":""},{"k":"del","t":"## 期望行为"},{"k":"add","t":"## 预期行为"},{"k":"add","t":""},{"k":"add","t":"### EXPECT-01 两个许可证 markdown 变体从仓库根正式删除（删除随本单提交进 dev）"},{"k":"add","t":""},{"k":"add","t":"在本单条目工作区用 \u0060git rm LICENSE.md LICENSE_en.md\u0060 删除两文件，并按根第一层产品文档通道随本单提交（持认领锁、显式 pathspec、主题含单号），合回 dev 后："},{"k":"add","t":""},{"k":"add","t":"- 仓库根只剩无扩展名 LICENSE；\u0060git ls-files\u0060 不再列出 LICENSE.md 与 LICENSE_en.md（删除是已提交状态，不是工作区遗留改动）。"},{"k":"add","t":"- 判定（验收）：\u0060node --test scripts/tests/config/package.test.mjs\u0060 全部通过——本单登记的红灯用例「仓库根仅保留无扩展名 MIT 许可」预期 2 的两个存在性断言由「实际 true」转为 false，红灯转绿。"},{"k":"add","t":""},{"k":"add","t":"### EXPECT-02 删除不影响既有引用面，dev 全量恢复绿"},{"k":"add","t":""},{"k":"add","t":"删除只移除两个文件本身，其余一切不变："},{"k":"add","t":""},{"k":"add","t":"- package.json 的 files 数组在源单 ebe8df8 已移除两文件引用，本单不再改动清单；全仓产品源码与发布文档中已无指向两文件的引用（2026-12-21 全仓检索核实，唯一出现处是守护用例自身的「不得存在」断言）。"},{"k":"add","t":"- 判定（验收）：package.test.mjs 其余用例（清单、版本、日志、发布记录等）保持通过；dev 全量测试在删除合回后整体转绿。"},{"k":"add","t":""},{"k":"add","t":"### 界面展示"},{"k":"add","t":""},{"k":"add","t":"不涉及界面改动：本单是仓库文件删除操作，无任何界面与交互变化。"}]}]}},{"path":"agent-team-board/data/bugs/BUG-20261221-001/design.md","status":"M","lines":{"added":["- 引入来源：BUG-20261220-001（编号已经 \u0060atb list\u0060 核验真实存在）。该单「删除仓库根 LICENSE.md 与 LICENSE_en.md，只保留无扩展名 LICENSE」已合回 dev，本单修复其删除未实际生效的遗留。","复验红灯由四个事实叠加造成，缺一不红：","","1. **删除没有提交**：源单开发在其条目工作区里删除了两个根文件，但删除停留在工作区未提交状态；收口自动提交只收已提交改动，未提交的删除进不了 dev。","2. **根文档通道没走**：根第一层文档要随收口 doc 组生效，需条目 README 带 \u0060<!-- atb:root-docs 路径… -->\u0060 登记标记（或持锁按显式 pathspec 合规提交）；源单两条路都没走，删除被收口规则扣留。","3. **合回的只是引用清理**：真正进 dev 的 fix 提交 ebe8df8 只改 package.json（files 数组移除两个引用条目）；合并后 \u0060git ls-files\u0060 仍列出 LICENSE.md 与 LICENSE_en.md，两文件仍在仓库根。","4. **守护断言与真实状态相反**：源单新增的守护用例 test_license_markdown_variants_removed（提交 1928119 随单进 dev）按「两文件已删除」断言，仓库真实状态却是「仍在」，于是复验红灯——这正是用例该有的行为，红灯暴露的是仓库状态没改对。","","四道检查步骤四（上下文调用链）核查：全仓检索 LICENSE.md / LICENSE_en.md 引用，产品源码、清单与发布文档中已无引用（源单 ebe8df8 已清 package.json），唯一出现处是守护用例自身的「不得存在」断言注释。没有其他使用点受本次删除影响，不存在需要扩大修复的同类问题。","","纯仓库文件操作，不引入开源库（三选一理由：无可引入的库——这是 git 文件删除与提交，不是可复用的代码能力）。步骤：","1. 在本单条目工作区（分支 atb/BUG-20261221-001）执行 \u0060git rm LICENSE.md LICENSE_en.md\u0060，把删除变成已暂存改动。","2. 持本单认领锁，按根第一层产品文档通道经 Bash 显式 pathspec 提交（主题「类型: 描述 BUG-20261221-001」合规，如「doc: 删除 LICENSE.md 和 LICENSE_en.md BUG-20261221-001」）。","3. 上报收口合回 dev 后，守护用例「仓库根仅保留无扩展名 MIT 许可」的两个存在性断言转 false，红灯转绿，dev 全量恢复。","4. 流程预防（建议，随本单留痕）：今后「删除根文档」类条目，开发阶段要么直接在工作分支提交删除，要么在条目 README 加 \u0060<!-- atb:root-docs 路径… -->\u0060 登记标记，让删除随 doc 组收口生效，不依赖工作区未提交状态。","5. 分析阶段的验证装配（随本单提交）：一是工作区补装依赖（npm ci），否则规则 atb/no-unused-runtime-dependencies-in-package 按包根定位读不到 node_modules/typescript-eslint 的伴生 peer 清单，会把 typescript 误判为死依赖、lint 假红——这是环境装配问题，不是代码问题，未改任何规则与配置；二是按完善回执核验提示在 package.json 既有 atb 块显式声明 \u0060\"language\": \"js\"\u0060——本仓 104 个源文件全部为 .mjs、无任何 .ts 源码，属事实上的 JS 项目，声明后既有 .mjs 用例不再被「TypeScript 项目应用 .test.ts」检查拒绝（测试形态与目录布局不变）。","","","- 主仓当前有意保留一批未提交差异（REQ-20261213-001 三分法保留的文档差异，以及 package.json / package-lock.json 的依赖残留，属另一条人工待办）：本单所有读写与命令只落在条目工作区与条目目录，不触碰主仓任何未提交文件，不 reset / clean / stash 任何工作区。","- 删除幂等、无运行时行为面：唯一受影响断言是守护用例预期 2；同文件其余用例读取对象（package.json、package-lock.json、CHANGELOG.md、DESIGN.md、LICENSE）均不在删除范围。","- 两文件的许可声明与无扩展名 LICENSE 一致（MIT），删除不丢失信息；合回后如需恢复可从 git 历史回溯，但 Agent 不执行任何回退。"],"removed":["本 Bug 由哪个需求 / Bug 引入？登记时可暂空或写「未定位」，修复阶段必须归因（三选一，禁止编造）：","- 引入来源：REQ-… / BUG-…（编号需经 \u0060atb list\u0060 核验真实存在）","- 引入来源：未定位（排查过程：…）","- （登记时暂空：尚未排查）","","**开源选型（REQ-20260909-015）**：动手自研前先评估是否有成熟、维护中的开源库，优先复用——以依赖方式引入","（Node/Web 项目走 npm，Apple 平台走 SPM / CocoaPods），禁止复制开源库源码进项目仓库；仅当库无包分发渠道","且确需使用时才允许 vendor（内嵌源码），须在 licenses.md 标注复制范围与原因。License 只用开源友好白名单：","MIT / Apache-2.0 / BSD-2-Clause / BSD-3-Clause / ISC / 0BSD / Unlicense；GPL / LGPL / AGPL / SSPL 等","强传染许可及 License 不明的库禁止引入。自研须写明理由（三选一）：引用了哪些库 / 无合适库的原因 /","引入成本高于自研的原因。引入开源库须在条目目录维护 licenses.md（库名 / 版本 / 引入方式 / License / 仓库地址），","未使用开源库的条目不创建该文件。"],"addedOmitted":0,"removedOmitted":0,"hunks":[{"start":4,"rows":[{"k":"ctx","t":""},{"k":"ctx","t":"## 引入来源（源单）"},{"k":"ctx","t":""},{"k":"del","t":"本 Bug 由哪个需求 / Bug 引入？登记时可暂空或写「未定位」，修复阶段必须归因（三选一，禁止编造）："},{"k":"add","t":"- 引入来源：BUG-20261220-001（编号已经 \u0060atb list\u0060 核验真实存在）。该单「删除仓库根 LICENSE.md 与 LICENSE_en.md，只保留无扩展名 LICENSE」已合回 dev，本单修复其删除未实际生效的遗留。"},{"k":"ctx","t":""},{"k":"del","t":"- 引入来源：REQ-… / BUG-…（编号需经 \u0060atb list\u0060 核验真实存在）"},{"k":"del","t":"- 引入来源：未定位（排查过程：…）"},{"k":"del","t":"- （登记时暂空：尚未排查）"},{"k":"del","t":""},{"k":"ctx","t":"## 根因分析"},{"k":"ctx","t":""},{"k":"add","t":"复验红灯由四个事实叠加造成，缺一不红："},{"k":"add","t":""},{"k":"add","t":"1. **删除没有提交**：源单开发在其条目工作区里删除了两个根文件，但删除停留在工作区未提交状态；收口自动提交只收已提交改动，未提交的删除进不了 dev。"},{"k":"add","t":"2. **根文档通道没走**：根第一层文档要随收口 doc 组生效，需条目 README 带 \u0060<!-- atb:root-docs 路径… -->\u0060 登记标记（或持锁按显式 pathspec 合规提交）；源单两条路都没走，删除被收口规则扣留。"},{"k":"add","t":"3. **合回的只是引用清理**：真正进 dev 的 fix 提交 ebe8df8 只改 package.json（files 数组移除两个引用条目）；合并后 \u0060git ls-files\u0060 仍列出 LICENSE.md 与 LICENSE_en.md，两文件仍在仓库根。"},{"k":"add","t":"4. **守护断言与真实状态相反**：源单新增的守护用例 test_license_markdown_variants_removed（提交 1928119 随单进 dev）按「两文件已删除」断言，仓库真实状态却是「仍在」，于是复验红灯——这正是用例该有的行为，红灯暴露的是仓库状态没改对。"},{"k":"add","t":""},{"k":"add","t":"四道检查步骤四（上下文调用链）核查：全仓检索 LICENSE.md / LICENSE_en.md 引用，产品源码、清单与发布文档中已无引用（源单 ebe8df8 已清 package.json），唯一出现处是守护用例自身的「不得存在」断言注释。没有其他使用点受本次删除影响，不存在需要扩大修复的同类问题。"},{"k":"add","t":""},{"k":"ctx","t":"## 方案"},{"k":"ctx","t":""},{"k":"del","t":"**开源选型（REQ-20260909-015）**：动手自研前先评估是否有成熟、维护中的开源库，优先复用——以依赖方式引入"},{"k":"del","t":"（Node/Web 项目走 npm，Apple 平台走 SPM / CocoaPods），禁止复制开源库源码进项目仓库；仅当库无包分发渠道"},{"k":"del","t":"且确需使用时才允许 vendor（内嵌源码），须在 licenses.md 标注复制范围与原因。License 只用开源友好白名单："},{"k":"del","t":"MIT / Apache-2.0 / BSD-2-Clause / BSD-3-Clause / ISC / 0BSD / Unlicense；GPL / LGPL / AGPL / SSPL 等"},{"k":"del","t":"强传染许可及 License 不明的库禁止引入。自研须写明理由（三选一）：引用了哪些库 / 无合适库的原因 /"},{"k":"del","t":"引入成本高于自研的原因。引入开源库须在条目目录维护 licenses.md（库名 / 版本 / 引入方式 / License / 仓库地址），"},{"k":"del","t":"未使用开源库的条目不创建该文件。"},{"k":"add","t":"纯仓库文件操作，不引入开源库（三选一理由：无可引入的库——这是 git 文件删除与提交，不是可复用的代码能力）。步骤："},{"k":"ctx","t":""},{"k":"add","t":"1. 在本单条目工作区（分支 atb/BUG-20261221-001）执行 \u0060git rm LICENSE.md LICENSE_en.md\u0060，把删除变成已暂存改动。"},{"k":"add","t":"2. 持本单认领锁，按根第一层产品文档通道经 Bash 显式 pathspec 提交（主题「类型: 描述 BUG-20261221-001」合规，如「doc: 删除 LICENSE.md 和 LICENSE_en.md BUG-20261221-001」）。"},{"k":"add","t":"3. 上报收口合回 dev 后，守护用例「仓库根仅保留无扩展名 MIT 许可」的两个存在性断言转 false，红灯转绿，dev 全量恢复。"},{"k":"add","t":"4. 流程预防（建议，随本单留痕）：今后「删除根文档」类条目，开发阶段要么直接在工作分支提交删除，要么在条目 README 加 \u0060<!-- atb:root-docs 路径… -->\u0060 登记标记，让删除随 doc 组收口生效，不依赖工作区未提交状态。"},{"k":"add","t":"5. 分析阶段的验证装配（随本单提交）：一是工作区补装依赖（npm ci），否则规则 atb/no-unused-runtime-dependencies-in-package 按包根定位读不到 node_modules/typescript-eslint 的伴生 peer 清单，会把 typescript 误判为死依赖、lint 假红——这是环境装配问题，不是代码问题，未改任何规则与配置；二是按完善回执核验提示在 package.json 既有 atb 块显式声明 \u0060\"language\": \"js\"\u0060——本仓 104 个源文件全部为 .mjs、无任何 .ts 源码，属事实上的 JS 项目，声明后既有 .mjs 用例不再被「TypeScript 项目应用 .test.ts」检查拒绝（测试形态与目录布局不变）。"},{"k":"add","t":""},{"k":"ctx","t":"## 风险与边界"},{"k":"add","t":""},{"k":"add","t":"- 主仓当前有意保留一批未提交差异（REQ-20261213-001 三分法保留的文档差异，以及 package.json / package-lock.json 的依赖残留，属另一条人工待办）：本单所有读写与命令只落在条目工作区与条目目录，不触碰主仓任何未提交文件，不 reset / clean / stash 任何工作区。"},{"k":"add","t":"- 删除幂等、无运行时行为面：唯一受影响断言是守护用例预期 2；同文件其余用例读取对象（package.json、package-lock.json、CHANGELOG.md、DESIGN.md、LICENSE）均不在删除范围。"},{"k":"add","t":"- 两文件的许可声明与无扩展名 LICENSE 一致（MIT），删除不丢失信息；合回后如需恢复可从 git 历史回溯，但 Agent 不执行任何回退。"}]}]}}],"productDocs":[],"entryFields":[]}],"config":[],"deps":{"files":["package.json"],"added":[],"changed":[],"removed":[]},"tests":[],"api":[],"docs":[{"path":"agent-team-board/data/bugs/BUG-20261221-001/README.md","status":"M"},{"path":"agent-team-board/data/bugs/BUG-20261221-001/design.md","status":"M"}],"productDocs":[],"entryFields":[],"testCases":{"total":1,"invalidRefs":[]}}
```
