import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import * as acp from 'acp-evals';
import { observe } from '../scripts/run-cases.mjs';

const runner = join(import.meta.dirname, '../scripts/run-cases.mjs');
const yes = { prompt: 'Give me the fare.', activate: true, expect: 'The fare.', includes: ['EUR'] };
const no = { prompt: 'Book my trip.', activate: false, expect: 'Use the travel desk.' };

const destination = '.agents/skills/fare';
const skill = '---\nname: fare\ndescription: Check a fare.\n---\n\nUse the posted fare.\n';

function replay(t, ...updates) {
  const result = mkdtempSync(join(tmpdir(), 'fare-'));
  t.after(() => rmSync(result, { recursive: true, force: true }));
  const sessionId = 'trip';
  const events = [
    { id: 2, method: 'session/prompt', params: { sessionId, prompt: [{ type: 'text', text: yes.prompt }] } },
    ...updates.map(update => ({ method: 'session/update', params: { sessionId, update } })),
    { id: 2, result: { stopReason: 'end_turn' } },
  ];
  writeFileSync(join(result, 'events.jsonl'), events.map(event => JSON.stringify({ jsonrpc: '2.0', ...event })).join('\n'));

  return observe(acp, destination, yes, { result }, skill).read;
}

const command = { sessionUpdate: 'tool_call', toolCallId: 'one', kind: 'execute', status: 'in_progress',
  title: 'cat .agents/skills/fare/SKILL.md; rg --files -g AGENTS.md' };
const output = (data, status, toolCallId = 'one') => ({
  sessionUpdate: 'tool_call_update', toolCallId, status, _meta: { terminal_output_delta: { data } },
});

test('a later search failure preserves the instructions already printed by the same command', async function search(t) {
  assert.equal(replay(t, command, output(skill, 'completed')), true);
  assert.equal(replay(t, command, output(skill.replaceAll('\n', '\r\n'), 'failed')), true);
  assert.equal(replay(t, command, output('files\n' + skill.slice(0, 27), 'in_progress'),
    output(skill.slice(27) + 'No matches\n', 'failed')), true);
});

test('a listing, a failed read and fragments from different commands cannot establish a full shell read', async function partial(t) {
  assert.equal(replay(t, command, output('name: fare\n', 'completed')), false);
  assert.equal(replay(t, command, output('Permission denied\n', 'failed')), false);
  assert.equal(replay(t, command, output(skill.slice(0, 27), 'failed'),
    { ...command, toolCallId: 'two' }, output(skill.slice(27), 'completed', 'two')), false);
});

test('a completed native read still counts without shell output', async function native(t) {
  assert.equal(replay(t, { ...command, kind: 'read', title: 'Read file', status: 'completed',
    locations: [{ path: destination + '/SKILL.md' }] }), true);
});

function setup(t) {
  const root = mkdtempSync(join(tmpdir(), 'starter-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  mkdirSync(join(root, 'evals'));
  writeFileSync(join(root, 'SKILL.md'), 'Calculate the fare.');
  return (cases, ...args) => {
    writeFileSync(join(root, 'evals/cases.json'), JSON.stringify(cases));
    return spawnSync(process.execPath, [runner, root, ...args], { encoding: 'utf8' });
  };
}

test('offline validation never produces live receipts', t => {
  const run = setup(t);
  const result = run([{ ...yes, files: { 'input/fares.txt': '10' }, output: 'fare.md' }, no]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /2 cases.*Live behavior unverified/);
  assert.doesNotMatch(result.stdout, /Recordings|completed/);
});

test('reject incomplete, ambiguous or unsafe inputs before launching agents', t => {
  const run = setup(t);
  for (const cases of [
    [yes], [no], [yes, { ...no, prompt: yes.prompt }], [yes, { ...no, activate: 'false' }],
    [{ ...yes, includes: 'EUR' }, no], [yes, { ...no, expect: '' }],
    [{ ...yes, files: { '../secret': 'x' } }, no], [{ ...yes, output: '/tmp/other' }, no],
  ]) assert.equal(run(cases).status, 2, JSON.stringify(cases));
});

test('validate conversations and scope a development preview without recording', t => {
  const run = setup(t);
  const task = { ...yes, id: 'fare', prompt: undefined, turns: [{ prompt: yes.prompt }, { prompt: 'In euros please.' }] };
  for (const invalid of [{ ...task, prompt: 'extra' }, { ...task, turns: [{}] }, { ...task, turns: [...task.turns, { prompt: '' }] }]) {
    assert.equal(run([invalid, no], '--plan').status, 2);
  }
  assert.equal(run([task, no], '--plan').status, 0);
  const preview = run([task, no], '--iterate', 'fare');
  assert.equal(preview.status, 0, preview.stderr);
  const result = JSON.parse(preview.stdout.split('\n').find(line => line.startsWith('{')));
  assert.equal(result.action, 'preview');
  assert.equal(result.trial.model, 'gpt-6-luna');
  assert.equal(result.prompts_if_recorded, 2);
  assert.doesNotMatch(preview.stdout, /astra/);
  assert.equal(run([task, no], '--iterate', 'missing').status, 2);
  assert.equal(run([task, no], '--iterate', 'fare', '--record', 'unsafe').status, 2);
  assert.equal(run([task, no], '--plan', '--record', 'unsafe').status, 2);
});

test('plan both models offline and reject missing replay inputs without recording', async t => {
  const run = setup(t);
  const plan = run([yes, no], '--plan');
  assert.equal(plan.status, 0, plan.stderr);
  assert.match(plan.stdout, /4 trials.*gpt-6-luna.*gpt-6.3-astra/);
  const missing = run([yes, no], '--recordings', join(tmpdir(), 'missing-' + process.pid));
  assert.equal(missing.status, 2);
  assert.match(missing.stderr, /suite.json|recordings/);
  assert.doesNotMatch(missing.stdout, /Recordings /);
  assert.equal(run([yes, no], '--record', 'out', '--ci-only').status, 2);
});

test('the repository entry points stay offline without an explicit recording request', async t => {
  const repository = join(import.meta.dirname, '../../..');
  const cwd = mkdtempSync(join(tmpdir(), 'offline-'));
  t.after(() => rmSync(cwd, { force: true, recursive: true }));
  function run(script, ...args) {
    return spawnSync(process.execPath, [join(repository, script), ...args], { cwd, encoding: 'utf8', env: { ...process.env, EVAL_MODEL: 'gpt-6.3-astra' } });
  }
  for (const file of ['installed', 'run']) {
    const result = run('skills/synthetic-developer-testing/evals/' + file + '.mjs');
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Offline grader checked/);
  }
  const suite = join(repository, 'skills/agent-setup/evals/routing/routing.eval.mjs');
  const plan = run('scripts/eval.mjs', 'plan', suite);
  assert.equal(plan.status, 0, plan.stderr);
  for (const model of ['gpt-6-luna', 'gpt-6.3-astra']) {
    assert.ok(plan.stdout.includes('root-baseline-correction codex ' + model + ' absent 1'));
  }
  assert.equal(run('scripts/eval.mjs', 'run', suite).status, 2);
  assert.equal(run('scripts/eval.mjs', 'iterate', suite, '--record', '--model=gpt-6.3-astra').status, 2);
  assert.equal(run('scripts/eval.mjs', 'record', suite, '--configuration=astra').status, 2);
});

test('an incomplete cache cannot trigger a new recording', async t => {
  const cwd = mkdtempSync(join(tmpdir(), 'incomplete-'));
  t.after(() => rmSync(cwd, { force: true, recursive: true }));
  mkdirSync(join(cwd, '.cache/visionairy/fare'), { recursive: true });
  mkdirSync(join(cwd, 'fare/evals'), { recursive: true });
  writeFileSync(join(cwd, 'fare/SKILL.md'), skill);
  writeFileSync(join(cwd, 'fare/evals/cases.json'), JSON.stringify([yes, no]));
  const result = spawnSync(process.execPath, [runner, 'fare'], { cwd, encoding: 'utf8' });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /Missing recordings/);
  assert.doesNotMatch(result.stdout, /Recordings |completed/);
});
