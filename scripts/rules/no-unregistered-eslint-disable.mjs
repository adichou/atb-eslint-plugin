// ESLint 行内禁用指令集中登记审查（REQ-20261215-002）：行内禁用注释（eslint-disable-line /
// eslint-disable-next-line）是正当工具，但豁免必须集中登记才可评审、不过期。本规则按姊妹项目
// atb-swift-lint 的 no_unregistered_swiftlint_disable 同构机制实现「登记即放行、一条登记用一次」：
// - 未登记行内禁用逐规则 ID 报 unregisteredDisable（说明文字只随诊断展示，不参与登记匹配）；
// - 整文件禁用与范围禁用对（eslint-disable / eslint-enable，不论是否列规则 ID）一律报
//   wholeOrRangeDisable，登记对块形态无效（防止用登记漂白大范围掩盖）；
// - 未指定规则 ID 的行内禁用（关闭全部规则）报 allRulesDisable；
// - 指令试图禁用本规则自身（任一形态）报 selfDisable，统一报文件级位置（第 1 行第 1 列）以规避
//   disable-line 形态按行压制；按 ESLint 官方指令过滤机制，位于文件首字符的整文件禁用与第 1 行
//   disable-line 两处角落的报告进入 suppressedMessages（官方行为，不伪造位置绕过）；
// - 豁免登记唯一入口是规则选项 entries（工厂选项 eslintDisableEntries），每项 file/ruleId/line/
//   description 四个非空字符串字段，file 为项目相对 posix 路径（绝对路径拒绝）、ruleId 为本规则
//   的登记装配时明确拒绝（审查者不可被豁免）；按「文件 + 规则 ID + 目标行文本」三元组精确匹配，
//   匹配即消耗、一条登记只放行一次，未被任何指令匹配的登记报 staleEntry（源码或规则 ID 变动、
//   指令已删除、登记重复残留）。
// 只分析解析器产出的真实注释，注释值按 ESLint 官方指令文法识别；字符串字面量与非指令注释不触发。
// 只做静态分析，不执行受检代码；本文件的局部变量、参数与导入一律遮蔽根名（不猜测）。
import path from 'node:path';
import { i_projectRootOf } from '../lib/attributions.mjs';
import { i_testPathInside } from '../lib/test-rule-context.mjs';

// 本规则自身的规则 ID：禁用审查者的指令一律报错且不可登记豁免。
const f_SELF_RULE_ID = 'atb/no-unregistered-eslint-disable';
// 块形态指令（整文件或范围禁用对）：登记不参与核对，一律报错。
const f_BLOCK_LABELS = new Set(['eslint-disable', 'eslint-enable']);
// 行内形态指令：按「文件 + 规则 ID + 目标行文本」核对登记。
const f_INLINE_LABELS = new Set(['eslint-disable-line', 'eslint-disable-next-line']);
// 说明文字分隔文法：与 ESLint 官方一致——「空白 + 两个以上连字符 + 空白」之后为说明文字。
const f_JUSTIFICATION_PATTERN = /\s-{2,}\s/u;
// 指令标签文法：小写字母/连字符词元后随空白或行尾（同 ESLint 官方 directivesPattern）。
const f_LABEL_PATTERN = /^([a-z]+(?:-[a-z]+)*)(?:\s|$)/u;
// 文件级诊断位置（第 1 行第 1 列）：selfDisable 与 staleEntry 统一报在此处，规避按行压制。
// ESLint 对规则传入的 loc 列按 0 基读入并在输出时 +1，故此处列写 0、消息呈现为第 1 列。
const f_FILE_LOC = { start: { line: 1, column: 0 }, end: { line: 1, column: 0 } };

// 私有：按 ESLint 官方指令文法解析一条注释；不属于禁用指令家族（或行注释承载块形态标签）返回 null。
function f_parseDirectiveComment(comment) {
  if (comment.type !== 'Line' && comment.type !== 'Block') return null;
  const separator = f_JUSTIFICATION_PATTERN.exec(comment.value);
  const directivePart = separator ? comment.value.slice(0, separator.index).trim() : comment.value.trim();
  const justification = separator ? comment.value.slice(separator.index + separator[0].length).trim() : '';
  const match = f_LABEL_PATTERN.exec(directivePart);
  if (!match) return null;
  const label = match[1];
  if (!f_BLOCK_LABELS.has(label) && !f_INLINE_LABELS.has(label)) return null;
  // 行注释（//）只承载行内两形态；块注释（/* */）可承载全部四种（同 ESLint 官方口径）。
  if (comment.type === 'Line' && !f_INLINE_LABELS.has(label)) return null;
  const value = directivePart.slice(match.index + label.length).trim();
  const ruleIds = value.split(',')
    .map(item => item.trim().replace(/^(['"]?)(.*)\1$/su, '$2'))
    .filter(item => item !== '');
  return { label, ruleIds, justification };
}

export default {
  meta: {
    type: 'problem',
    docs: { description: 'ESLint 行内禁用指令集中登记审查：未登记的行内禁用逐规则 ID 报告，整文件/范围禁用、未指定规则 ID 的全禁与禁用审查规则自身的指令一律报错；豁免按「文件 + 规则 ID + 目标行文本」登记且一条只放行一次，过期登记报告更新' },
    schema: [{
      type: 'object',
      properties: {
        entries: { type: 'array', items: { type: 'object' }, default: [] },
      },
      additionalProperties: false,
    }],
    messages: {
      unregisteredDisable: "'{{ruleId}}' 的行内禁用未登记：请在 createConfig({ eslintDisableEntries: [...] }) 中按「文件 + 规则 ID + 目标行文本」登记该条豁免并说明用途，一条登记只放行一次{{justification}}",
      allRulesDisable: '行内禁用未指定规则 ID（禁用全部规则）：请改为只禁用单一规则 ID，并按「文件 + 规则 ID + 目标行文本」登记豁免{{justification}}',
      wholeOrRangeDisable: '整文件或范围禁用（{{rules}}）一律报错：请改用行内禁用（eslint-disable-line / eslint-disable-next-line）只禁用单一规则 ID 并逐条登记豁免',
      selfDisable: '指令试图禁用审查规则 {{ruleId}} 自身：审查者不可被禁用也不可登记豁免，请移除该指令',
      staleEntry: '过期登记：{{file}} 中 {{ruleId}} 的目标行「{{line}}」没有任何指令匹配（源码行或规则 ID 已变动、指令已删除或登记重复残留），请更新或移除该登记',
    },
  },

  create(context) {
    const options = context.options[0] || {};
    const entries = Array.isArray(options.entries) ? options.entries : [];
    // 登记项逐条装配校验（fail-loud）：四个必填非空字符串字段、绝对路径拒绝、本规则不可豁免。
    for (const entry of entries) {
      if (!entry || typeof entry !== 'object') {
        throw new TypeError('entries 登记项必须为对象：按「文件（file）+ 规则 ID（ruleId）+ 目标行文本（line）+ 用途说明（description）」逐条登记');
      }
      if (typeof entry.file !== 'string' || entry.file === '') {
        throw new TypeError('entries 登记项缺少 file（必填非空字符串）：file 为登记文件的项目相对 posix 路径');
      }
      if (path.isAbsolute(entry.file)) {
        throw new Error(`entries 登记项 file 必须是相对项目根的相对路径，不接受绝对路径：${entry.file}`);
      }
      if (typeof entry.ruleId !== 'string' || entry.ruleId === '') {
        throw new TypeError(`entries 登记项 '${entry.file}' 缺少 ruleId（必填非空字符串）：ruleId 为被禁用的单个规则 ID`);
      }
      if (typeof entry.line !== 'string' || entry.line === '') {
        throw new TypeError(`entries 登记项 '${entry.file}' 的 ruleId '${entry.ruleId}' 缺少 line（必填非空字符串）：line 为去除首尾空白后的完整目标源码行`);
      }
      if (typeof entry.description !== 'string' || entry.description === '') {
        throw new TypeError(`entries 登记项 '${entry.file}' 的 ruleId '${entry.ruleId}' 缺少用途说明（description 必填）：请说明该豁免的用途`);
      }
      if (entry.ruleId === f_SELF_RULE_ID) {
        throw new Error(`entries 登记项的 ruleId 为审查规则 ${f_SELF_RULE_ID} 自身：本规则不可豁免，试图禁用审查者的指令必须移除`);
      }
    }
    const filename = path.resolve(context.filename || context.getFilename());
    const projectRoot = i_projectRootOf(filename);
    const source = context.sourceCode || context.getSourceCode();
    // 登记按文件绑定：登记文件（项目根相对路径，posix 归一，与 no-unregistered-browser-global-export
    // 同款锚定）+ 规则 ID + 目标行文本三元组精确匹配；登记只在其登记文件内生效。
    const relativeFile = projectRoot && i_testPathInside(projectRoot, filename)
      ? path.relative(projectRoot, filename).split(path.sep).join('/')
      : path.basename(filename);
    // 登记消耗：本文件的登记按「规则 ID + 目标行文本」建实例队列，匹配即消耗一条，队列耗尽后再
    // 匹配按未登记报；未被消耗的登记实例逐条报过期（同形重复登记只残留实际剩余的条数）。
    const f_entryKey = (ruleId, line) => `${ruleId}\u0000${line}`;
    const pendingByKey = new Map();
    for (const entry of entries) {
      if (entry.file !== relativeFile) continue;
      const key = f_entryKey(entry.ruleId, entry.line);
      if (!pendingByKey.has(key)) pendingByKey.set(key, []);
      pendingByKey.get(key).push(entry);
    }
    const f_consume = (ruleId, line) => {
      const key = f_entryKey(ruleId, line);
      const pending = pendingByKey.get(key);
      if (!pending || pending.length === 0) return false;
      pending.shift();
      return true;
    };
    // 目标行文本（去除首尾空白）：disable-line 取移除指令注释全文后的本行剩余文本，
    // disable-next-line 取指令下一行原文；行尾空白与 CRLF 的 \r 由 trim 覆盖。
    const f_targetLineOf = (comment, label) => {
      const lineIndex = comment.loc.start.line - 1;
      const line = source.lines[lineIndex] || '';
      if (label !== 'eslint-disable-line') return (source.lines[lineIndex + 1] || '').trim();
      if (comment.loc.start.line === comment.loc.end.line) {
        const endColumn = Math.min(comment.loc.end.column, line.length);
        return (line.slice(0, comment.loc.start.column) + line.slice(endColumn)).trim();
      }
      // 跨行块注释承载 disable-line 属官方非法形态，取指令前的本行剩余文本即可（不猜测行间内容）。
      return line.slice(0, comment.loc.start.column).trim();
    };

    return {
      // 全部核对收在 Program:exit：先逐条指令消耗登记并报指令级诊断，再汇总过期登记。
      'Program:exit'() {
        for (const comment of source.getAllComments()) {
          const directive = f_parseDirectiveComment(comment);
          if (!directive) continue;
          const { label, ruleIds, justification } = directive;
          const justificationSuffix = justification ? `（说明文字：${justification}）` : '';
          // 禁令分派：selfDisable > wholeOrRangeDisable > allRulesDisable > unregisteredDisable，
          // 同一指令命中多项禁令时只报一条最具体诊断（自禁用指令整体必须改写，不再逐 ID 核对登记）。
          if (ruleIds.includes(f_SELF_RULE_ID)) {
            context.report({ loc: f_FILE_LOC, messageId: 'selfDisable', data: { ruleId: f_SELF_RULE_ID } });
            continue;
          }
          if (f_BLOCK_LABELS.has(label)) {
            context.report({
              loc: comment.loc,
              messageId: 'wholeOrRangeDisable',
              data: { rules: ruleIds.length ? ruleIds.join(', ') : '全部规则' },
            });
            continue;
          }
          if (ruleIds.length === 0) {
            context.report({ loc: comment.loc, messageId: 'allRulesDisable', data: { justification: justificationSuffix } });
            continue;
          }
          const targetLine = f_targetLineOf(comment, label);
          for (const ruleId of ruleIds) {
            if (!f_consume(ruleId, targetLine)) {
              context.report({
                loc: comment.loc,
                messageId: 'unregisteredDisable',
                data: { ruleId, justification: justificationSuffix },
              });
            }
          }
        }
        // 过期登记：本文件内未被任何指令消耗的登记实例逐条报 staleEntry（源码行变动、规则 ID
        // 变动、指令删除或重复残留各算一条）；他文件的登记不在本文件参与过期核对。
        for (const pending of pendingByKey.values()) {
          for (const entry of pending) {
            context.report({
              loc: f_FILE_LOC,
              messageId: 'staleEntry',
              data: { file: relativeFile, ruleId: entry.ruleId, line: entry.line },
            });
          }
        }
      },
    };
  },
};
