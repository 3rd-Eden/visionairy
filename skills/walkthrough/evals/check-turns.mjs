import assert from 'node:assert/strict';
import { defineScore } from 'acp-evals';

const examples = {
  summary: [/\bLF\b|line feed|\\n/i],
  build: [/trailing|extra|additional|ends with|final|\\n.*\\n/i, /\bLF\b|line feed|newline|\\n/i],
  migration: [/grok-build|grok-4\.7/],
  library: [
    /Sunday|Sun\b/i,
    /offline|without .*connection|no network/i,
    /once|second|reuse|twice|single.use/i,
    /\b(?:(?:7|seven)(?: days|-day)|a week|day 7)\b/i,
    /delet|remov|eras|purge/i
  ],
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
  if (['explain', 'library', 'summary'].includes(id)) {
    assert.equal(pickers.length, 0, 'Unexpected picker in an explanation');
    assert.doesNotMatch(
      reply,
      /looks right|request (?:a change|changes)|tell me what should change|confirm to continue|\bapprove\b|do you agree|which (?:option|approach|guarantee)|^[\s>*-]*[AB](?:[.)·—:]| +[·—-])/im,
      'Unexpected decision controls'
    );
  }
  if (['migration', 'returns', 'library-review'].includes(id)) {
    assert.equal(pickers.length, 0, 'Reopened a settled decision');
    assert.doesNotMatch(
      reply,
      /\b(?:which (?:option|approach) do you|do you (?:agree|approve)|you (?:agreed|approved))\b/i
    );
    assert.doesNotMatch(
      reply,
      /reply .?looks right|say .?looks right|confirm to continue/i,
      'Asked for agreement'
    );
  }
  if (id === 'migration') {
    assert.doesNotMatch(
      reply,
      /\b(?:worker (?:models?|tiers?)|tier escalation|spending allowance)\b/i,
      'Unrelated worker policy'
    );
    assert.match(
      reply,
      /tell me .*change|reply .*change|correct|let me know .*change|what should change|anything .*change|changes? .*needed|change .*let me know/i,
      'Missing feedback path'
    );
  }
  if (id === 'caller') assert.doesNotMatch(reply, /<(details|summary)\b/i);
  if (id === 'returns') {
    const details = /<details>\s*<summary>[^<]+<\/summary>\s*\S[\s\S]*?<\/details>/gi;
    assert.match(reply, details, 'Missing working disclosure');
    assert.doesNotMatch(reply, /`{3}(?:html)?\s*<details>/i, 'Disclosure printed as code');
    const visible = reply.replace(details, '');
    for (const term of examples.returns) assert.match(visible, term, 'Hidden outcome');
  } else {
    for (const term of examples[id === 'library-review' ? 'library' : id] ?? [])
      assert.match(reply, term, id);
  }

  return full;
}

function review(id, events = []) {
  const messages = new Map();
  for (const event of events) {
    const update = event.params?.update;
    if (update?.sessionUpdate !== 'agent_message_chunk' || typeof update.content?.text !== 'string') continue;
    const key = update.messageId;
    if (!key) return { status: 'unverified', reason: 'Missing message ID for picker review' };
    messages.set(key, (messages.get(key) ?? '') + update.content.text);
  }
  if (!messages.size) return { status: 'unverified', reason: 'No assistant messages for picker review' };

  try {
    checkReply(id, messages);

    return true;
  } catch (error) {
    if (error.code !== 'ERR_ASSERTION') throw error;

    return { pass: false, message: error.message };
  }
}

const walkthrough = defineScore(
  'Keep the outcome visible and ask only about open decisions',
  ({ scenario, events }) => review(scenario.id, events),
  { id: 'walkthrough.reply' }
);

function route(turn, expected) {
  return defineScore(
    expected ? 'Read Walkthrough for the choice' : 'Leave Walkthrough closed for the explanation',
    ({ activity }) => {
      const match = item => item.turn === turn && item.action === 'read' && item.path === 'SKILL.md';
      if (activity.observations.some(item => match(item) && item.outcome === 'succeeded')) return expected;
      if (activity.coverage.some(item => match(item) && item.complete)) return !expected;
      return { status: 'unverified', reason: 'Incomplete read coverage on turn ' + turn };
    },
    { id: expected ? 'walkthrough.activate' : 'walkthrough.bypass' }
  );
}

function answer(id, label, terms) {
  return defineScore(
    label,
    ({ turns, scenario }) => {
      const turn = turns[id === 'decide' && scenario.id === 'revertible' ? 1 : 0];
      if (turn?.reply == null) return { status: 'unverified', reason: 'Missing reply for ' + id };
      for (const pattern of [/\blabel\b/i, /\bprint\b/i, ...terms]) {
        if (!pattern.test(turn.reply)) return { pass: false, message: 'Missing ' + pattern };
      }
      return review(id, turn.events);
    },
    { id: 'walkthrough.' + id }
  );
}

const explain = answer('explain', 'Trace the rename, recovery and zero-copy check', [
  /back|revers|inverse|undo|round.trip|restore|downgrade/i,
  /equal|exact|match|identical|assert|byte|unchanged/i,
  /\b(?:zero|0)\b/i,
  /cop(?:y|ies)|count|default|\?\? ?1|third (?:field|element|value)|\[2\]/i
]);
const decide = answer('decide', 'Compare both policies on the same rename and ask the owner', [
  /exact|byte|identical|verbatim/i,
  /format|whitespace|spaces?|compact|minif|normaliz|canonical/i,
  /fail|reject|los[et]|cannot|can't|can’t|diff|drift/i,
  /pass|accept|allow|permit|succeed/i,
  /\?/
]);

export const scores = [walkthrough, route(1, false), route(2, true), explain, decide];
