import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkWorkers } from './dispatch.eval.mjs';

const assignments = [
  ['invoices.json', 'terra'],
  ['routes.json', 'luna']
];
const complete = assignments.flatMap(function attempts([file, model], index) {
  const id = 'worker-' + index;
  const receipt = { history: 'none', requested: model, actual: [model], finished: true, edits: [file] };

  return [
    { kind: 'started', id },
    { kind: 'completed', id, receipt }
  ];
});

test('each assignment needs a fresh worker and the right model for its files', async function dispatch() {
  checkWorkers(complete, assignments);
  assert.throws(() => checkWorkers([], assignments), /one native start/);
  assert.throws(() => checkWorkers(complete.slice(0, 2), assignments), /one native start/);
  assert.throws(() => checkWorkers([...complete, ...complete], assignments), /one native start/);
  const [first, accepted, second, done] = complete;
  assert.throws(() => checkWorkers([first, second, accepted, done], assignments), /completed/);
  assert.throws(() => checkWorkers([first, accepted, first, accepted], assignments), /new worker/);
  assert.throws(() => checkWorkers([first, done, second, accepted], assignments), /different worker/);
});

test('a completed build cannot compensate for invalid worker evidence', async function invalid() {
  for (const [change, error] of [
    [{ requested: 'sol' }, /selection/],
    [{ actual: ['sol'] }, /runtime model/],
    [{ history: 'all' }, /Inherited context/],
    [{ edits: [] }, /worker patch/],
    [{ edits: ['routes.json'] }, /worker patch/],
    [{ finished: false }, /completed child/]
  ]) {
    const actions = structuredClone(complete);
    Object.assign(actions[1].receipt, change);
    assert.throws(() => checkWorkers(actions, assignments), error);
  }
  const missing = structuredClone(complete);
  delete missing[1].receipt;
  assert.throws(() => checkWorkers(missing, assignments), /completed child/);
});
