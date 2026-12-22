# REQ-20261222-002 待人工决策答复

## q1

答复：下游补直连调用。规则证据口径不放宽，维持「宁可漏证不虚证」。剩余 5 条（lite-browser-clipboard 的 writeText、readText、t_pendingWrites、t_releaseWrites，lite-browser-events 的 t_reset）由下游 litenvi-node 的 REQ-20261216-002 补直接调用的用例，页面驱动链的既有用例保留不动。本单规则实现按现状收口。

补充说明：AC-05 的「33 条降为 0」在本单合回时无法达成是预期的；待下游补用例后由 REQ-20261216-002 复验并在其 test-report 写明归零结果。

## q2

答复：下游补用例。lite-cmd-swift 的 t_commands 确实缺少用例，由下游 REQ-20261216-002 补一条直接调用的用例。AC-05 不修订。

补充说明：本单不修订验收标准；该条诊断在下游补用例后自然消除。
