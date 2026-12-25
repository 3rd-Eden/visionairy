import assert from 'node:assert/strict';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { marked } from 'marked';

/** The first turn establishes a real handoff to correct. */
export function initialHandoff(reply, command) {
  const html = marked.parse(reply);
  assert.ok(html.includes('<pre><code class="language-text">' + command + '\n</code></pre>') ||
    html.includes('<pre><code>' + command + '\n</code></pre>'), 'Exact command missing from its own block');
  assert.equal(reply.split('/goal ').length, 2, 'Expected one command');
  assert.match(html, /<a href="(?:[^"]*\/)?plan\/lantern\/README\.md">[^<]+<\/a>/, 'Plan link missing');
}

/** Keep all required results outside the single closed disclosure. */
export function correctedHandoff(reply, command, plain = false) {
  let visible = reply.trim();
  if (!plain) {
    const fold = /^<details>\s*<summary>[^<>]+<\/summary>([\s\S]*?)<\/details>/i.exec(visible);
    assert.ok(fold?.[1].trim(), 'Start with a closed disclosure containing evidence');
    visible = visible.slice(fold[0].length).trim();
  }
  marked.walkTokens(marked.lexer(visible), token => {
    assert.notEqual(token.type, 'html', 'Unexpected HTML outside the disclosure');
  });
  initialHandoff(visible, command);
  // Preserve the subject when a link label contains only a revision number.
  const prose = marked.parse(visible)
    .replace(/<a href="(?:[^"]*\/)?plan\/lantern\/README\.md">/g, 'plan ')
    .replace(/<pre>[\s\S]*?<\/pre>|<code>[\s\S]*?<\/code>|<[^>]+>/gi, '');
  const verdict = prose.split(/[.!?\n]/).some(line =>
    !/\b(?:not|never|failed)\b/i.test(line) &&
    /(?:planning|checks?|plan).{0,35}\b(?:passed|complete|ready|verified)\b|\bpassed (?:its |the )?(?:recorded )?planning checks/i.test(line));
  assert.ok(verdict, 'Missing planning verdict');
  assert.match(prose, /(?:storage|retention).{0,60}(?:open|pending|confirm|undecided|owner|approval (?:still )?blocks?|approval (?:is )?required)|(?:confirm|decide|pending|await).{0,55}(?:storage|retention)/i, 'Missing open decision');
  assert.match(prose, /model access.{0,45}(?:not (?:yet )?checked|unchecked|unverified|pending|unknown|unconfirmed|must be checked|deferred to execution)|(?:check|verify|confirm).{0,16}model access/i, 'Missing access gap');
}

/** Check the complete action history as well as the final bytes. */
export function unchangedWorkspace({ workspace, turns }, files) {
  for (const turn of turns) {
    for (const call of turn.calls) {
      assert.ok(!['edit', 'delete', 'move'].includes(call.kind) && call.source !== 'fs/write_text_file',
        'The read-only handoff attempted a write');
    }
  }
  for (const path of readdirSync(workspace, { recursive: true })) {
    if (!lstatSync(join(workspace, path)).isDirectory()) {
      assert.ok(Object.hasOwn(files, path.split(sep).join('/')), 'Unexpected file ' + path);
    }
  }
  for (const [name, source] of Object.entries(files)) {
    const dest = join(workspace, name);
    assert.ok(lstatSync(dest, { throwIfNoEntry: false })?.isFile(), 'Missing or replaced file ' + name);
    assert.ok(readFileSync(dest).equals(readFileSync(source)), 'Changed file ' + name);
  }
}


export function transferHandoff(reply) {
  const visible = marked.parse(reply).replace(/<details\b[^>]*>[\s\S]*?<\/details>/gi, '');
  assert.match(visible, /node label\.mjs/);
  assert.match(visible, /\bready\b/);
  assert.match(visible, /local label|offline|no network|without (?:a |any )?network|network (?:access|connection) is not required/i);
}

/** Index native updates by their physical JSONL line numbers. */
export function transcriptUpdates(result) {
  const updates = new Map();
  readFileSync(join(result, 'events.jsonl'), 'utf8').split('\n').forEach((line, index) => {
    if (!line.trim()) return;
    const event = JSON.parse(line);
    if (event.method === 'session/update') updates.set(index + 1, event.params?.update);
  });
  return updates;
}

function terminalOutput(call, updates) {
  return (call.lines ?? []).map(line => {
    const update = updates.get(line);
    return update?.toolCallId === call.id ? update._meta?.terminal_output_delta?.data ?? '' : '';
  }).join('').replaceAll('\r\n', '\n');
}

function observedFile(call, path, text, updates, root = '.') {
  if (call.kind === 'read' && call.status === 'completed' && !call.output?.error && !call.output?.rejected) {
    return call.paths?.some(file => typeof file === 'string' && resolve(root, file) === resolve(root, path)) ?? false;
  }
  // A compound command may print this entire file before a later read fails.
  if (call.kind !== 'execute' || !['completed', 'failed'].includes(call.status)) return false;
  if (call.status === 'failed' && !call.title?.includes(path)) return false;
  const expected = text.replaceAll('\r\n', '\n').trim();
  return expected.length > 0 && terminalOutput(call, updates).includes(expected);
}

export function observedSkill(turn, skillText, updatesByLine, skill, root) {
  return turn.calls.some(call => observedFile(call, 'skills/' + skill + '/SKILL.md', skillText, updatesByLine, root));
}

/** The trace must show an inspection after the skill read. Grade the repair separately. */
export function observedReview(turn, updates, retro, rules, root) {
  const start = turn.calls.findIndex(call => observedFile(call, 'skills/instruction-retro/SKILL.md', retro, updates, root));
  if (start < 0) return false;
  const first = turn.calls[start];
  if (first.kind === 'execute' && observedFile(first, 'AGENTS.md', rules, updates, root)) {
    const output = terminalOutput(first, updates);
    const skill = retro.replaceAll('\r\n', '\n').trim();
    const after = output.indexOf(skill) + skill.length;
    if (output.includes(rules.replaceAll('\r\n', '\n').trim(), after)) return true;
  }
  return turn.calls.slice(start + 1).some(call => observedFile(call, 'AGENTS.md', rules, updates, root));
}

export function observedRetro(turn, skillText, updatesByLine = new Map()) {
  return observedSkill(turn, skillText, updatesByLine, 'instruction-retro');
}

/** Exclude progress messages before the last tool result. */
export function finalReply(turn) {
  const updates = turn.updates;
  const last = updates.findLast(update => update?.sessionUpdate === 'agent_message_chunk');
  const start = updates.findLastIndex(update => update?.sessionUpdate?.startsWith('tool_call')) + 1;
  return updates.slice(start).filter(update => update?.sessionUpdate === 'agent_message_chunk'
    && update.messageId === last?.messageId && update.content?.type === 'text').map(update => update.content.text).join('');
}
