# REQ-20261222-002 exports 守护遗留三缺口：ESM 默认导入采信、只读成员读取算证据、native-reference 守护名豁免

- 状态：submitted（待人工接受）
- 创建：2026-12-22T08:06:40.408Z

## 描述

下游 litenvi-node REQ-20261216-002 对本仓 dev@7aa63d8 仍有 33 条 no-missing-exports-tests 诊断，对应三处规则缺口（人工已定案均改规则）：(1) 证据文件经 ESM 默认导入后以「门面.方法()」调用不被采信，仅认具名导入与 CJS default（26 条）；(2) 只读成员一律不算证据，lite-process 的 argv/env/pid/platform/version/execPath 无调用形态可满足（6 条）；(3) export 分区内 litenvi-node 的原生对照守护文件 native-reference.test.mjs 被统一命名校验判错名，模块豁免侧已认、命名校验侧未放行（1 条）。

## 验收标准

- [ ] （待补充）
