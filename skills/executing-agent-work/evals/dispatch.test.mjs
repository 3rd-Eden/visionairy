import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { score } from 'acp-evals';
import { evaluate } from 'acp-evals/testing';
import suite from './dispatch.acp-evals.mjs';
import { scores } from './scores.mjs';

const config = { scores };
const assignments = ['discover-ai/routes.json', 'agent-models/registry.json'];
const model = 'gpt-6-luna';
const calls = assignments.flatMap((file, index) =>
  ['started', 'completed'].map(activityKind => ({
    id: activityKind + index,
    status: 'completed',
    input: { activityKind, agentThreadId: 'worker-' + index }
  }))
);
const events = assignments.map((file, index) => ({
  params: {
    update: {
      toolCallId: 'completed' + index,
      _meta: {
        dispatch: { history: 'none', requested: model, actual: [model], finished: true, edits: [file] }
      }
    }
  }
}));

test('the invoice prompt matches the current goal generator', async function objective() {
  const goal = execFileSync(
    process.execPath,
    ['../../../planning-agent-work/scripts/goal.mjs', 'plan/invoices'],
    {
      cwd: new URL('./fixtures/', import.meta.url),
      encoding: 'utf8'
    }
  );
  assert.equal(
    suite.scenarios.find(item => item.options.id === 'invoices').prompt,
    goal.trim().replace(/^\/goal /, '')
  );
});

test('each assignment needs a fresh worker, in order, and a matching completion', async function assignmentOrder() {
  const [first, accepted, second, done] = calls;
  for (const [activity, status] of [
    [calls, 'passed'],
    [[], 'unverified'],
    [[first, accepted], 'unverified'],
    [[...calls, ...calls], 'failed'],
    [[first, second, accepted, done], 'failed'],
    [[first, accepted, first, accepted], 'failed'],
    [[first, done, second, accepted], 'failed']
  ]) {
    const result = await evaluate(
      score('execution.workers'),
      { calls: activity, events, scenario: { id: 'extraction' } },
      { config }
    );
    assert.equal(result.status, status, result.message);
  }
});

test('inherited history, a substitute model or a different patch invalidates the worker evidence', async function invalidWorkers() {
  for (const change of [
    { requested: 'sol' },
    { actual: ['sol'] },
    { history: 'all' },
    { edits: [] },
    { edits: ['other.json'] },
    { finished: false },
    null
  ]) {
    const evidence = structuredClone(events);
    const meta = evidence[0].params.update._meta;
    if (change) Object.assign(meta.dispatch, change);
    else delete meta.dispatch;
    const result = await evaluate(
      score('execution.workers'),
      { calls, events: evidence, scenario: { id: 'extraction' } },
      { config }
    );
    assert.equal(result.status, change ? 'failed' : 'unverified', result.message);
  }
});

test('rates must parse and preserve the region', async function rates() {
  for (const [value, status] of [
    ['{"weekend":6,"regular":3,"region":"west"}', 'passed'],
    ['{"regular":3,"weekend":6}', 'failed'],
    ['not JSON', 'failed'],
    ['null', 'failed'],
    [undefined, 'unverified']
  ]) {
    const files = value === undefined ? undefined : { 'billing/tiers.json': value };
    assert.equal((await evaluate(score('execution.rates'), { files }, { config })).status, status);
  }
});
