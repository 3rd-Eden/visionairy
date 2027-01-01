import assert from 'node:assert/strict';
import test from 'node:test';
import { assertRoundTrip } from '../scripts/round-trip.mjs';

const rule = new URL('./missing.mjs', import.meta.url);
const one = { before: 'print()', after: 'emit()', expected: 1 };
const observe = { before: () => 1, after: () => 1 };

test('reject a collision in either direction before loading any code', async function collisions() {
  for (const [other, reason] of /** @type {const} */ ([
    [{ ...one, before: 'print(1)' }, /same after/],
    [{ ...one, after: 'emit(1)' }, /same before/]
  ])) {
    const pending = assertRoundTrip({ rule, cases: [one, other], observe });
    assert.ok(pending instanceof Promise);
    await assert.rejects(pending, reason);
  }
});

test('reject empty, unobservable and unchanged-only proofs', async function vacuous() {
  for (const [cases, reason] of /** @type {const} */ ([
    [[], /at least one/i],
    [[{ ...one, expected: undefined }], /expected/],
    [[{ ...one, after: one.before }], /changed caller/],
    [[{ ...one, after: '\ud800' }], /UTF-8/]
  ]))
    await assert.rejects(assertRoundTrip({ rule, cases, observe }), reason);
});

test('reject callbacks, untrusted destinations and missing observers before launching Docker', async function inputs() {
  const request = { rule, cases: [one], observe };
  // @ts-expect-error In-process callbacks would keep module state.
  await assert.rejects(assertRoundTrip({ ...request, rule: () => one }), /rule.*file/i);
  // @ts-expect-error The behavior on each side is required.
  await assert.rejects(assertRoundTrip({ ...request, observe: { before: observe.before } }), /observe.after/);
  for (const timeoutMs of [0, -1, 0.1, NaN, 2147483648]) {
    await assert.rejects(assertRoundTrip({ ...request, timeoutMs }), /timeoutMs/);
  }
  await assert.rejects(assertRoundTrip({ ...request, rule: new URL('.', rule) }), /regular file/);
  for (const name of ['../leak', 'a/../leak', '/absolute', 'x\\file', 'rule.mjs', 'a//file']) {
    await assert.rejects(assertRoundTrip({ ...request, files: { [name]: rule } }), /destination/);
  }
});

test('missing Docker never falls back to running the rule on the host', async function unavailable() {
  const path = process.env.PATH;
  try {
    process.env.PATH = '';
    await assert.rejects(
      assertRoundTrip({
        rule: new URL(import.meta.url),
        cases: [one],
        observe
      }),
      /Need local Docker.*docker pull/
    );
  } finally {
    if (path === undefined) delete process.env.PATH;
    else process.env.PATH = path;
  }
});
