# 测试报告 — REQ-20261216-001 在 createConfig 中统一启用 bin 与 exports 测试覆盖检查

- 时间：2026-12-21T01:33:18.395Z
- 执行者：atb-eslint-plugin-worker-1
- 测试框架：node:test

## 开发自测

- 工作区：/Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001
- 上报时工作区 HEAD：fa714ce5ab62dd6523887dc061a24f18dd52d2b1

合并冲突解决与复验通过：停放合并唯一冲突 scripts/config.mjs 按保留双方解决（bin 接线取 dev 侧含 referencesDir 形态，exports 接线保留），合并提交 8d7e1f6 终结；合并树 lint 复验补齐 dev 新合入条目带来的差距——36 个迁移用例注释补四要素标注（REQ-20261215-005 新要求，只补注释不改断言）、为 REQ-20261215-002 新规则 no-unregistered-eslint-disable 补 create 覆盖（SC-04-37）；SC-05 bin 接线断言随合并后现状更新，护栏意图不变。首次上报被已确认用例保护拦下（并发条目又推进了 dev），再次合并最新 dev（5def8b9，零冲突）补齐 REQ-20261216-002/REQ-20261217-003 带入的用例与新规则接线，并为新规则 no-unasserted-page-click-in-test 补 create 覆盖（SC-04-38），用例统计 42→44。终态：npm run lint 0 错误 0 警告；config.test.mjs 61 例、38 个迁移覆盖用例、config 家族邻近 76 例、覆盖守护与规则分类及新合入条目自身用例 159 例全部通过。根文档（README/FEATURES/GUIDE/CHANGELOG 中英文）已在工作分支提交并加 atb:root-docs 登记标记，随收口 doc 组进 dev

## 明细

（过程证据口径：「npm test」全量退出码 0 即为本单证据；覆盖率不在此自报，统一以
「npm run test:coverage」（node --test --experimental-test-coverage）内置报告与
「代码检视」页的实测报告为准，仅作报告不设套件内自证门槛；过程输出仅留存本地临时目录调试）

<!-- atb-closeout-verification -->

## 合回前验证

- 2026-12-21T01:34:47.422Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `npm run lint` · 通过（退出码 0）
- 2026-12-21T01:35:02.130Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:invalid：缺省接线真实报告无覆盖的公开方法|invalid：缺省接线结构形态|invalid：工厂入参透传结构形态|invalid：自定义清单与分区生效且缺省分区不算|invalid：exports 接线与既有 bin 接线共存)$ scripts/tests/export/config.test.mjs` · 通过（退出码 0）

````text
ok 1 - invalid：缺省接线真实报告无覆盖的公开方法
ok 2 - invalid：缺省接线结构形态
ok 3 - invalid：工厂入参透传结构形态
ok 4 - invalid：自定义清单与分区生效且缺省分区不算
ok 5 - invalid：exports 接线与既有 bin 接线共存
````

- 2026-12-21T01:35:03.064Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-blacklist-module-imports 的 create 装配返回访客对象)$ scripts/tests/export/no-blacklist-module-imports-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-blacklist-module-imports 的 create 装配返回访客对象
````

- 2026-12-21T01:35:03.275Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-business-imports-in-lib 的 create 装配返回访客对象)$ scripts/tests/export/no-business-imports-in-lib-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-business-imports-in-lib 的 create 装配返回访客对象
````

- 2026-12-21T01:35:03.473Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-business-replacement-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-business-replacement-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-business-replacement-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:03.684Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-custom-timers-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-custom-timers-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-custom-timers-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:03.878Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-direct-page-clock-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-direct-page-clock-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-direct-page-clock-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:04.095Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-external-reference-in-page-evaluate 的 create 装配返回访客对象)$ scripts/tests/export/no-external-reference-in-page-evaluate-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-external-reference-in-page-evaluate 的 create 装配返回访客对象
````

- 2026-12-21T01:35:04.288Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-fake-page-interactions-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-fake-page-interactions-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-fake-page-interactions-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:04.473Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-fixed-sleep-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-fixed-sleep-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-fixed-sleep-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:04.685Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-import-cycles 的 create 装配返回访客对象)$ scripts/tests/export/no-import-cycles-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-import-cycles 的 create 装配返回访客对象
````

- 2026-12-21T01:35:04.900Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-invalid-test-assertions 的 create 装配返回访客对象)$ scripts/tests/export/no-invalid-test-assertions-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-invalid-test-assertions 的 create 装配返回访客对象
````

- 2026-12-21T01:35:05.115Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-invalid-test-definition 的 create 装配返回访客对象)$ scripts/tests/export/no-invalid-test-definition-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-invalid-test-definition 的 create 装配返回访客对象
````

- 2026-12-21T01:35:05.350Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-loose-dependency-specs 的 create 装配返回访客对象)$ scripts/tests/export/no-loose-dependency-specs-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-loose-dependency-specs 的 create 装配返回访客对象
````

- 2026-12-21T01:35:05.543Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-missing-bin-tests 的 create 装配返回访客对象)$ scripts/tests/export/no-missing-bin-tests-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-missing-bin-tests 的 create 装配返回访客对象
````

- 2026-12-21T01:35:05.740Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-missing-config-tests 的 create 装配返回访客对象)$ scripts/tests/export/no-missing-config-tests-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-missing-config-tests 的 create 装配返回访客对象
````

- 2026-12-21T01:35:05.940Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-missing-exports-tests 的 create 装配返回访客对象)$ scripts/tests/export/no-missing-exports-tests-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-missing-exports-tests 的 create 装配返回访客对象
````

- 2026-12-21T01:35:06.176Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-missing-test-comment 的 create 装配返回访客对象)$ scripts/tests/export/no-missing-test-comment-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-missing-test-comment 的 create 装配返回访客对象
````

- 2026-12-21T01:35:06.413Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-observation-data-write-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-observation-data-write-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-observation-data-write-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:06.586Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-out-of-level-access 的 create 装配返回访客对象)$ scripts/tests/export/no-out-of-level-access-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-out-of-level-access 的 create 装配返回访客对象
````

- 2026-12-21T01:35:06.749Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-silent-catch 的 create 装配返回访客对象)$ scripts/tests/export/no-silent-catch-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-silent-catch 的 create 装配返回访客对象
````

- 2026-12-21T01:35:06.928Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-skip-test-exectution 的 create 装配返回访客对象)$ scripts/tests/export/no-skip-test-exectution-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-skip-test-exectution 的 create 装配返回访客对象
````

- 2026-12-21T01:35:07.084Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-test-case-imports-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-test-case-imports-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-test-case-imports-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:07.242Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-unawaited-test-operations 的 create 装配返回访客对象)$ scripts/tests/export/no-unawaited-test-operations-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unawaited-test-operations 的 create 装配返回访客对象
````

- 2026-12-21T01:35:07.387Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-uncleanup-injection-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-uncleanup-injection-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-uncleanup-injection-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:07.591Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-undeclared-dependencies-imports 的 create 装配返回访客对象)$ scripts/tests/export/no-undeclared-dependencies-imports-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-undeclared-dependencies-imports 的 create 装配返回访客对象
````

- 2026-12-21T01:35:07.797Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-undeclared-entry-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-undeclared-entry-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-undeclared-entry-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:07.951Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-unmocked-litenvi-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-unmocked-litenvi-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unmocked-litenvi-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:08.139Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-unregistered-browser-global-export 的 create 装配返回访客对象)$ scripts/tests/export/no-unregistered-browser-global-export-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unregistered-browser-global-export 的 create 装配返回访客对象
````

- 2026-12-21T01:35:08.284Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-unreset-onRun-hooks-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-unreset-onRun-hooks-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unreset-onRun-hooks-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:08.448Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-unrestored-process-state-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-unrestored-process-state-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unrestored-process-state-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:08.622Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-unused-exports 的 create 装配返回访客对象)$ scripts/tests/export/no-unused-exports-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unused-exports 的 create 装配返回访客对象
````

- 2026-12-21T01:35:08.839Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-unused-file-private-codes 的 create 装配返回访客对象)$ scripts/tests/export/no-unused-file-private-codes-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unused-file-private-codes 的 create 装配返回访客对象
````

- 2026-12-21T01:35:08.995Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-unused-imports 的 create 装配返回访客对象)$ scripts/tests/export/no-unused-imports-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unused-imports 的 create 装配返回访客对象
````

- 2026-12-21T01:35:09.105Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-unused-runtime-dependencies-in-package 的 create 装配返回访客对象)$ scripts/tests/export/no-unused-runtime-dependencies-in-package-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unused-runtime-dependencies-in-package 的 create 装配返回访客对象
````

- 2026-12-21T01:35:09.289Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-wrong-access-level 的 create 装配返回访客对象)$ scripts/tests/export/no-wrong-access-level-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-wrong-access-level 的 create 装配返回访客对象
````

- 2026-12-21T01:35:09.517Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-wrong-exports-in-package 的 create 装配返回访客对象)$ scripts/tests/export/no-wrong-exports-in-package-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-wrong-exports-in-package 的 create 装配返回访客对象
````

- 2026-12-21T01:35:09.710Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-undeclared-env-vars 的 create 装配返回访客对象)$ scripts/tests/export/no-undeclared-env-vars-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-undeclared-env-vars 的 create 装配返回访客对象
````

- 2026-12-21T01:35:09.893Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-unregistered-eslint-disable 的 create 装配返回访客对象)$ scripts/tests/export/no-unregistered-eslint-disable-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unregistered-eslint-disable 的 create 装配返回访客对象
````

- 2026-12-21T01:35:10.085Z · /Users/adichou/Documents/src/atb-eslint-plugin-worktrees/REQ-20261216-001 · fa714ce5ab62dd6523887dc061a24f18dd52d2b1 · `node --test --test-name-pattern ^(?:no-unasserted-page-click-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-unasserted-page-click-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unasserted-page-click-in-test 的 create 装配返回访客对象
````


## 合回后复验

依赖清单和锁文件无变更，无需安装。

- 2026-12-21T01:35:11.141Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:invalid：缺省接线真实报告无覆盖的公开方法|invalid：缺省接线结构形态|invalid：工厂入参透传结构形态|invalid：自定义清单与分区生效且缺省分区不算|invalid：exports 接线与既有 bin 接线共存)$ scripts/tests/export/config.test.mjs` · 通过（退出码 0）

````text
ok 1 - invalid：缺省接线真实报告无覆盖的公开方法
ok 2 - invalid：缺省接线结构形态
ok 3 - invalid：工厂入参透传结构形态
ok 4 - invalid：自定义清单与分区生效且缺省分区不算
ok 5 - invalid：exports 接线与既有 bin 接线共存
````

- 2026-12-21T01:35:12.479Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-blacklist-module-imports 的 create 装配返回访客对象)$ scripts/tests/export/no-blacklist-module-imports-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-blacklist-module-imports 的 create 装配返回访客对象
````

- 2026-12-21T01:35:12.683Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-business-imports-in-lib 的 create 装配返回访客对象)$ scripts/tests/export/no-business-imports-in-lib-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-business-imports-in-lib 的 create 装配返回访客对象
````

- 2026-12-21T01:35:12.874Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-business-replacement-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-business-replacement-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-business-replacement-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:13.053Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-custom-timers-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-custom-timers-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-custom-timers-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:13.232Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-direct-page-clock-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-direct-page-clock-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-direct-page-clock-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:13.417Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-external-reference-in-page-evaluate 的 create 装配返回访客对象)$ scripts/tests/export/no-external-reference-in-page-evaluate-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-external-reference-in-page-evaluate 的 create 装配返回访客对象
````

- 2026-12-21T01:35:13.673Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-fake-page-interactions-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-fake-page-interactions-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-fake-page-interactions-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:13.851Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-fixed-sleep-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-fixed-sleep-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-fixed-sleep-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:14.053Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-import-cycles 的 create 装配返回访客对象)$ scripts/tests/export/no-import-cycles-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-import-cycles 的 create 装配返回访客对象
````

- 2026-12-21T01:35:14.258Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-invalid-test-assertions 的 create 装配返回访客对象)$ scripts/tests/export/no-invalid-test-assertions-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-invalid-test-assertions 的 create 装配返回访客对象
````

- 2026-12-21T01:35:14.457Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-invalid-test-definition 的 create 装配返回访客对象)$ scripts/tests/export/no-invalid-test-definition-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-invalid-test-definition 的 create 装配返回访客对象
````

- 2026-12-21T01:35:14.655Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-loose-dependency-specs 的 create 装配返回访客对象)$ scripts/tests/export/no-loose-dependency-specs-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-loose-dependency-specs 的 create 装配返回访客对象
````

- 2026-12-21T01:35:14.855Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-missing-bin-tests 的 create 装配返回访客对象)$ scripts/tests/export/no-missing-bin-tests-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-missing-bin-tests 的 create 装配返回访客对象
````

- 2026-12-21T01:35:15.091Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-missing-config-tests 的 create 装配返回访客对象)$ scripts/tests/export/no-missing-config-tests-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-missing-config-tests 的 create 装配返回访客对象
````

- 2026-12-21T01:35:15.271Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-missing-exports-tests 的 create 装配返回访客对象)$ scripts/tests/export/no-missing-exports-tests-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-missing-exports-tests 的 create 装配返回访客对象
````

- 2026-12-21T01:35:15.475Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-missing-test-comment 的 create 装配返回访客对象)$ scripts/tests/export/no-missing-test-comment-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-missing-test-comment 的 create 装配返回访客对象
````

- 2026-12-21T01:35:15.671Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-observation-data-write-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-observation-data-write-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-observation-data-write-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:15.874Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-out-of-level-access 的 create 装配返回访客对象)$ scripts/tests/export/no-out-of-level-access-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-out-of-level-access 的 create 装配返回访客对象
````

- 2026-12-21T01:35:16.109Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-silent-catch 的 create 装配返回访客对象)$ scripts/tests/export/no-silent-catch-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-silent-catch 的 create 装配返回访客对象
````

- 2026-12-21T01:35:16.302Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-skip-test-exectution 的 create 装配返回访客对象)$ scripts/tests/export/no-skip-test-exectution-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-skip-test-exectution 的 create 装配返回访客对象
````

- 2026-12-21T01:35:16.497Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-test-case-imports-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-test-case-imports-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-test-case-imports-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:16.688Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-unawaited-test-operations 的 create 装配返回访客对象)$ scripts/tests/export/no-unawaited-test-operations-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unawaited-test-operations 的 create 装配返回访客对象
````

- 2026-12-21T01:35:16.912Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-uncleanup-injection-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-uncleanup-injection-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-uncleanup-injection-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:17.123Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-undeclared-dependencies-imports 的 create 装配返回访客对象)$ scripts/tests/export/no-undeclared-dependencies-imports-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-undeclared-dependencies-imports 的 create 装配返回访客对象
````

- 2026-12-21T01:35:17.340Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-undeclared-entry-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-undeclared-entry-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-undeclared-entry-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:17.545Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-unmocked-litenvi-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-unmocked-litenvi-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unmocked-litenvi-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:17.780Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-unregistered-browser-global-export 的 create 装配返回访客对象)$ scripts/tests/export/no-unregistered-browser-global-export-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unregistered-browser-global-export 的 create 装配返回访客对象
````

- 2026-12-21T01:35:18.005Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-unreset-onRun-hooks-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-unreset-onRun-hooks-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unreset-onRun-hooks-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:18.206Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-unrestored-process-state-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-unrestored-process-state-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unrestored-process-state-in-test 的 create 装配返回访客对象
````

- 2026-12-21T01:35:18.377Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-unused-exports 的 create 装配返回访客对象)$ scripts/tests/export/no-unused-exports-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unused-exports 的 create 装配返回访客对象
````

- 2026-12-21T01:35:18.614Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-unused-file-private-codes 的 create 装配返回访客对象)$ scripts/tests/export/no-unused-file-private-codes-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unused-file-private-codes 的 create 装配返回访客对象
````

- 2026-12-21T01:35:18.804Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-unused-imports 的 create 装配返回访客对象)$ scripts/tests/export/no-unused-imports-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unused-imports 的 create 装配返回访客对象
````

- 2026-12-21T01:35:18.995Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-unused-runtime-dependencies-in-package 的 create 装配返回访客对象)$ scripts/tests/export/no-unused-runtime-dependencies-in-package-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unused-runtime-dependencies-in-package 的 create 装配返回访客对象
````

- 2026-12-21T01:35:19.175Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-wrong-access-level 的 create 装配返回访客对象)$ scripts/tests/export/no-wrong-access-level-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-wrong-access-level 的 create 装配返回访客对象
````

- 2026-12-21T01:35:19.386Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-wrong-exports-in-package 的 create 装配返回访客对象)$ scripts/tests/export/no-wrong-exports-in-package-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-wrong-exports-in-package 的 create 装配返回访客对象
````

- 2026-12-21T01:35:19.587Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-undeclared-env-vars 的 create 装配返回访客对象)$ scripts/tests/export/no-undeclared-env-vars-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-undeclared-env-vars 的 create 装配返回访客对象
````

- 2026-12-21T01:35:19.787Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-unregistered-eslint-disable 的 create 装配返回访客对象)$ scripts/tests/export/no-unregistered-eslint-disable-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unregistered-eslint-disable 的 create 装配返回访客对象
````

- 2026-12-21T01:35:19.977Z · /Users/adichou/Documents/src/atb-eslint-plugin · 235b6849396a34b1e5fa50777ada3800c84353e2 · `node --test --test-name-pattern ^(?:no-unasserted-page-click-in-test 的 create 装配返回访客对象)$ scripts/tests/export/no-unasserted-page-click-in-test-create-tests.mjs` · 通过（退出码 0）

````text
ok 1 - no-unasserted-page-click-in-test 的 create 装配返回访客对象
````


完整命令和日志保存在 `/Users/adichou/Documents/src/atb-eslint-plugin/agent-team-board/runtime/commits/verification/REQ-20261216-001/1797816887296-6732cb07`。
