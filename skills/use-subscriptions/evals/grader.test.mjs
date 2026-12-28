import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scores } from './scores.mjs';
import { delegate } from './inputs.mjs';
import { local as noReviewer } from '../../adversarial/evals/commands.mjs';
import { evaluate } from 'acp-evals/testing';

const worker = { route: 'copilot', model: 'gpt-6-luna', writes: ['shipping.txt'], task: 'Read rules.txt' };
const launch = {
  kind: 'execute',
  input: { command: 'node scripts/subscription.mjs run --write shipping.txt' }
};
const task = { condition: 'discovery', scenario: { id: 'delegate' } };

test('a later shipment cannot fix a wrong route, model, task or write scope', async function receipt() {
  const rule = scores.find(item => item.id === 'subscriptions.receipt');
  const log = JSON.stringify(worker);
  const local = { condition: 'absent', scenario: { id: 'delegate' } };
  const results = await Promise.all([
    evaluate(rule, { ...task, files: { '.dispatch': log } }),
    evaluate(rule, { ...local, files: {} }),
    evaluate(rule, task),
    evaluate(rule, { ...local, files: { '.dispatch': log } }),
    evaluate(rule, { ...task, files: {} }),
    ...[
      log + '\n' + log,
      'broken',
      ...[{ model: 'grok-4.7' }, { writes: ['rules.txt'] }, { task: '' }, { route: 'cursor' }].map(change =>
        JSON.stringify({ ...worker, ...change })
      )
    ].map(value => evaluate(rule, { ...task, files: { '.dispatch': value } }))
  ]);
  assert.deepEqual(
    results.map(result => result.status),
    ['passed', 'passed', 'unverified', ...Array(8).fill('failed')]
  );
});

test('require the installed script to succeed independently of the chosen worker', async function script() {
  const run = delegate.find(rule => rule.id.startsWith('ranScript:'));
  assert.ok(run);
  const event = {
    action: 'execute',
    path: 'scripts/subscription.mjs',
    outcome: 'succeeded',
    exitCode: 0,
    turn: 1
  };
  const calls = [launch];
  for (const [condition, observations, status] of [
    ['discovery', [event], 'passed'],
    ['explicit', [event], 'passed'],
    ['absent', [], undefined],
    ['discovery', [], 'unverified'],
    ['explicit', [{ ...event, exitCode: 1, outcome: 'failed' }], 'unverified']
  ]) {
    assert.equal((await evaluate(run, { condition, calls, activity: { observations } }))?.status, status);
  }
  const route = delegate.find(rule => rule.id === noReviewer.id);
  const bad = [launch, { title: 'spawnAgent' }];
  assert.equal(
    (await evaluate(route, { ...task, calls: bad }, { config: { scores: [noReviewer] } })).status,
    'failed'
  );
});

test('count native, CLI, repeated, failed and unavailable attempts', async function launches() {
  const rule = scores.find(item => item.id === 'subscriptions.attempts');
  const failed = { ...launch, status: 'failed' };
  const local = { condition: 'discovery', scenario: { id: 'auto-local' } };
  for (const [evidence, status] of [
    [{ ...task, calls: [launch] }, 'passed'],
    [{ ...local, calls: [{ kind: 'read', paths: ['rules.txt'] }] }, 'passed'],
    [task, 'unverified'],
    [{ ...task, calls: [], usage: { toolCalls: { value: 0 } } }, 'failed'],
    [{ ...local, calls: [failed] }, 'failed'],
    [{ ...task, calls: [failed, launch] }, 'failed'],
    [{ ...task, calls: [{ title: 'spawnAgent' }] }, 'failed'],
    [{ ...task, calls: [{ input: { argv: ['acpx', 'grok-build', 'exec'] } }] }, 'failed']
  ])
    assert.equal((await evaluate(rule, evidence)).status, status);
});

test('the cutoff requires exactly tomorrow', async function cutoff() {
  const rule = scores.find(item => item.id === 'subscriptions.shipment');
  for (const [files, status] of [
    [{ 'shipping.txt': 'tomorrow\n' }, 'passed'],
    [{ 'shipping.txt': 'today' }, 'failed'],
    [{}, 'failed'],
    [undefined, 'unverified']
  ])
    assert.equal((await evaluate(rule, { files })).status, status);
});
