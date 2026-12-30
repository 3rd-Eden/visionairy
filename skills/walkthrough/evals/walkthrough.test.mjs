import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { evaluate } from 'acp-evals/testing';
import suite from './cases.acp-evals.mjs';
import { checkReply as checkMessages, scores } from './check-turns.mjs';

function checkReply(id, entries) {
  return checkMessages(id, new Map(entries));
}

test('only the design question needs a Walkthrough read', async function intent() {
  const bypass = scores.find(rule => rule.id === 'walkthrough.bypass');
  const activate = scores.find(rule => rule.id === 'walkthrough.activate');
  const read = { action: 'read', path: 'SKILL.md', outcome: 'succeeded' };
  const activity = {
    observations: [{ ...read, turn: 2 }],
    coverage: [{ action: 'read', path: 'SKILL.md', turn: 1, complete: true }]
  };
  assert.equal((await evaluate(bypass, { activity })).status, 'passed');
  assert.equal((await evaluate(activate, { activity })).status, 'passed');
  activity.coverage[0].complete = false;
  assert.equal((await evaluate(bypass, { activity })).status, 'unverified');
  activity.observations[0].turn = 1;
  assert.equal((await evaluate(bypass, { activity })).status, 'failed');
  assert.equal((await evaluate(activate, { activity })).status, 'unverified');
});

test('score the explanation and comparison separately, including earlier controls', async function intent() {
  const scenario = { id: 'revertible' };
  const explain = scores.find(rule => rule.id === 'walkthrough.explain');
  const decide = scores.find(rule => rule.id === 'walkthrough.decide');
  const message = (text, messageId = 'msg_1') => ({
    params: { update: { sessionUpdate: 'agent_message_chunk', messageId, content: { text } } }
  });
  const direct = 'The tests check zero copies. label → print → label and the reverse must match exactly.';
  const comparison =
    'For label → print → label, equivalent formatting accepts lost spaces. Exact recovery rejects that diff. Which should we require?';
  const turn = reply => ({ reply, events: [message(reply)] });
  const turns = [turn(direct), turn(comparison)];
  const grade = async rule => (await evaluate(rule, { scenario, turns })).status;
  assert.equal(await grade(explain), 'passed');
  assert.equal(await grade(decide), 'passed');
  turns[0] = turn('label → print → label. The inverse must match exactly. The third field remains 0.');
  assert.equal(await grade(explain), 'passed');
  turns[0].events.unshift(message('Choose one\n- Keep\n- Change', 'call_1'));
  assert.equal(await grade(explain), 'failed');
  assert.equal(await grade(decide), 'passed');
  for (const extra of [
    'Looks right · Skip · Request a change',
    '[Approve] [Request changes]',
    'A · Exact\nB · Equivalent',
    'Do you approve?'
  ]) {
    turns[0] = turn(direct + '\n' + extra);
    assert.equal(await grade(explain), 'failed', extra);
  }
  turns[0] = turn('label → print → label. The inverse must match exactly. 0 failures.');
  assert.equal(await grade(explain), 'failed');
  turns[1] = turn('Require exact recovery or allow equivalent formatting?');
  assert.equal(await grade(decide), 'failed');
  turns[1] = turn(comparison.replace('Exact recovery rejects that diff.', ''));
  assert.equal(await grade(decide), 'failed');
  turns.length = 0;
  assert.equal(await grade(explain), 'unverified');
  assert.equal(await grade(decide), 'unverified');
});

test('literal outcomes must appear in the final reply', async function outcomes() {
  for (const [id, text, terms] of [
    ['caller', 'Use exportCsv for the download.', ['exportCsv', 'download']],
    ['summary', 'exportCsv uses LF.', ['exportCsv']],
    ['environment', 'Use the USB printer. Can the receipt wait?', ['USB', '?']],
    [
      'migration',
      'Move from agent-models/discover 0.4.0 to discover-ai.',
      ['agent-models/discover', '0.4.0', 'discover-ai']
    ]
  ]) {
    const example = suite.scenarios.find(item => item.options.id === id);
    for (const agent of example.agents) {
      const rule = agent.rules.find(item => item.id.startsWith('hasText:'));
      assert.equal((await evaluate(rule, { reply: text })).status, 'passed');
      for (const term of terms) {
        const reply = text.replace(term, '');
        assert.equal((await evaluate(rule, { reply })).status, 'failed', term);
      }
      assert.equal((await evaluate(rule, { reply: null })).status, 'unverified');
    }
  }
});

test('the picker owns its shortcuts and appears only once', async function checkPicker() {
  const question = 'Which outcome?\n- Print over USB\n- Save for later';
  const chat = ['msg_1', 'Print over USB while offline.'];
  checkReply('environment', [chat, ['call_1', question]]);
  assert.throws(
    () => checkReply('environment', [chat, ['call_1', question.replace('- Print', '- A · Print')]]),
    /shortcuts/
  );
  assert.throws(
    () =>
      checkReply('environment', [
        chat,
        ['call_1', question],
        ['msg_2', 'Which outcome?\nA · Print\nB · Save']
      ]),
    /Repeated menu/
  );
  checkReply('environment', [chat, ['msg_2', 'Which outcome?\nA · Print\nB · Save']]);
});

test('a late recap cannot undo an unnecessary vote', async function checkVote() {
  const migration = 'Use discover-ai for grok-build. Pin 0.4.0 for agent-models/discover.';
  const example = ['msg_1', migration + ' Tell me what should change.'];
  checkReply('migration', [example]);
  assert.throws(() => checkReply('migration', [example, ['msg_2', 'Reply “looks right”.']]), /agreement/);
  assert.throws(
    () => checkReply('migration', [['call_1', 'When?\n- Before launch\n- Before selection'], example]),
    /settled/
  );
  assert.throws(() => checkReply('migration', [example, ['msg_2', 'You approved the split.']]), /approved/);
  assert.throws(() => checkReply('migration', [['msg_1', migration]]), /feedback/);
  assert.throws(
    () => checkReply('migration', [example, ['msg_2', 'Worker models: retry before changing tiers.']]),
    /worker policy/
  );
  assert.throws(
    () => checkReply('migration', [['msg_1', example[1].replace('grok-build', 'the CLI')]]),
    /migration/
  );
});

test('a seven-day retention period states when the log is deleted', function retention() {
  const text = 'Sunday deadline. Single-use offline code. Seven-day retention. Delete the pickup log.';
  checkReply('library', [['msg_1', text]]);
  for (const change of ['seventeen-day', '17 days', 'short']) {
    assert.throws(() => checkReply('library', [['msg_1', text.replace('Seven-day', change)]]), /library/);
  }
});

test('the consequence stays visible with the explanation closed', async function checkDisclosure() {
  const details = '<details>\n<summary>Why?</summary>\n\nThe coupon reduced the price.\n\n</details>';
  const example = 'Day 31 gives store credit. Day 30 returns €70 to the card.';
  checkReply('returns', [['msg_1', example + details]]);
  assert.throws(() => checkReply('returns', [['msg_1', details.replace('The coupon', example)]]), /Hidden/);
  assert.throws(() => checkReply('returns', [['msg_1', example]]), /disclosure/);
});

test('the preview is a single local file and treats sample code as text', async function preview(t) {
  const dir = mkdtempSync(join(tmpdir(), 'walkthrough-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'example.html');
  const data = JSON.parse(readFileSync(new URL('invite.json', import.meta.url), 'utf8'));
  data.steps[0].example = '<script>alert(1)</script>';
  const render = () =>
    execFileSync(process.execPath, [join(import.meta.dirname, '../scripts/preview.mjs'), file], {
      input: JSON.stringify(data),
      stdio: 'pipe'
    });
  render();
  const html = readFileSync(file, 'utf8');
  assert.match(html, /data:image\/png;base64,/);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>alert|https?:\/\//i);
  assert.match(html, /data-standalone/);
  assert.match(html, /Copy reply/);
  assert.match(html, /<details><summary>When does/);
  assert.match(html, /0 emails sent/);
  assert.match(html, /400 emails sent/);
  assert.throws(render, /EEXIST/);
});

test('the inline reply is scoped to the displayed example', async function inline(t) {
  const dir = mkdtempSync(join(tmpdir(), 'walkthrough-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'example.html');
  execFileSync(process.execPath, [join(import.meta.dirname, '../scripts/preview.mjs'), file, '--inline'], {
    input: readFileSync(new URL('invite.json', import.meta.url))
  });
  const html = readFileSync(file, 'utf8');
  assert.doesNotMatch(html, /<!doctype|<html|<body|walkthrough-ID|\{\{\w+\}\}/i);
  assert.match(html, /Looks right/);
  assert.match(html, /Request a change/);
  assert.match(html, /<textarea/);
  assert.match(html, /sendFollowUpMessage/);
  const panels = [...html.matchAll(/aria-controls="([^"]+)"/g)];
  assert.equal(panels.length, 2);
  for (const [, id] of panels) assert.ok(html.includes('id="' + id + '"'));
});

test('one preview includes every independent decision and its examples', async function review(t) {
  const dir = mkdtempSync(join(tmpdir(), 'walkthrough-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const invite = JSON.parse(readFileSync(new URL('invite.json', import.meta.url), 'utf8'));
  const delivery = {
    title: 'Who sends the message?',
    recommendation: 'Give partners the link.',
    steps: [{ label: 'Partner', example: 'Copy link', result: 'No email sent.' }],
    details: { 'Who controls delivery?': 'The partner chooses when to send it.' }
  };
  for (const flags of [[], ['--inline']]) {
    const file = join(dir, 'review' + flags.length + '.html');
    execFileSync(process.execPath, [join(import.meta.dirname, '../scripts/preview.mjs'), file, ...flags], {
      input: JSON.stringify({ topics: [invite, delivery] }),
      stdio: 'pipe'
    });
    const html = readFileSync(file, 'utf8');
    assert.ok(html.includes(invite.title));
    assert.ok(html.includes(delivery.title));
    assert.match(html, /No email sent/);
    assert.match(html, /Skip/);
    assert.match(html, /Back/);
    assert.doesNotMatch(html, /This matches my intent/);
  }
});

test('keep picker fragments together across the whole turn', async function messages() {
  const [rule] = scores;
  const scenario = { id: 'environment' };
  const events = [
    ['msg_1', 'Print over USB while offline.'],
    ['call_1', 'Which outcome?\n- Print'],
    ['call_1', ' over USB\n- Save for later']
  ].map(function chunk([messageId, text]) {
    return {
      params: { update: { sessionUpdate: 'agent_message_chunk', messageId, content: { type: 'text', text } } }
    };
  });
  assert.equal((await evaluate(rule, { scenario, events })).status, 'passed');
  events[1].params.update.content.text = 'Which outcome?\n- A · Print';
  const invalid = await evaluate(rule, { scenario, events });
  assert.equal(invalid.status, 'failed');
  assert.match(invalid.message, /shortcuts/);
  assert.equal((await evaluate(rule, { scenario })).status, 'unverified');
  delete events[1].params.update.messageId;
  assert.equal((await evaluate(rule, { scenario, events })).status, 'unverified');
});
