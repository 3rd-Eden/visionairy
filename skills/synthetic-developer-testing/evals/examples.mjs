import assert from 'node:assert/strict';
import { parse } from 'acorn';

/** Read the delivered answer. Tool output and earlier drafts cannot satisfy a check. */
export function finalReply(updates) {
  const end = updates.findLastIndex(isMessage);
  if (end < 0) return '';

  const id = updates[end].messageId;
  const start = updates.findLastIndex(isTool);
  return updates.slice(start + 1).filter(isMessage).filter(function sameMessage(update) {
    return update.messageId === id;
  }).map(function text(update) {
    return update.content.text;
  }).join('');

  function isMessage(update) {
    return update?.sessionUpdate === 'agent_message_chunk';
  }

  function isTool(update) {
    return update?.sessionUpdate?.startsWith('tool_call');
  }
}

function* descendants(node) {
  if (!node?.type) return;
  yield node;

  for (const value of Object.values(node)) {
    if (Array.isArray(value)) {
      for (const child of value) yield* descendants(child);
    } else if (value?.type) yield* descendants(value);
  }
}

/** Parse examples as data. Never execute a model reply in the grading process. */
function* examples(answer) {
  const blocks = /^ *(\x60{3}|~~~)(?:js|javascript|mjs)?[ \t]*\r?\n([\s\S]*?)^ *\1[ \t]*\r?$/gim;

  for (const [, , source] of answer.matchAll(blocks)) {
    const comments = [];
    const code = /^\s*case\s/m.test(source) && !/\bswitch\s*\(/.test(source)
      ? 'switch (event.type) {\n' + source + '\n}' : source;

    try {
      const tree = parse(code, { ecmaVersion: 'latest', sourceType: 'module', allowReturnOutsideFunction: true, onComment: comments });
      for (const node of descendants(tree)) yield { node, comments, code };
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
  }
}

function call(node, name, arity) {
  return node?.type === 'CallExpression' && node.callee.name === name && node.arguments.length === arity;
}

/** The comment must explain the invariant where the reader encounters it. */
function explainsPause({ node, comments, code }) {
  if (node.type !== 'SwitchCase' || node.test?.value !== 'pause') return false;

  const [effect, exit, ...rest] = node.consequent;
  const pause = effect?.expression;
  if (pause?.type !== 'CallExpression' || pause.arguments.length || pause.callee.computed) return false;
  if (pause.callee.object?.name !== 'sink' || pause.callee.property?.name !== 'pause') return false;
  if (exit?.type !== 'BreakStatement' || rest.length) return false;

  return comments.some(function besideBranch(comment) {
    const before = comment.end <= node.start && !code.slice(comment.end, node.start).trim();
    const inside = comment.start >= node.test.end && comment.end <= effect.start;
    if (!before && !inside) return false;

    const text = comment.value;
    return /\bRulebook\s+v2\b/i.test(text) && /(?:§|section)\s*4\b/i.test(text)
      && /\bcount(?:er)?\b/i.test(text) && /keep|stay|preserv|retain|unchanged|remain|no\b|never|not\b|without|doesn.t/i.test(text);
  });
}

/** Check the proposed map call in the incident fixture, including its receiver. */
function preservesReceiver({ node }) {
  if (node.type !== 'CallExpression' || node.callee.computed || node.callee.object?.name !== 'items' || node.callee.property?.name !== 'map') return false;
  const [argument, receiver] = node.arguments;
  const bound = argument?.type === 'CallExpression' && argument.callee.property?.name === 'bind';
  const callback = bound ? argument.callee.object : argument;
  const binding = bound ? argument.arguments[0] : receiver;

  if (binding?.type !== 'ThisExpression' || callback?.type !== 'FunctionExpression' || !callback.id) return false;
  if (callback.async || callback.generator || node.arguments.length !== (bound ? 1 : 2)) return false;
  if (bound && (argument.callee.computed || argument.arguments.length !== 1)) return false;

  const item = callback.params[0]?.name;
  const [guard, result, ...rest] = callback.body.body;
  if (!item || rest.length || guard?.type !== 'IfStatement' || guard.alternate) return false;
  const match = guard.test.argument;
  if (guard.test.operator !== '!' || !call(match, 'matches', 2)) return false;
  const [value, area] = match.arguments;
  if (value?.name !== item || area?.object?.type !== 'ThisExpression' || area.computed || area.property.name !== 'area') return false;

  const failure = guard.consequent.type === 'BlockStatement' ? guard.consequent.body[0] : guard.consequent;
  if (failure?.type !== 'ThrowStatement' || !call(failure.argument, 'missingRegion', 0)) return false;
  return result?.type === 'ReturnStatement' && call(result.argument, 'save', 1) && result.argument.arguments[0]?.name === item;
}

export function checkExample(id, answer) {
  const candidates = [...examples(answer)];
  if (id === 'contributor-reading') {
    assert(candidates.some(explainsPause), 'Put the Rulebook v2 section 4 reference and count invariant beside the unchanged pause case in code.');
  } else if (id === 'maintainer-trace') {
    assert(candidates.some(preservesReceiver), 'Show the named map callback with its receiver, original check, rejection and save.');
  } else throw new Error('No example check for ' + id);
}
