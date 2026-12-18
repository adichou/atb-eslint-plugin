## 用例统计

统计口径：按 test-cases.md 登记引用逐用例统计（未登记的用例不计入），与检视报告的用例总数同一口径。

- 用例总数：4
- 通过：4
- 失败：0

## 覆盖率

- 本单新增行覆盖：76/76（100.00%）

````text
# start of coverage report
# ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
# file                                             | line % | branch % | funcs % | uncovered lines
# ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
# scripts                                          |        |          |         | 
#  lib                                             |        |          |         | 
#   attributions.mjs                               |  19.11 |   100.00 |    0.00 | 12-17 19-32 35-41 45-49 53-57 64-71 74-91 96-179 191-225
#   config-test-analysis.mjs                       |  15.59 |   100.00 |    0.00 | 21-28 31-40 43-46 49-51 55-186
#   exports-test-analysis.mjs                      |  12.59 |   100.00 |    0.00 | 25-27 30-32 35-45 48-58 61-66 69-71 74-77 81-86 92-137 141-221 224-231 234-239 242-347 353-374 379-385 391-532
#   facade-methods.mjs                             |   5.97 |   100.00 |    0.00 | 7-10 13-24 29-201
#   hook-entries.mjs                               |  15.29 |   100.00 |    0.00 | 7-10 13-17 20-42 46-85
#   module-access.mjs                              |   7.89 |   100.00 |    0.00 | 10-12 14-16 19-28 31-41 43-48 52-228
#   naming-conventions.mjs                         |  53.13 |   100.00 |    0.00 | 17-26 33-34 41-46 49-51 55-57 61-62 66-68 71-75 80-81 85-86 90-91 100-108 113-114 120-128
#   readonly-observations.mjs                      |  11.73 |   100.00 |    0.00 | 12-13 22-23 30-46 57-58 62-324
#   test-case-lifecycle.mjs                        |  21.67 |   100.00 |    0.00 | 11-27 30-34 49-120
#   test-case-scopes.mjs                           |  15.22 |   100.00 |    0.00 | 5-12 16-46
#   test-entry-analysis.mjs                        |   6.89 |   100.00 |    0.00 | 24-25 28-30 33-36 39-43 47-54 57-70 74-93 97-104 108-111 115-668
#   test-module-exceptions.mjs                     |  60.47 |   100.00 |    0.00 | 24-27 31-43
#   test-page-analysis.mjs                         |   6.45 |   100.00 |    0.00 | 5-62
#   test-quality-analysis.mjs                      |  11.52 |   100.00 |    0.00 | 11-12 16-37 41-165 169-184 188-191
#   test-rule-context.mjs                          |  30.43 |   100.00 |    0.00 | 10-32 36-41 45-47 51-61 65-69
#  plugin.mjs                                      | 100.00 |   100.00 |  100.00 | 
#  rules                                           |        |          |         | 
#   no-blacklist-module-imports.mjs                |  20.44 |   100.00 |    0.00 | 14-19 22-47 50-97 99-102 104-113 130-179
#   no-business-imports-in-lib.mjs                 |  11.59 |   100.00 |    0.00 | 12-19 22-34 47-231
#   no-business-replacement-in-test.mjs            |  25.64 |   100.00 |    0.00 | 9-37
#   no-custom-timers-in-test.mjs                   |   8.68 |   100.00 |    0.00 | 20-240
#   no-direct-page-clock-in-test.mjs               |  39.34 |   100.00 |    0.00 | 12-24 27-30 40-59
#   no-external-reference-in-page-evaluate.mjs     |  29.59 |   100.00 |    0.00 | 28-96
#   no-fake-page-interactions-in-test.mjs          |  26.79 |   100.00 |    0.00 | 14-54
#   no-fixed-sleep-in-test.mjs                     |  27.16 |   100.00 |    0.00 | 21-79
#   no-import-cycles.mjs                           |  29.55 |   100.00 |    0.00 | 25-86
#   no-invalid-test-assertions.mjs                 |  34.15 |   100.00 |    0.00 | 13-39
#   no-invalid-test-definition.mjs                 |  27.45 |   100.00 |    0.00 | 13-49
#   no-loose-dependency-specs.mjs                  |  49.18 |   100.00 |    0.00 | 24-50 55-58
#   no-missing-bin-tests.mjs                       |  38.00 |   100.00 |    0.00 | 30-38 42-62 65-67 89-148
#   no-missing-config-tests.mjs                    |  43.70 |   100.00 |    0.00 | 29-37 60-117
#   no-missing-exports-tests.mjs                   |  45.54 |   100.00 |    0.00 | 45-99
#   no-missing-test-comment.mjs                    |  45.00 |   100.00 |    0.00 | 8-18
#   no-observation-data-write-in-test.mjs          |  83.33 |   100.00 |    0.00 | 9-10
#   no-out-of-level-access.mjs                     |   8.63 |   100.00 |    0.00 | 12-17 46-473
#   no-silent-catch.mjs                            |  23.08 |   100.00 |    0.00 | 20-89
#   no-skip-test-exectution.mjs                    |  40.91 |   100.00 |    0.00 | 8-20
#   no-test-case-imports-in-test.mjs               |  38.71 |   100.00 |    0.00 | 11-29
#   no-unawaited-test-operations.mjs               |  50.00 |   100.00 |    0.00 | 12-24
#   no-uncleanup-injection-in-test.mjs             |  54.55 |   100.00 |    0.00 | 11-20
#   no-undeclared-dependencies-imports.mjs         |  35.16 |   100.00 |    0.00 | 44-126
#   no-undeclared-entry-in-test.mjs                |  31.52 |   100.00 |    0.00 | 13-16 19-25 68-182
#   no-unmocked-litenvi-in-test.mjs                |  92.50 |   100.00 |    0.00 | 36-38
#   no-unregistered-browser-global-export.mjs      |  21.31 |   100.00 |    0.00 | 34-39 42-45 48-52 55-61 86-303
#   no-unreset-onRun-hooks-in-test.mjs             |  22.92 |   100.00 |    0.00 | 10-46
#   no-unrestored-process-state-in-test.mjs        |  29.41 |   100.00 |    0.00 | 9-32
#   no-unused-exports.mjs                          |  25.62 |   100.00 |    0.00 | 23-31 36-43 46-51 54-97 118-201
#   no-unused-file-private-codes.mjs               |  36.92 |   100.00 |    0.00 | 23-63
#   no-unused-imports.mjs                          |  48.72 |   100.00 |    0.00 | 18-37
#   no-unused-runtime-dependencies-in-package.mjs  |  43.88 |   100.00 |    0.00 | 25-33 37-49 52-69 82-96
#   no-wrong-access-level.mjs                      |  10.81 |   100.00 |    0.00 | 41-400 405-407
#   no-wrong-exports-in-package.mjs                |  34.41 |   100.00 |    0.00 | 11-31 52-91
#  tests                                           |        |          |         | 
#   config                                         |        |          |         | 
#    package.test.mjs                              | 100.00 |    94.44 |  100.00 | 
# ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
# all files                                        |  23.36 |    98.55 |    5.33 | 
# ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
# end of coverage report
````

## 标准错误输出

````text
(node:52096) ExperimentalWarning: glob is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

````
