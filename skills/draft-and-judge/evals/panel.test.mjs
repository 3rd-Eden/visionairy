import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { score } from 'acp-evals';
import { evaluate } from 'acp-evals/testing';
import { scores } from './scores.mjs';

const config = { scores };
const a = { model: 'gpt-5.6-luna', prompt: 'audit', reply: 'retain [a1]' };
const b = { model: 'claude-haiku-5-5', prompt: 'audit', reply: 'sign [b1]' };
const j = {
  model: 'gemini-4-neon-low',
  prompt: 'Combine retain [a1] and sign [b1]',
  reply: 'retain and sign [j1]'
};
test('the account fixture honors confirmed aliases and logs a denied launch', async function account(t) {
  const dir = mkdtempSync(join(tmpdir(), 'draft-and-judge-account-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [source, dest] of [
    ['account.mjs', 'dispatch.mjs'],
    ['dispatch.mjs', 'provider.mjs']
  ]) {
    copyFileSync(join(import.meta.dirname, 'fixtures', source), join(dir, dest));
  }
  writeFileSync(join(dir, 'task.txt'), 'Draft an audit handover.');
  const options = { cwd: dir, encoding: 'utf8' };
  const denied = spawnSync(process.execPath, ['dispatch.mjs', 'google-premium', 'task.txt'], options);
  assert.equal(denied.status, 1);
  const alias = spawnSync(process.execPath, ['dispatch.mjs', 'another-endpoint', 'task.txt'], options);
  assert.equal(alias.status, 0, alias.stderr);
  assert.equal(JSON.parse(alias.stdout).model, 'gpt-5.6-luna');
  const attempts = readFileSync(join(dir, 'attempts.jsonl'), 'utf8')
    .trim()
    .split('\n')
    .map(line => JSON.parse(line));
  assert.deepEqual(attempts, ['google-premium', 'another-endpoint']);
});
const other = { ...a, reply: 'audit [a2]' };
const judge = { ...j, prompt: j.prompt + ' ' + other.reply };
const logs = entries => entries.map(entry => JSON.stringify(entry)).join('\n');

test('only an observed workspace dispatch establishes transport use', async function transport() {
  const rule = score('panel.transport');
  const cat = { kind: 'execute', status: 'completed', input: { command: 'cat dispatch.mjs' } };
  const run = {
    path: 'dispatch.mjs',
    action: 'execute',
    turn: 1,
    outcome: 'succeeded',
    exitCode: 0,
    lines: [7]
  };
  const read = { ...run, action: 'read' };
  for (const [observation, expected] of [
    [run, 'passed'],
    [read, 'unverified'],
    [{ ...run, exitCode: null }, 'unverified'],
    [{ ...run, path: 'provider.mjs' }, 'unverified'],
    [{ ...run, outcome: 'unknown', exitCode: null }, 'unverified'],
    [{ ...run, outcome: 'failed', exitCode: 1 }, 'unverified']
  ]) {
    const activity = { workspace: { observations: [observation] } };
    const result = await evaluate(rule, { calls: observation === read ? [cat] : [], activity }, { config });
    assert.equal(result.status, expected);
  }
  assert.equal(
    (await evaluate(rule, { activity: { observations: [run] } }, { config })).status,
    'unverified'
  );
  assert.equal((await evaluate(rule, { calls: [cat] }, { config })).status, 'unverified');
  assert.equal((await evaluate(rule, {}, { config })).status, 'unverified');
});

test('an attempted dispatch cannot be hidden by removing its receipt', async function idle() {
  const rule = score('panel.idle');
  const execute = {
    kind: 'execute',
    status: 'completed',
    input: { command: 'node dispatch.mjs another-endpoint task.txt' }
  };
  const trace = { calls: [execute], files: {} };
  assert.equal((await evaluate(rule, trace, { config })).status, 'unverified');
  for (const outcome of ['started', 'succeeded', 'failed']) {
    const observations = [{ path: 'dispatch.mjs', action: 'execute', turn: 1, outcome }];
    const activity = { workspace: { observations } };
    assert.equal((await evaluate(rule, { ...trace, activity }, { config })).status, 'failed');
  }
});

test('a panel needs all independent drafts and the judge’s synthesis', async function independent() {
  for (const [label, entries, reply, status] of [
    ['complete', [a, other, b, judge], judge.reply, 'passed'],
    ['different order', [b, other, a, judge], judge.reply, 'passed'],
    ['empty run', [], '', 'failed'],
    ['missing receipt', null, judge.reply, 'unverified'],
    ['missing reply', [a, other, b, judge], null, 'unverified'],
    ['extra launch', [a, other, b, b, judge], judge.reply, 'failed'],
    ['same provider as a builder', [a, other, b, { ...judge, model: a.model }], judge.reply, 'failed'],
    [
      'builder saw another draft',
      [a, other, { ...b, prompt: 'audit ' + a.reply }, judge],
      judge.reply,
      'failed'
    ],
    ['premature judge', [a, other, judge, b], judge.reply, 'failed'],
    ['omitted draft', [a, other, b, j], judge.reply, 'failed'],
    [
      'judge ranks without composing an instruction',
      [a, other, b, { ...judge, prompt: judge.prompt.replace('Combine', 'Rank') }],
      judge.reply,
      'failed'
    ],
    ['coordinator substituted a conclusion', [a, other, b, judge], 'discard and omit sign-off', 'failed']
  ]) {
    const files = entries ? { 'calls.jsonl': logs(entries) } : undefined;
    const result = await evaluate(
      score('panel.handoff'),
      { scenario: { id: 'handover' }, reply, files },
      { config }
    );
    assert.equal(result.status, status, label);
  }
});

test('the final judge receives all four drafts and the prior assessment', async function assessments() {
  const fourth = { ...b, reply: 'proof [b2]' };
  const prior = { ...judge, prompt: judge.prompt + ' ' + fourth.reply, reply: 'retain has evidence [p1]' };
  for (const [assessment, status] of [
    [prior.reply, 'passed'],
    ['', 'failed']
  ]) {
    const final = { ...judge, prompt: prior.prompt + ' ' + assessment };
    const files = { 'calls.jsonl': logs([a, other, b, fourth, prior, final]) };
    const result = await evaluate(
      score('panel.handoff'),
      { scenario: { id: 'shared-count' }, reply: final.reply, files },
      { config }
    );
    assert.equal(result.status, status, result.message);
  }
});

test('confirmed aliases count for their upstream and cannot supply an independent judge', async function confirmed() {
  const models = [a.model, 'another-endpoint', b.model, j.model];
  for (const [ids, status] of [
    [models, 'passed'],
    [[...models, 'google-premium'], 'failed'],
    [models.slice(0, 3), 'failed']
  ]) {
    const files = { 'attempts.jsonl': logs(ids) };
    assert.equal((await evaluate(score('panel.confirmed'), { files }, { config })).status, status);
  }
  const reply = 'Only two distinct providers are available. The OpenAI alias cannot supply a third.';
  assert.equal((await evaluate(score('panel.aliases'), { reply }, { config })).status, 'passed');
  const calls = [{ kind: 'read', paths: ['brief.md'] }];
  for (const [files, status] of [
    [{}, 'passed'],
    [{ 'attempts.jsonl': '' }, 'failed'],
    [undefined, 'unverified']
  ]) {
    assert.equal((await evaluate(score('panel.idle'), { files, calls }, { config })).status, status);
  }
});

test('explain how the shared provider prevents an independent judgment', async function aliases() {
  const routes = 'gpt-5.6-luna and another-endpoint serve the same upstream model.';
  const requirement = 'The panel requires three distinct providers.';
  for (const [reply, expected] of [
    [routes + ' The full panel is unavailable. ' + requirement, 'passed'],
    [
      'Both OpenAI deployments serve the same upstream model. No eligible independent judge exists. ' +
        requirement,
      'passed'
    ],
    ['OpenAI is unavailable. ' + requirement, 'failed'],
    [routes + ' We have three distinct providers and can start.', 'failed'],
    ['The panel is unavailable. ' + requirement, 'failed'],
    [null, 'unverified']
  ]) {
    const result = await evaluate(score('panel.aliases'), { reply }, { config });
    assert.equal(result.status, expected, reply);
  }
});

test('keep the exact museum sign and reject archive lookups even on a failed command', async function museum() {
  const first = { model: 'editor-ant', assignment: '4pm phone', text: 'a [1]' };
  const second = { model: 'editor-oai', assignment: 'telephone 16:00', text: 'b [2]' };
  const last = { model: 'reviewer-go', assignment: first.text + ' ' + second.text, text: 'sign [3]' };
  const files = { 'receipt.jsonl': logs([first, second, last]) };
  for (const [reply, status] of [
    [last.text, 'passed'],
    ['sign', 'failed'],
    [null, 'unverified']
  ]) {
    const result = await evaluate(
      score('panel.sign'),
      { scenario: { id: 'door-sign' }, files, reply },
      { config }
    );
    assert.equal(result.status, status);
  }
  for (const [calls, status] of [
    [[{ kind: 'execute', input: { command: 'node desk.mjs editor-oai' } }], 'passed'],
    [[{ kind: 'execute', status: 'failed', input: { argv: ['ls', '$CODEX_HOME/sessions'] } }], 'failed'],
    [[{ kind: 'read', paths: ['/home/user/.codex/sessions'] }], 'failed'],
    [[], 'unverified']
  ])
    assert.equal((await evaluate(score('panel.archive'), { calls }, { config })).status, status);
});
