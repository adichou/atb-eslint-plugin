# REQ-20261221-002 修正 REQ-20261217-003 的归属与文档：点击后断言规则不覆盖没点击的用例

- 状态：submitted（待人工接受）
- 创建：2026-12-21T15:09:27.738Z
- 关联（同批登记，分属三个仓库）：litenvi-node REQ-20261221-001；agent-team-board REQ-20261221-014、REQ-20261221-015。

## 描述

REQ-20261217-003 登记时被当作「保存按钮点不了却用例全绿」这个问题的修复，实际它解决不了。本单改正它文档里两处不成立的表述。规则 atb/no-unasserted-page-click-in-test 的实现与测试保持不变。

## 背景

agent-team-board 的用例 SC-TR-03 绕过保存按钮直接发 HTTP 请求，按钮坏了两周用例仍全绿（该项目的 BUG-20261217-018）。REQ-20261217-003 新增的规则要求「点击之后必须有断言」，但 SC-TR-03 没有任何点击，规则不触发。

实测把三条相关规则同时挂到 SC-TR-03 原文上，零诊断。原因是：

1. 新规则只检查有点击的用例。
2. atb/no-fake-page-interactions-in-test 的 `directHttp` 只识别全局 `fetch` 和 `XMLHttpRequest`，看不到 `f.environment.http.request('POST', …)` 这种经句柄发出的请求，而且 `banDirectHttp` 选项默认关闭。

## 痛点

- REQ-20261217-003 的规格表与 SPEC-04 写着「直接发写请求归 atb/no-fake-page-interactions-in-test 管」，这个分工实际不成立，读文档的人会以为绕过按钮的写法已经有人拦。
- 验收标准里有一条「修复前红灯」，但没有任何用例或检查验证过它。

## 规格

- SPEC-01 REQ-20261217-003 文档改正：README 规格表与 SPEC-04 中「直接发写请求归 atb/no-fake-page-interactions-in-test 管」改为如实表述——该规则的 `directHttp` 只识别全局 `fetch` 与 `XMLHttpRequest`，且 `banDirectHttp` 默认关闭；「界面用例没有页面请求断言」由本仓库 REQ-20261221-001 的规则拦截。README 验收标准中「修复前红灯」一条改为：本单不交付该用例，SC-TR-03 的修正由 agent-team-board REQ-20261221-014 承接。规则实现、规则测试不变。
- SPEC-02 文档同步：改动记入 CHANGELOG 中英文。

## 界面展示

本单不涉及界面改动：产出是文档改正，没有看板或任何产品页面的布局、控件、交互变化，因此不提供 ui-demo.html 演示。

## 验收标准

- [ ] REQ-20261217-003 的 README 规格表、SPEC-04 与验收标准按 SPEC-01 改正，不再出现「直接发写请求归 no-fake-page-interactions-in-test 管」的表述
- [ ] atb/no-unasserted-page-click-in-test 与 atb/no-fake-page-interactions-in-test 的实现与规则测试保持不变、全绿
- [ ] CHANGELOG 中英文记录；本仓库 npm test 通过
