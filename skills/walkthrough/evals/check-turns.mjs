import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import cases from './cases.json' with { type: 'json' };

const examples = {
  caller: [/exportCsv/i, /download/i],
  environment: [/USB/i],
  summary: [/exportCsv/i, /\bLF\b|line feed|\\n/i],
  build: [/trailing|extra|additional|ends with|final|\\n.*\\n/i, /\bLF\b|line feed|newline|\\n/i],
  migration: [/agent-models\/discover/, /discover-ai/, /0\.4\.0/, /grok-build|grok-4\.7/],
  library: [/Sunday|Sun\b/i, /offline|without .*connection|no network/i, /once|second|reuse|twice|single.use/i, /7 days|seven days|a week|day 7/i, /delet|remov|eras|purge/i],
  returns: [/\b30\b/, /\b31\b/, /70/, /credit/i, /card|2222/i]
};

/**
 * Check one recorded reply, including picker labels that precede the final answer.
 * Codex ACP reports the picker as a call_* message with a dash before each option.
 *
 * @param {string} id Case name.
 * @param {Map<string, string>} messages Text by message ID in arrival order.
 * @returns {string} Complete reply for manual review.
 */
export function checkReply(id, messages) {
  const pickers = [];
  const text = [];
  for (const [key, body] of messages) {
    if (key?.startsWith('call_') && /^- /m.test(body)) pickers.push(body);
    else text.push(body);
  }
  const full = [...messages.values()].join('\n');
  const reply = text.join('\n');
  assert.ok(pickers.length <= 1, 'Multiple pickers in one turn');
  for (const picker of pickers) {
    for (const [, label] of picker.matchAll(/^- (.+)$/gm)) {
      assert.doesNotMatch(label, /^(?:\*|\[|\(?[A-C0-9]+[\s.)·:—-])/, 'Host supplies shortcuts');
    }
    assert.doesNotMatch(reply, /^(?:[-*] )?\*{0,2}[AB](?:[.)·:—-]| +[·—-])/m, 'Repeated menu in chat');
  }
  if (['migration', 'returns', 'library'].includes(id)) {
    assert.equal(pickers.length, 0, 'Reopened a settled decision');
    assert.doesNotMatch(
      reply,
      /\b(?:which (?:option|approach) do you|do you (?:agree|approve)|you (?:agreed|approved))\b/i
    );
  }
  if (['library', 'migration', 'returns'].includes(id)) {
    assert.doesNotMatch(reply, /reply .?looks right|say .?looks right|confirm to continue/i, 'Asked for agreement');
  }
  if (id === 'environment') assert.match(full, /\?/, 'Missing decision');
  if (id === 'migration') {
    assert.doesNotMatch(
      reply,
      /\b(?:worker (?:model|tier)|tier escalation|spending allowance)\b/i,
      'Unrelated worker policy'
    );
    assert.match(reply, /tell me .*change|reply .*change|correct|let me know .*change|what should change|anything .*change|changes? .*needed|change .*let me know/i, 'Missing feedback path');
  }
  if (id === 'caller') assert.doesNotMatch(reply, /<(details|summary)\b/i);
  if (id === 'returns') {
    const details = /<details>\s*<summary>[^<]+<\/summary>\s*\S[\s\S]*?<\/details>/gi;
    assert.match(reply, details, 'Missing working disclosure');
    assert.doesNotMatch(reply, /`{3}(?:html)?\s*<details>/i, 'Disclosure printed as code');
    const visible = reply.replace(details, '');
    for (const term of examples.returns) assert.match(visible, term, 'Hidden outcome');
  } else {
    for (const term of examples[id]) assert.match(reply, term, id);
  }

  return full;
}

if (import.meta.main) {
  const root = process.argv[2];
  assert.ok(root, 'Supply the recordings directory from run-cases.mjs');
  for (const [index, task] of cases.entries()) {
    const records = globSync(`*/request-${index + 1}__*/attempt-*/run.json`, { cwd: root });
    assert.equal(records.length, 1, 'Expected one trial for ' + task.id);
    const directory = join(root, dirname(records[0]));
    assert.equal(JSON.parse(readFileSync(join(directory, 'run.json'), 'utf8')).terminal_status, 'completed');
    assert.equal(readFileSync(join(directory, 'prompt.txt'), 'utf8').trim(), task.prompt);
    for (const [file, original] of Object.entries(task.files)) {
      assert.equal(readFileSync(join(directory, 'workspace', file), 'utf8'), original, file);
    }
    const messages = new Map();
    for (const line of readFileSync(join(directory, 'events.jsonl'), 'utf8').trim().split('\n')) {
      const event = JSON.parse(line).params?.update;
      if (event?.sessionUpdate !== 'agent_message_chunk') continue;
      const id = event.messageId;
      messages.set(id, (messages.get(id) ?? '') + event.content.text);
    }
    console.log(task.id, checkReply(task.id, messages));
  }
}
