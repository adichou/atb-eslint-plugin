# REQ-20261218-001 no-business-imports-in-lib：动态加载目标落在 lib 目录内时不报 unresolvedTarget

- 状态：submitted（待人工接受）
- 创建：2026-12-18T01:27:56.588Z

## 描述

## 背景
agent-team-board 在 scripts/lib/stack-support/load-stack-support.mjs 里按运行时传入的目录加载栈文件（createRequire 以 lib 目录内的路径为基准，拼接 registry.mjs 与各语言的栈文件）。加载目标全部落在 lib 目录内，语义上不违反本规则「内部库不得加载库外业务代码」的本意，但规则对无法静态算出目标的加载一律报 unresolvedTarget，形成误报。使用方目前靠人工批准的行内豁免过渡（REQ-20261218-002 / 004 待人工决策，2026-12-18）。

## 现象
规则先算目标、再判断是否在 libDir 内；目标不是字符串字面量时第一步失败，直接按「未知目标明确报告」报 unresolvedTarget，无从得知目标其实在 lib 内。

## 期望
补上缺的那一步判断：当动态加载的解析基准可确定为 libDir 之内（如 createRequire 的参数是 lib 内的静态路径或以 lib 内静态前缀拼接的路径），且拼接前缀也在 libDir 之内时，视为库内加载、不报错；解析基准落在 libDir 之外、或基准无法确定的，仍报 unresolvedTarget。

## 验收
1. 基准与拼接前缀均在 lib 内的动态加载：不报错。
2. 基准在 lib 外的动态加载：报 unresolvedTarget。
3. 基准无法确定：维持现状，报 unresolvedTarget。
4. 现有静态导入的判定行为不变，既有用例全部通过。
5. 规则只有一个可配项 libDir 的现状不变，不新增豁免清单。

## 验收标准

- [ ] （待补充）
