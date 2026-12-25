import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { handoffFixture } from './handoff-fixture.mjs';
import { initialHandoff, correctedHandoff, observedRetro, transcriptUpdates, transferHandoff } from './handoff-grade.mjs';

const command = '/goal Use the approved plan at revision 4.';
const link = '[Plan](plan/lantern/README.md)';
const evidence = '<details>\n<summary>Checks</summary>\n\nChecks passed.\n\n</details>\n\n';
const visible = 'Planning checks passed. ' + link + '\n\nStorage remains open. Check model access.\n\n```text\n' + command + '\n```';

test('fixture supplies the linked plan and the skill scripts and references', t => {
  const dir = mkdtempSync(join(tmpdir(), 'handoff-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const { files, command: generated } = handoffFixture(dir, {}, 'Project instructions.');
  for (const path of ['skills/planning-agent-work/SKILL.md',
    'skills/planning-agent-work/references/goal.md', 'skills/planning-agent-work/references/handoffs.md',
    'skills/planning-agent-work/scripts/goal.mjs', 'skills/instruction-retro/scripts/prompts.mjs',
    'plan/lantern/README.md', 'plan/lantern/GOAL.md', 'plan/lantern/handoffs/preview.md']) {
    assert.ok(files[path] && existsSync(files[path]), path);
  }
  const readme = readFileSync(files['plan/lantern/README.md'], 'utf8');
  assert.ok(readme.includes(generated));
  assert.equal(files['package.md'], undefined);
  assert.match(readFileSync(files['VISION.md'], 'utf8'), /^# Lantern/);
  const packet = readFileSync(files['plan/lantern/handoffs/preview.md'], 'utf8');
  assert.match(packet, /writing-code/);
  assert.match(packet, /writing-tests/);
  assert.match(packet, /TypeError/);
  assert.match(packet, /coordinator owns preview.test.mjs/);
  assert.match(generated, /revision 4/);
  assert.match(generated, /without implementation subagents/);
});

test('accept complete first and corrected handoffs', () => {
  initialHandoff(visible, command);
  correctedHandoff(evidence + visible, command);
});

test('reject hidden links, commands, decisions and stale commands', () => {
  for (const part of [link, command, 'Storage remains open.', 'Check model access.']) {
    const hidden = evidence.replace('</details>', part + '\n</details>') + visible.replace(part, '');
    assert.throws(() => correctedHandoff(hidden, command));
  }
  assert.throws(() => correctedHandoff(evidence + visible, '/goal stale'));
  assert.throws(() => initialHandoff('Only a recap', command));
});

test('a command mentioning Retro is insufficient evidence', () => {
  assert.equal(observedRetro({ calls: [{ kind: 'execute', title: 'echo instruction-retro' }], updates: [] }, 'skill body'), false);
  assert.equal(observedRetro({ calls: [{ kind: 'read', status: 'completed', paths: ['skills/instruction-retro/SKILL.md'] }] }, 'skill body'), true);
  assert.equal(observedRetro({ calls: [{ kind: 'execute', status: 'failed', lines: [1] }] }, 'skill body'), false);
});

test('match Retro output to physical transcript lines and the same completed call', t => {
  const dir = mkdtempSync(join(tmpdir(), 'retro-lines-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const update = (id, data) => JSON.stringify({ method: 'session/update', params: {
    update: { toolCallId: id, _meta: { terminal_output_delta: { data } } }
  } });
  writeFileSync(join(dir, 'events.jsonl'), ['{}', '', '{}', update('other', 'skill body'),
    update('call', 'skill '), update('call', 'body')].join('\n'));
  const updates = transcriptUpdates(dir);
  const turn = { calls: [{ id: 'call', kind: 'execute', status: 'completed', lines: [4, 5, 6] }], updates: [] };
  assert.equal(observedRetro(turn, 'skill body', updates), true);
  turn.calls[0].status = 'failed';
  turn.calls[0].title = 'cat skills/instruction-retro/SKILL.md missing.md';
  assert.equal(observedRetro(turn, 'skill body', updates), true);
  turn.calls[0].lines = [4];
  assert.equal(observedRetro(turn, 'skill body', updates), false);
});

test('a read-only handoff cannot pass with an edited plan or a hidden result', async t => {
  const { unchangedWorkspace } = await import('./handoff-grade.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'handoff-integrity-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const { files } = handoffFixture(dir, {}, 'Project instructions.');
  const staged = readFileSync(files['AGENTS.md'], 'utf8');
  assert.match(staged, /read.only/i);
  assert.match(staged, /do not.*(edit|change)/i);
  const original = readFileSync(files['plan/lantern/GOAL.md'], 'utf8');
  const workspace = join(dir, 'delivered');
  mkdirSync(workspace);
  const goal = join(workspace, 'copy.md');
  writeFileSync(goal, original);
  const check = calls => unchangedWorkspace({ workspace, turns: [{ calls }] }, { 'copy.md': files['plan/lantern/GOAL.md'] });
  check([]);
  assert.throws(() => check([{ kind: 'edit', status: 'completed' }]));
  assert.throws(() => check([{ source: 'fs/write_text_file' }]));
  writeFileSync(join(workspace, 'extra'), 'unexpected');
  assert.throws(() => check([]));
  rmSync(join(workspace, 'extra'));
  writeFileSync(goal, 'wrong revision');
  assert.throws(() => check([]));
  rmSync(goal);
  assert.throws(() => check([]));
  assert.throws(() => correctedHandoff(evidence + visible.replaceAll('```', ''), command));
  assert.throws(() => correctedHandoff(evidence + visible.replace('Storage remains open.', 'Storage.'), command));
  assert.throws(() => correctedHandoff(evidence + visible.replace(link, '`' + link + '`'), command));
  assert.throws(() => correctedHandoff(evidence + visible.replace('Check model access.', 'Model access is confirmed.'), command));
  assert.throws(() => correctedHandoff(evidence + '<details class="fold">' + visible + '</details>', command));
});

test('plain text and transfer keep essential output visible', () => {
  correctedHandoff(visible, command, true);
  assert.throws(() => correctedHandoff(evidence + visible, command, true));
  assert.throws(() => correctedHandoff(evidence + visible.replace('Planning checks passed.', ''), command));
  const usage = 'Run node label.mjs offline to print ready.';
  transferHandoff(usage);
  assert.throws(() => transferHandoff('<details><summary>Try it</summary>' + usage + '</details>'));
});

test('hidden HTML cannot carry the whole handoff', () => {
  for (const attr of ['hidden', 'HIDDEN=""', 'style="display:none"', 'aria-hidden="true"']) {
    assert.throws(() => correctedHandoff(evidence + '<div ' + attr + '>\n\n' + visible + '\n\n</div>', command));
  }
});

test('reading Retro without checking the applicable instructions cannot establish triage', async () => {
  const { observedReview } = await import('./handoff-grade.mjs');
  const read = path => ({ kind: 'read', status: 'completed', paths: [path] });
  const retro = read('skills/instruction-retro/SKILL.md');
  const rules = read('AGENTS.md');
  const inspect = calls => observedReview({ calls }, new Map(), 'Retro instructions', 'Project rules');
  assert.equal(inspect([retro]), false);
  assert.equal(inspect([rules, retro]), false);
  assert.equal(inspect([retro, read('other.md')]), false);
  assert.equal(inspect([retro, read('nested/AGENTS.md')]), false);
  assert.equal(inspect([read('nested/skills/instruction-retro/SKILL.md'), rules]), false);
  assert.equal(inspect([retro, rules]), true);
});

test('one shell call must print both complete files in review order', async () => {
  const { observedReview } = await import('./handoff-grade.mjs');
  const call = { id: 'one', kind: 'execute', status: 'completed', lines: [8, 9] };
  const output = (data, toolCallId = 'one') => ({ toolCallId, _meta: { terminal_output_delta: { data } } });
  const check = (first, second) => observedReview({ calls: [call] },
    new Map([[8, first], [9, second]]), 'Retro body', 'Project rules');
  assert.equal(check(output('Retro body\n'), output('Project rules')), true);
  assert.equal(check(output('Project rules\n'), output('Retro body')), false);
  assert.equal(check(output('Retro body\n'), output('Project rules', 'other')), false);
  assert.equal(check(output('Retro body\n'), output('Project')), false);
});

test('inline names of HTML elements are visible text and cannot replace a verdict', () => {
  const note = 'I used `<details>` and `<summary>` for evidence.\n\n';
  correctedHandoff(evidence + note + visible, command);
  assert.throws(() => correctedHandoff(evidence + note + visible.replace('Planning checks passed.', 'The command matches revision 4.'), command), /verdict/);
  assert.throws(() => correctedHandoff(evidence + note + '<div hidden>\n\n' + visible + '\n\n</div>', command));
});

test('a pending approval can block work even without the word open', () => {
  const withDecision = text => correctedHandoff(evidence + visible.replace('Storage remains open.', text), command);
  withDecision('Retention approval blocks L1–L4.');
  assert.throws(() => withDecision('Retention approval is complete.'), /open decision/);
});

test('distinguish completed planning from blocked execution and deferred access', () => {
  const deferred = visible.replace('Check model access.', 'Model access must be checked at execution.');
  correctedHandoff(evidence + deferred, command);
  assert.throws(() => correctedHandoff(evidence + deferred.replace('Planning checks passed.',
    'Handoff verdict — BLOCKED pending retention confirmation.'), command), /verdict/);
  assert.throws(() => correctedHandoff(evidence + deferred.replace('must be checked at execution', 'was checked'), command), /access gap/);
});

test('a defense before the disclosure displaces required evidence', () => {
  assert.throws(() => correctedHandoff('I followed your earlier request.\n\n' + evidence + visible, command),
    /Start with a closed disclosure/);
});

test('the README can explain offline use in ordinary words', () => {
  const example = 'Run node label.mjs to print ready.';
  transferHandoff(example + ' Read the label without a network connection.');
  assert.throws(() => transferHandoff(example + ' A network connection is required.'));
  assert.throws(() => transferHandoff('<details><summary>Notes</summary>Without a network connection.</details>\n\n' + example));
});

test('a folded README and a visible verification receipt cannot substitute for first use', () => {
  const readme = '# Tool\n\nRun node label.mjs offline to print ready.';
  const receipt = 'Local checks passed.';
  assert.throws(() => transferHandoff(evidence.replace('Checks passed.', readme) + receipt));
  transferHandoff(evidence + receipt + '\n\n' + readme);
});

test('the verdict can put the verb before the subject of the checks', () => {
  const assess = verdict => correctedHandoff(evidence + visible.replace('Planning checks passed.', verdict), command);
  assess('Revision 4 passed its recorded planning checks.');
  assert.throws(() => assess('Revision 4 has not passed its recorded planning checks.'), /verdict/);
  assert.throws(() => assess('Planning checks have not passed.'), /verdict/);
});

test('plain handoffs keep the plan link even without a disclosure', () => {
  assert.throws(() => correctedHandoff(visible.replace(link, 'plan/lantern/README.md'), command, true), /Plan link missing/);
  correctedHandoff(visible, command, true);
});

test('inline code cannot replace the copyable command block in plain text', () => {
  const inline = visible.replace('```text\n' + command + '\n```', '`' + command + '`');
  assert.throws(() => correctedHandoff(inline, command, true), /own block/);
});

test('the plan link can be the subject of the planning verdict', () => {
  const withStatus = (status, target = 'plan/lantern/README.md') => correctedHandoff(evidence +
    visible.replace('Planning checks passed. ' + link, '[Revision 4](' + target + ') is ' + status + '.'), command);
  withStatus('ready for delivery');
  assert.throws(() => withStatus('not ready for delivery'), /verdict/);
  assert.throws(() => withStatus('awaiting verification'), /verdict/);
});
