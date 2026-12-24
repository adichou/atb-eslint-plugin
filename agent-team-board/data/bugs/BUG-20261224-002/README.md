# BUG-20261224-002 no-missing-config-tests 的守护测试命名约定搞错了：应保留 .test.mjs 结尾，而不是 -test.mjs

- 状态：submitted（待人工接受）
- 归属：独立 Bug（引入来源见 design.md）
- 创建：2026-12-24T02:31:51.848Z

## 现象

现象：规则 atb/no-missing-config-tests 规定 config 分区守护测试命名为「配置名去扩展名-非空后缀-test.mjs」，并把旧的 .test.mjs 结尾明确判为错名（configTestNaming 提示文案写着「空后缀段与旧命名（.test…」）。人工确认（2026-12-24，用户口头决定）：REQ-20261214-003 定下的这条命名规则是错的，应当保留 .test.mjs 结尾。
影响：本仓已有 99 个测试文件、litenvi-node 已有 22 个测试文件按 -test.mjs 命名并合入；agent-team-board 的 BUG-20261222-008 正在按旧约定改名 8 个文件并因此要改 package.json 的测试脚本（node --test 默认不识别 -test.mjs 结尾，改名后必须加 glob 才不会漏跑）。
期望：规则按「保留 .test.mjs 结尾」重新定义命名约定，命名单一来源 lib/naming-conventions.mjs 与提示文案同步；同步检查其他依赖 -test.mjs 形态的规则与技能文档。
已确认的口径（2026-12-24，用户选定）：只要求以 .test.mjs 结尾，前面的名字随意，不带后缀段也可以。例如 package-fields.test.mjs 与 package.test.mjs 都合规，package-fields-test.mjs 不合规。已按 -test.mjs 命名的存量文件分两处处置（2026-12-24 用户两次决定，以最后一次为准）：本仓 99 个存量文件在本单内一并改名为 .test.mjs 结尾，与规则修改同单合入，避免先合规则后本仓 lint 转红、本单过不了合回前验证；litenvi-node 的 22 个不在本单范围，另立该仓条目 BUG-20261224-001，等本单规则修好并合回后、下游仓重新链接本地插件目录后再做（2026-12-24 用户决定：不发布到 npm，直接用本地目录调试）。本仓的存量改名条目 BUG-20261224-003 并入本单，不再单独处理。
来源：REQ-20261214-003（统一 bin、config、export 分区的测试文件命名）。

## 复现步骤

1.

## 期望行为
