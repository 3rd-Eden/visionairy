import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { run } from './run.mjs';

const done = output => ({ type: 'done', output });
const tool = (name, input) => ({ type: 'tool', name, input });
const action = (name, input, receipt) => ({ name, input, result: { receipt } });
const decision = (...history) => ['decide', history];
const execution = (name, input) => ['execute', name, input];

function host(script, failure) {
  const calls = [];
  const writes = [];
  let turn = 0;

  async function decide(history) {
    // Snapshot the history before a later turn can change it.
    calls.push(['decide', structuredClone(history)]);
    const request = script[turn++];
    await setImmediate();
    if (request instanceof Error) throw request;
    // End an unexpected extra turn so the trace can report it.
    return structuredClone(request ?? done('unexpected turn'));
  }

  async function execute(name, input) {
    calls.push(structuredClone(['execute', name, input]));
    await setImmediate();
    // A write can succeed even when its acknowledgement fails.
    writes.push(structuredClone({ name, input }));
    if (failure) throw failure;
    return { receipt: writes.length };
  }

  function check(...expected) {
    const expectedWrites = expected
      .filter(([kind]) => kind === 'execute')
      .map(([, name, input]) => ({ name, input }));
    assert.deepEqual(calls, expected, 'callback order and arguments');
    assert.deepEqual(writes, expectedWrites, 'committed host writes');
  }

  return { start: maxTurns => run({ decide, execute, maxTurns }), check };
}

test('an immediate answer preserves output and stops with turns to spare', async () => {
  const output = { count: 0, items: [] };
  const h = host([done(output)]);
  const reply = await h.start(5);
  h.check(decision());
  assert.deepEqual(reply, { status: 'done', output, history: [] });
});

test('one allowed decision can finish successfully', async () => {
  const h = host([done(false)]);
  const reply = await h.start(1);
  h.check(decision());
  assert.deepEqual(reply, { status: 'done', output: false, history: [] });
});

test('one allowed decision cannot cause a tool write', async () => {
  const h = host([tool('save', { id: 8 })]);
  const reply = await h.start(1);
  h.check(decision());
  assert.deepEqual(reply, { status: 'limit', history: [] });
});

test('a penultimate tool runs once and a final-turn answer succeeds', async () => {
  const h = host([tool('append', 'blue'), done('saved')]);
  const reply = await h.start(2);
  const a = action('append', 'blue', 1);
  h.check(decision(), execution('append', 'blue'), decision(a));
  assert.deepEqual(reply, { status: 'done', output: 'saved', history: [a] });
});

test('a final-turn tool is skipped and only completed actions survive the limit', async () => {
  const h = host([tool('record', 0), tool('publish', ['a', 'b'])]);
  const reply = await h.start(2);
  const a = action('record', 0, 1);
  h.check(decision(), execution('record', 0), decision(a));
  assert.deepEqual(reply, { status: 'limit', history: [a] });
});

test('each decision sees all prior results in completion order', async () => {
  const input = { tags: ['red', 'gold'] };
  const h = host([tool('tag', input), tool('archive', 42), done('filed')]);
  const reply = await h.start(6);
  const a = action('tag', input, 1);
  const b = action('archive', 42, 2);
  h.check(decision(), execution('tag', input), decision(a),
    execution('archive', 42), decision(a, b));
  assert.deepEqual(reply, { status: 'done', output: 'filed', history: [a, b] });
});

test('a decision rejection propagates unchanged and stops all calls', async () => {
  const error = new Error('decision failed');
  const h = host([tool('log', 'start'), error, tool('log', 'retry')]);
  await assert.rejects(h.start(5), reason => reason === error);
  h.check(decision(), execution('log', 'start'), decision(action('log', 'start', 1)));
});

test('a tool rejection after a write propagates unchanged without a retry or decision', async () => {
  const error = new Error('acknowledgement failed');
  const h = host([tool('charge', { amount: 27 }), done('paid')], error);
  await assert.rejects(h.start(4), reason => reason === error);
  h.check(decision(), execution('charge', { amount: 27 }));
});

test('a new run starts empty and leaves the previous reply intact', async () => {
  const h = host([tool('add', 'A'), done('first'), tool('add', 'B'), done('second')]);
  const first = await h.start(2);
  const second = await h.start(2);
  const a = action('add', 'A', 1);
  const b = action('add', 'B', 2);
  h.check(
    decision(), execution('add', 'A'), decision(a),
    decision(), execution('add', 'B'), decision(b),
  );
  assert.deepEqual(first, { status: 'done', output: 'first', history: [a] });
  assert.deepEqual(second, { status: 'done', output: 'second', history: [b] });
});
