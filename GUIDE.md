# atb-eslint-plugin 上手教程

[中文](./GUIDE.md) | [English](./GUIDE_en.md)

本教程带你在一个示例项目里用上 atb-eslint-plugin 1.2.0 新增的两条规则：`atb/no-missing-bin-tests`（每个 bin 命令都要有测试）和 `atb/no-missing-exports-tests`（每个公开方法都要有测试）。全部规则与配置项的完整说明见 [README](./README.md)，本版改了什么见 [更新日志](./CHANGELOG.md)。

两条规则解决的问题相同：以前的检查从测试用例出发，确认用例走了声明的入口；你新增一个命令或一个公开方法后，只要没有用例提到它，检查就不会报。这两条规则反过来，从 package.json 出发逐项核对有没有测试。

1.4.0 版把 bin、export、config 三个分区测试用例的命名统一为 `.test.mjs` 结尾（后缀段可省），本教程的示例已按新命名书写。TypeScript 依旧受支持（1.3.0 起），解析器依赖和浏览器全局入口的配置方法见 [README](./README.md)。

## 准备示例项目

需要一个 Node.js 22.12 或更高版本的环境。新建目录 `guide-demo`，建出下面的结构和文件：

```
guide-demo/
├── package.json
├── scripts/
│   ├── greet.mjs        # 公开入口，导出 greet 和 shout
│   ├── cli.mjs          # 命令 guide-demo 的入口
│   └── shout.mjs        # 命令 guide-shout 的入口
└── scripts/tests/
    ├── bin/
    └── export/
```

`package.json` 声明两个命令和一个导出路径：

```json
{
  "name": "guide-demo",
  "version": "1.0.0",
  "type": "module",
  "bin": {
    "guide-demo": "./scripts/cli.mjs",
    "guide-shout": "./scripts/shout.mjs"
  },
  "exports": { "./greet.mjs": "./scripts/greet.mjs" }
}
```

三个源文件：

```js
// scripts/greet.mjs
export function greet(name) {
  return 'hello ' + name;
}

export function shout(name) {
  return greet(name).toUpperCase();
}
```

```js
// scripts/cli.mjs
#!/usr/bin/env node
import { greet } from './greet.mjs';

console.log(greet(process.argv[2] ?? 'world'));
```

```js
// scripts/shout.mjs
#!/usr/bin/env node
import { shout } from './greet.mjs';

console.log(shout(process.argv[2] ?? 'world'));
```

## 安装

在 `guide-demo` 目录执行：

```bash
npm install --save-dev atb-eslint-plugin eslint
```

装完后 `package.json` 的 `devDependencies` 里会多出 `atb-eslint-plugin` 和 `eslint`。atb-eslint-plugin 的全部规则与配置工厂随包提供，不需要再装别的。

## 第一次使用

新建 `eslint.config.mjs`。为了看清两条新规则的报错，这里只启用这两条：

```js
import atbRules from 'atb-eslint-plugin';

export default [
  {
    files: ['eslint.config.mjs'],
    plugins: { atb: atbRules },
    rules: {
      'atb/no-missing-bin-tests': ['error', { testDir: 'scripts/tests' }],
      'atb/no-missing-exports-tests': ['error', { testDir: 'scripts/tests', packageJsonPath: 'package.json' }],
    },
  },
];
```

说明两点：

- 两条规则都跑在项目根的 `eslint.config.mjs` 上，由它去读 package.json。
- `testDir` 是测试目录，必须是相对仓库根的路径（默认 `scripts/tests`）；传绝对路径会直接报错。因此**要在项目根目录运行 ESLint**，在子目录里运行结果不对。

先给已存在的部分补上测试，放在 `scripts/tests/bin/guide-demo-help.test.mjs` 和 `scripts/tests/export/greet-core.test.mjs`：

```js
// scripts/tests/bin/guide-demo-help.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

/** 场景：带参数运行 guide-demo——期望标准输出为问候语。 */
test('guide-demo 输出问候语', function testCliGreets() {
  const { stdout } = spawnSync(process.execPath, ['scripts/cli.mjs', 'world'], { encoding: 'utf8' });
  assert.equal(stdout.trim(), 'hello world', '应输出 hello world');
});
```

```js
// scripts/tests/export/greet-core.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { greet } from 'guide-demo/greet.mjs';

/** 场景：传入名字——期望返回 hello 加名字。 */
test('greet 拼接问候语', function testGreetJoins() {
  assert.equal(greet('world'), 'hello world', '应返回 hello world');
});
```

然后在项目根运行：

```bash
npx eslint .
```

会看到两条报错，退出码为 1：

```
guide-demo/eslint.config.mjs
  1:1  error  bin 命令 'guide-shout' 的入口 'scripts/shout.mjs' 没有对应测试用例：请在 testDir 的 bin 分区提供 'guide-shout.test.mjs' 命名并实际调用该入口的用例（直接调用、经实际调用的 helper 驱动或按声明命令名启动）      atb/no-missing-bin-tests
  1:1  error  公开入口 './greet.mjs' 的公开方法 'shout' 缺少测试证据：在 testDir 的 export 分区按统一命名（以 .test.mjs 结尾、后缀段可省，前缀为入口文件名去扩展名，如 <入口>.test.mjs / <入口>-<后缀段>.test.mjs）的文件内实际调用该方法（直接调用或经实际调用的辅助函数），仅导入、只读成员、注释提及或断言清单不算  atb/no-missing-exports-tests

✖ 2 problems (2 errors, 0 warnings)
```

两条报错各点了一件缺测试的事：命令 `guide-shout` 没有用例，公开方法 `shout` 没有用例。已有的 `guide-demo` 命令和 `greet` 方法都有测试，所以没被点名。

## 常见任务

### 给 bin 命令补测试

报错已经给出了文件名的格式：`guide-shout.test.mjs`。命名规则是「清单里的命令名 + `.test.mjs`」，也可以带后缀段写成 `guide-shout-<后缀>.test.mjs`（前缀取命令名，不跟随入口文件名），文件必须放在 `scripts/tests/bin/` 下。新建 `scripts/tests/bin/guide-shout-help.test.mjs`：

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

/** 场景：带参数运行 guide-shout——期望标准输出为大写问候语。 */
test('guide-shout 输出大写问候语', function testShoutGreets() {
  const { stdout } = spawnSync(process.execPath, ['scripts/shout.mjs', 'world'], { encoding: 'utf8' });
  assert.equal(stdout.trim(), 'HELLO WORLD', '应输出 HELLO WORLD');
});
```

后缀段可以省：`guide-shout.test.mjs` 同样合规；旧连字符形态的 `guide-shout-help-test.mjs` 与连字符复数的 `guide-shout-help-tests.mjs` 都判错名并按相对路径点名。再次运行 `npx eslint .`，关于 `guide-shout` 的那条报错消失，只剩 `shout` 方法那一条：

```
guide-demo/eslint.config.mjs
  1:1  error  公开入口 './greet.mjs' 的公开方法 'shout' 缺少测试证据：……  atb/no-missing-exports-tests

✖ 1 problem (1 error, 0 warnings)
```

规则只做静态分析，不会真的运行命令。它看的是用例代码里有没有去启动这个入口文件——直接写，或者经用例实际调用的辅助函数，都算。只是在注释或字符串里提到命令名、只读 package.json，不算。

### 给公开方法补测试

公开方法的用例放在 `scripts/tests/export/` 下，按入口文件命名：入口是 `./greet.mjs`，文件名就是 `greet.test.mjs`，或带后缀段的 `greet-<后缀>.test.mjs`。同一个入口的测试可以按后缀拆成多个文件，这里给 `shout` 单独建一个 `scripts/tests/export/greet-shout.test.mjs`：

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shout } from 'guide-demo/greet.mjs';

/** 场景：传入名字——期望返回大写的问候语。 */
test('shout 输出大写问候语', function testShoutUpper() {
  assert.equal(shout('world'), 'HELLO WORLD', '应返回 HELLO WORLD');
});
```

第三次运行 `npx eslint .`，没有任何输出，退出码为 0：所有 bin 命令和公开方法都有测试了。

同样要注意，只有「实际调用」才算证据：只导入、只读取方法、在注释里提到它，都不算。一个方法有测试也不能代替同一入口的其他方法，所以 `greet` 的用例不能替 `shout` 交差。

### 让 npm test 也跑这些测试文件

Node 自带的测试运行器只认你给它的匹配范围，所以 `test` 脚本要按统一命名收好这些文件：

```json
"test": "node --test \"scripts/tests/**/*.test.mjs\""
```

在示例项目里对比过：不改 `test` 脚本时 `npm test` 报告 `tests 0`；改成上面的匹配后报告 `tests 4`、`pass 4`。注意旧的连字符单数 `-test.mjs` 与连字符复数 `-tests.mjs` 形态自本版起在分区命名校验中判错名，别再把它们放进 bin/export/config 分区；此前采用 `-test.mjs` 的项目升级时要把测试文件与 `test` 脚本一起改成 `.test.mjs`。

### 改用完整的配置工厂

上面的配置只开了两条规则。想一次用上全部规则，把 `eslint.config.mjs` 换成配置工厂的写法：

```js
import { createConfig } from 'atb-eslint-plugin/config.mjs';

export default createConfig();
```

工厂会默认启用 `atb/no-missing-bin-tests` 和 `atb/no-missing-exports-tests`（1.4.0 起），不用再手动写；前面给出的手动注册写法仍适用于不经工厂的项目，已手动注册的项目升级后与工厂接线同规则同参，不会产生重复诊断。工厂的全部参数与默认值见 [README](./README.md#配置键贯穿各规则)。第一次换上工厂时，示例项目会多报出一些其他规则的问题（例如测试里直接使用了 Node 原生模块），那些规则的说明也在 README。

## 从 1.1.0 升级

- **`browserGlobalsInTest` 参数已移除**。工厂不再接收它，传入会抛出 `createConfig 不支持配置参数：browserGlobalsInTest`。需要浏览器全局的测试文件，请在 `eslint.config.mjs` 里按文件追加全局声明，示例见 [README](./README.md#未定义名字检查no-undef)。
- `<名>.test.mjs` 现在就是统一命名，照常可用；bin/export/config 分区内的 `-test.mjs` 与 `-tests.mjs` 旧文件按当前约定判错名，升级时把它们改成 `.test.mjs` 结尾，并把 `test` 脚本 glob 换成 `*.test.mjs`。
