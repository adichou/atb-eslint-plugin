## 用例统计

统计口径：按 test-cases.md 登记引用逐用例统计（未登记的用例不计入），与检视报告的用例总数同一口径。

- 用例总数：42
- 通过：42
- 失败：0

无法解析的登记引用：`scripts/tests/export/no-undeclared-env-vars-create-tests.mjs` 的 testNoUndeclaredEnvVarsCreateReturnsVisitor（未找到文件：scripts/tests/export/no-undeclared-env-vars-create-tests.mjs）——不计入用例统计。

## 覆盖率

- 本单新增行覆盖：1013/1017（99.61%）

````text
# file               | uncovered lines
#                    | ---------------
# scripts/config.mjs | 158-161


# start of coverage report
# ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
# file                                                          | line % | branch % | funcs % | uncovered lines
# ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
# scripts                                                       |        |          |         | 
#  config.mjs                                                   |  98.25 |    79.55 |  100.00 | 107-108 158-162
#  lib                                                          |        |          |         | 
#   attributions.mjs                                            |  80.89 |    61.90 |  100.00 | 104-105 117-118 124-127 131-134 141-161 170-172 175-176 178 208-211
#   config-test-analysis.mjs                                    |  81.72 |    59.83 |   61.29 | 33 35-39 43-46 69-72 128-131 134-135 137 141-147 173-178
#   exports-test-analysis.mjs                                   |  62.78 |    57.06 |   77.78 | 30-32 51-57 74-77 98-125 128-131 154-156 161-167 177-179 191-203 211-212 214-218 230 234-239 254-276 290 293-303 316-317 327 338-343 362-364 399-411 415-436 440-450 461-469 496 498-500 503-505 507-509
#   facade-methods.mjs                                          |  44.28 |    50.91 |   39.29 | 13-24 48-51 53-54 57-63 73-74 79-81 87-91 94-105 111 113-119 123-132 144-147 149-158 160-174 178-195
#   hook-entries.mjs                                            |  20.00 |    40.00 |   16.67 | 7-10 13-17 20-42 48 50-84
#   module-access.mjs                                           |  59.65 |    54.81 |   59.26 | 21 23-27 33-40 62-84 95-108 110-130 132-134 136 150-153 155-156 179-183 190-192 218-219
#   naming-conventions.mjs                                      |  87.50 |    71.88 |   85.00 | 17-26 41-46
#   readonly-observations.mjs                                   |  55.56 |    54.29 |   56.67 | 12-13 32-33 39-40 43-44 57-58 77 79 81-82 84-89 94-111 114-116 143-165 168-178 180-193 195 213-215 237-247 249-252 254-257 259-261 264-269 288-291 293-298 300-305 313-319
#   references.mjs                                              | 100.00 |   100.00 |  100.00 | 
#   test-case-lifecycle.mjs                                     |  68.33 |    50.98 |   45.00 | 30-34 62-63 65 68-69 71-82 87 92 97-101 107-110 112-116
#   test-case-scopes.mjs                                        |  93.48 |    83.87 |   61.54 | 24-26
#   test-entry-analysis.mjs                                     |  63.62 |    51.22 |   54.41 | 24-25 62-68 77 91-92 108-111 130-135 163-166 176-187 211-213 235-243 256-261 270-271 275-301 324-326 338-339 343-345 349-354 356-359 361-363 365-368 370-374 376-378 380-382 385-391 398-400 405-416 420-423 425-428 434-440 443-444 450 458-460 487-494 496-498 506-520 529-530 543-546 552-556 559-567 571-582 589-591 593-598 600-604 609-610 613-614 650-652
#   test-module-exceptions.mjs                                  |  95.35 |    62.50 |   66.67 | 41-42
#   test-page-analysis.mjs                                      |  74.19 |    56.41 |   66.67 | 18-22 26-34 53-54
#   test-quality-analysis.mjs                                   |  63.87 |    56.93 |   83.33 | 21-23 27-28 30-32 45-54 74-79 88-90 118-120 126-129 131 134 136 139-162 172-173 177-182
#   test-rule-context.mjs                                       |  68.12 |    70.83 |   72.73 | 16-23 45-47 51-61
#  plugin.mjs                                                   | 100.00 |   100.00 |  100.00 | 
#  rules                                                        |        |          |         | 
#   no-blacklist-module-imports.mjs                             |  80.65 |    54.02 |   78.95 | 23 36-37 39-51 71-73 88-90 95-97 151-156 158-159 180-182
#   no-business-imports-in-lib.mjs                              |  44.52 |    48.05 |   48.15 | 14-18 22-34 64-70 74-102 106-116 127 130-138 140-174 176 183-186 188-203 213 218-235 244-250 253 265-268
#   no-business-replacement-in-test.mjs                         |  69.23 |    53.85 |   33.33 | 13-16 19-22 32-35
#   no-custom-timers-in-test.mjs                                |  54.55 |    54.93 |   45.71 | 26-33 37-49 55-57 59-62 65 67 72-76 83-92 98-100 112-114 117-121 127-151 155-163 173-176 201-202 205-211 220-222 228-230 238
#   no-direct-page-clock-in-test.mjs                            |  70.49 |    65.00 |   30.00 | 15-19 27-30 47-50 52-53 55-57
#   no-external-reference-in-page-evaluate.mjs                  |  47.96 |    60.00 |   25.00 | 34-36 39-40 43-44 51-94
#   no-fake-page-interactions-in-test.mjs                       |  55.36 |    41.67 |   28.57 | 21-32 34-37 41-43 45-48 51-52
#   no-fixed-sleep-in-test.mjs                                  |  76.19 |    65.00 |   83.33 | 32-34 37 65-80
#   no-import-cycles.mjs                                        |  97.73 |    56.41 |   64.29 | 83-84
#   no-invalid-test-assertions.mjs                              |  77.27 |    34.78 |   75.00 | 23-32
#   no-invalid-test-definition.mjs                              |  86.27 |    62.50 |  100.00 | 20-26
#   no-loose-dependency-specs.mjs                               |  93.44 |    85.00 |  100.00 | 29-30 36-37
#   no-missing-bin-tests.mjs                                    |  65.58 |    47.37 |   42.86 | 31-39 43-63 66-68 104-105 113-115 134-146 148-149
#   no-missing-config-tests.mjs                                 |  91.60 |    62.96 |   90.00 | 70-71 76-77 100-105
#   no-missing-exports-tests.mjs                                |  86.14 |    52.38 |  100.00 | 55-56 61-62 72-74 78-80 83-84 91-92
#   no-missing-test-comment.mjs                                 |  94.87 |    71.43 |   83.33 | 15-16
#   no-observation-data-write-in-test.mjs                       | 100.00 |   100.00 |   66.67 | 
#   no-out-of-level-access.mjs                                  |  60.54 |    65.31 |   76.47 | 63-64 87-89 92-95 98-100 103-108 125 131 140 142 155-173 189-192 200-202 242-258 263-278 281-292 333-358 364-370 372-385 389 403-405 423-467
#   no-silent-catch.mjs                                         |  72.53 |    55.56 |   75.00 | 26-31 36-40 51-60 67-70
#   no-skip-test-exectution.mjs                                 |  72.73 |    80.00 |  100.00 | 14-19
#   no-test-case-imports-in-test.mjs                            | 100.00 |    54.55 |   57.14 | 
#   no-unasserted-page-click-in-test.mjs                        |  57.94 |    60.00 |   40.00 | 30-37 42-53 58-66 71-79 97-103
#   no-unawaited-test-operations.mjs                            | 100.00 |    47.06 |  100.00 | 
#   no-uncleanup-injection-in-test.mjs                          | 100.00 |    61.54 |   75.00 | 
#   no-undeclared-dependencies-imports.mjs                      |  94.53 |    79.07 |   80.00 | 77-78 111 114 122-124
#   no-undeclared-entry-in-test.mjs                             |  72.34 |    43.64 |   29.41 | 20-26 93-94 109-119 150-178 181-183
#   no-unmocked-litenvi-in-test.mjs                             | 100.00 |    83.33 |  100.00 | 
#   no-unregistered-browser-global-export.mjs                   |  41.64 |    16.67 |    6.25 | 34-39 42-45 48-52 55-61 89-90 95-106 128-142 148-154 161-205 211-218 223 227-239 243 247-287 291-301
#   no-unregistered-env-values.mjs                              |  29.12 |   100.00 |    0.00 | 27-29 34-38 60-180
#   no-unregistered-eslint-disable.mjs                          |  48.44 |    30.00 |   33.33 | 37-53 80-101 115-119 121-125 130-138 145-177 181-188
#   no-unreset-onRun-hooks-in-test.mjs                          |  64.58 |    58.33 |   57.14 | 16-24 30-31 33 38-42
#   no-unrestored-process-state-in-test.mjs                     |  73.53 |    87.50 |   57.14 | 15-18 23-27
#   no-unused-exports.mjs                                       |  87.68 |    81.43 |   76.47 | 128-129 159-161 171-189 195
#   no-unused-file-private-codes.mjs                            |  84.62 |    69.57 |   85.71 | 28-30 52 55-60
#   no-unused-imports.mjs                                       |  94.87 |    70.00 |  100.00 | 34-35
#   no-unused-runtime-dependencies-in-package.mjs               |  96.94 |    74.29 |  100.00 | 45-47
#   no-wrong-access-level.mjs                                   |  61.31 |    58.27 |   58.82 | 52-53 61 69-70 76 103-110 114-133 136-137 141-149 152-161 175-177 187-197 210-212 214-215 217-220 227-239 249-251 268-272 276-282 286-289 295 298-309 322-326 339-346 358-359 368-370 376-387 390-395
#   no-wrong-exports-in-package.mjs                             |  80.65 |    46.43 |   87.50 | 21-24 63-64 73-84
#  tests                                                        |        |          |         | 
#   export                                                      |        |          |         | 
#    config.test.mjs                                            | 100.00 |    95.30 |   98.04 | 
#    no-blacklist-module-imports-create-tests.mjs               | 100.00 |   100.00 |   28.57 | 
#    no-business-imports-in-lib-create-tests.mjs                | 100.00 |   100.00 |   14.29 | 
#    no-business-replacement-in-test-create-tests.mjs           | 100.00 |   100.00 |   14.29 | 
#    no-custom-timers-in-test-create-tests.mjs                  | 100.00 |   100.00 |   14.29 | 
#    no-direct-page-clock-in-test-create-tests.mjs              | 100.00 |   100.00 |   14.29 | 
#    no-external-reference-in-page-evaluate-create-tests.mjs    | 100.00 |   100.00 |   14.29 | 
#    no-fake-page-interactions-in-test-create-tests.mjs         | 100.00 |   100.00 |   28.57 | 
#    no-fixed-sleep-in-test-create-tests.mjs                    | 100.00 |   100.00 |   28.57 | 
#    no-import-cycles-create-tests.mjs                          | 100.00 |   100.00 |   28.57 | 
#    no-invalid-test-assertions-create-tests.mjs                | 100.00 |   100.00 |   28.57 | 
#    no-invalid-test-definition-create-tests.mjs                | 100.00 |   100.00 |   28.57 | 
#    no-loose-dependency-specs-create-tests.mjs                 | 100.00 |   100.00 |   28.57 | 
#    no-missing-bin-tests-create-tests.mjs                      | 100.00 |   100.00 |   28.57 | 
#    no-missing-config-tests-create-tests.mjs                   | 100.00 |   100.00 |   28.57 | 
#    no-missing-exports-tests-create-tests.mjs                  | 100.00 |   100.00 |   28.57 | 
#    no-missing-test-comment-create-tests.mjs                   | 100.00 |   100.00 |   28.57 | 
#    no-observation-data-write-in-test-create-tests.mjs         | 100.00 |   100.00 |   14.29 | 
#    no-out-of-level-access-create-tests.mjs                    | 100.00 |   100.00 |   28.57 | 
#    no-silent-catch-create-tests.mjs                           | 100.00 |   100.00 |   28.57 | 
#    no-skip-test-exectution-create-tests.mjs                   | 100.00 |   100.00 |   28.57 | 
#    no-test-case-imports-in-test-create-tests.mjs              | 100.00 |   100.00 |   14.29 | 
#    no-unasserted-page-click-in-test-create-tests.mjs          | 100.00 |   100.00 |   28.57 | 
#    no-unawaited-test-operations-create-tests.mjs              | 100.00 |   100.00 |   28.57 | 
#    no-uncleanup-injection-in-test-create-tests.mjs            | 100.00 |   100.00 |   28.57 | 
#    no-undeclared-dependencies-imports-create-tests.mjs        | 100.00 |   100.00 |   28.57 | 
#    no-undeclared-entry-in-test-create-tests.mjs               | 100.00 |   100.00 |   14.29 | 
#    no-unmocked-litenvi-in-test-create-tests.mjs               | 100.00 |   100.00 |   14.29 | 
#    no-unregistered-browser-global-export-create-tests.mjs     | 100.00 |   100.00 |   14.29 | 
#    no-unregistered-eslint-disable-create-tests.mjs            | 100.00 |   100.00 |   28.57 | 
#    no-unreset-onRun-hooks-in-test-create-tests.mjs            | 100.00 |   100.00 |   14.29 | 
#    no-unrestored-process-state-in-test-create-tests.mjs       | 100.00 |   100.00 |   14.29 | 
#    no-unused-exports-create-tests.mjs                         | 100.00 |   100.00 |   42.86 | 
#    no-unused-file-private-codes-create-tests.mjs              | 100.00 |   100.00 |   28.57 | 
#    no-unused-imports-create-tests.mjs                         | 100.00 |   100.00 |   28.57 | 
#    no-unused-runtime-dependencies-in-package-create-tests.mjs | 100.00 |   100.00 |   28.57 | 
#    no-wrong-access-level-create-tests.mjs                     | 100.00 |   100.00 |   28.57 | 
#    no-wrong-exports-in-package-create-tests.mjs               | 100.00 |   100.00 |   28.57 | 
#   lint-fixture.mjs                                            |  88.46 |    75.00 |  100.00 | 23-25
#   rule-groups.mjs                                             |  67.50 |   100.00 |   66.67 | 28-40
# ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
# all files                                                     |  74.67 |    61.84 |   56.37 | 
# ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
# end of coverage report
````

## 标准错误输出

````text
(node:51365) ExperimentalWarning: glob is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

````
