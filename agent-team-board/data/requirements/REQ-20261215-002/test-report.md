# 测试报告 — REQ-20261215-002 集中管理 ESLint 行内禁用指令

- 时间：2026-12-21T01:01:01.057Z
- 执行者：atb-eslint-plugin-worker-3
- 测试框架：node:test

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261215-002
- 上报时工作区 HEAD：838e456ff36bda9d2483efed7d8b36a9e8176327

重排后复验通过：认领同步 dev 自动合并无冲突（含 REQ-20261215-001 与 BUG-20261221-001），合并已终结；lint 0错0警；本单用例 17/17 绿；回归 config 51/51、no-silent-catch 15/15、config-typescript-tests 28/28、config/package 14/14 全绿（上轮 package.test.mjs 的 BUG-20261220-001 红灯用例已随 BUG-20261221-001 转绿）。实现零改动，无新增用例。根目录文档无未提交遗留。

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-21T01:06:45.236Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261215-002 · 838e456ff36bda9d2483efed7d8b36a9e8176327 · `npm run lint` · 通过（退出码 0）
- 2026-12-21T01:06:50.019Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261215-002 · 838e456ff36bda9d2483efed7d8b36a9e8176327 · `node --test --test-name-pattern ^(?:配置工厂默认在两家族接线行内禁用审查|TS 家族源码的未登记行内禁用照报|未登记行尾禁用被报出且底层违规不悄悄消失|未登记的下一行禁用逐条报错|整文件与范围禁用一律报错|未指定规则 ID 的行内禁用报全禁诊断|禁用本规则的指令报文件级自禁用诊断|首字符角落的自禁用进入被压制消息|试图登记豁免本规则被拒绝|精确登记的单行豁免真实生效|登记按文件绑定不跨文件生效|登记一次性消耗后重复指令照报|多规则指令逐规则 ID 登记|非法登记条目在装配时明确拒绝|过期与残留登记报文件级诊断|字符串与非指令注释不触发审查|README 说明集中登记与手动接入)$ scripts/tests/export/no-unregistered-eslint-disable.test.mjs` · 通过（退出码 0）

````text
ok 1 - 配置工厂默认在两家族接线行内禁用审查
ok 2 - TS 家族源码的未登记行内禁用照报
ok 3 - 未登记行尾禁用被报出且底层违规不悄悄消失
ok 4 - 未登记的下一行禁用逐条报错
ok 5 - 整文件与范围禁用一律报错
ok 6 - 未指定规则 ID 的行内禁用报全禁诊断
ok 7 - 禁用本规则的指令报文件级自禁用诊断
ok 8 - 首字符角落的自禁用进入被压制消息
ok 9 - 试图登记豁免本规则被拒绝
ok 10 - 精确登记的单行豁免真实生效
ok 11 - 登记一次性消耗后重复指令照报
ok 12 - 多规则指令逐规则 ID 登记
ok 13 - 登记按文件绑定不跨文件生效
ok 14 - 非法登记条目在装配时明确拒绝
ok 15 - 过期与残留登记报文件级诊断
ok 16 - 字符串与非指令注释不触发审查
ok 17 - README 说明集中登记与手动接入
````


## 合回后复验

依赖清单和锁文件无变更，无需安装。

- 2026-12-21T01:06:50.738Z · /Users/adichou/Documents/src/atb-eslint-plugin · ae4184f1f2ca38ec762919441487065ed1a9f002 · `node --test --test-name-pattern ^(?:配置工厂默认在两家族接线行内禁用审查|TS 家族源码的未登记行内禁用照报|未登记行尾禁用被报出且底层违规不悄悄消失|未登记的下一行禁用逐条报错|整文件与范围禁用一律报错|未指定规则 ID 的行内禁用报全禁诊断|禁用本规则的指令报文件级自禁用诊断|首字符角落的自禁用进入被压制消息|试图登记豁免本规则被拒绝|精确登记的单行豁免真实生效|登记按文件绑定不跨文件生效|登记一次性消耗后重复指令照报|多规则指令逐规则 ID 登记|非法登记条目在装配时明确拒绝|过期与残留登记报文件级诊断|字符串与非指令注释不触发审查|README 说明集中登记与手动接入)$ scripts/tests/export/no-unregistered-eslint-disable.test.mjs` · 通过（退出码 0）

````text
ok 1 - 配置工厂默认在两家族接线行内禁用审查
ok 2 - TS 家族源码的未登记行内禁用照报
ok 3 - 未登记行尾禁用被报出且底层违规不悄悄消失
ok 4 - 未登记的下一行禁用逐条报错
ok 5 - 整文件与范围禁用一律报错
ok 6 - 未指定规则 ID 的行内禁用报全禁诊断
ok 7 - 禁用本规则的指令报文件级自禁用诊断
ok 8 - 首字符角落的自禁用进入被压制消息
ok 9 - 试图登记豁免本规则被拒绝
ok 10 - 精确登记的单行豁免真实生效
ok 11 - 登记一次性消耗后重复指令照报
ok 12 - 多规则指令逐规则 ID 登记
ok 13 - 登记按文件绑定不跨文件生效
ok 14 - 非法登记条目在装配时明确拒绝
ok 15 - 过期与残留登记报文件级诊断
ok 16 - 字符串与非指令注释不触发审查
ok 17 - README 说明集中登记与手动接入
````


完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/REQ-20261215-002/1797815205081-688b7915`。
