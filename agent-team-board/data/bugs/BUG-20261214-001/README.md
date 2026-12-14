# BUG-20261214-001 npm 打包清单只含 README：GUIDE、FEATURES、CHANGELOG、API-export 及英文版不会进包，README 互链发布后失效

- 状态：submitted（待人工接受）
- 归属：独立 Bug（引入来源见 design.md）
- 创建：2026-12-14T12:48:23.122Z

## 现象

package.json 的 files 白名单只有 scripts/plugin.mjs、scripts/config.mjs、scripts/rules、scripts/lib 和 README.md。1.2.0 新增的 GUIDE.md、FEATURES.md、CHANGELOG.md、API-export.md 以及全部 *_en.md 文档都不在清单里，npm pack 不会带上它们；README 首部指向这三份文档的链接，以及各文档之间的互链和语言切换行，在 npm 包页面和已安装的包内都是失效链接。

## 复现步骤

1.

## 期望行为
