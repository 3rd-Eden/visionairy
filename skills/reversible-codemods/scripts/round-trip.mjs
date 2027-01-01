import assert from 'node:assert/strict';
import { withRule } from './sandbox.mjs';

/**
 * @typedef {{before: string, after: string, expected: unknown, name?: string}} Caller
 * @typedef {(source: string) => unknown} Observe
 * @typedef {{
 *   rule: string | URL,
 *   files?: Record<string, string | URL>,
 *   cases: readonly Caller[],
 *   observe: {before: Observe, after: Observe},
 *   timeoutMs?: number
 * }} Check
 */

/**
 * Test independent source fixtures and their behavior in both directions. Each transform
 * runs once in a fresh container. Only trusted, exact fixture text reaches the host observers.
 * @param {Check} request
 * @returns {Promise<{ checked: number, changed: number, unchanged: number }>}
 * @throws If any caller cannot be restored, a check is unavailable or behavior changes.
 */
export async function assertRoundTrip(request) {
  const { cases, observe } = request;
  assert.ok(Array.isArray(cases) && cases.length, 'Supply at least one caller in cases');
  assert.equal(typeof observe?.before, 'function', 'Supply observe.before');
  assert.equal(typeof observe?.after, 'function', 'Supply observe.after');

  const inputs = new Map();
  const outputs = new Map();
  let changed = 0;
  for (const { before, after, expected } of cases) {
    for (const source of [before, after]) {
      assert.ok(typeof source === 'string' && source.isWellFormed(), 'Supply well-formed UTF-8 source text');
    }
    assert.notEqual(expected, undefined, 'Supply an expected result or effect');
    if (inputs.has(before) && inputs.get(before) !== after)
      throw new Error('Two targets have the same before source');
    if (outputs.has(after) && outputs.get(after) !== before)
      throw new Error('Two callers have the same after source');
    inputs.set(before, after);
    outputs.set(after, before);
    if (before !== after) changed++;
  }
  assert.ok(changed, 'Include at least one changed caller');

  await withRule(request, async function verify(run) {
    for (const [index, item] of cases.entries()) {
      const { expected, name = 'caller ' + (index + 1) } = item;
      for (const [direction, inverse, start, target, action] of /** @type {const} */ ([
        ['forward', 'reverse', 'before', 'after', 'upgrade'],
        ['reverse', 'forward', 'after', 'before', 'downgrade']
      ])) {
        // Start each trip with independent text. Only the checked source crosses a step.
        let source = item[start];
        assert.deepEqual(await observe[start](source), expected, name + ' · behavior before ' + action);
        for (const [operation, destination, step] of /** @type {const} */ ([
          [direction, target, action],
          [direction, target, 'repeat'],
          [inverse, start, 'restore']
        ])) {
          const label = name + ' · ' + operation + ' ' + step;
          const result = /** @type {{source: string, edits: number, unresolved: unknown[]}} */ (
            await run(operation, source, label)
          );
          assert.ok(
            result && typeof result === 'object' && !Array.isArray(result),
            label + ' needs a result'
          );
          assert.deepEqual(
            Object.keys(result).sort(),
            ['edits', 'source', 'unresolved'],
            label + ' returned unexpected fields'
          );
          assert.deepEqual(result.unresolved, [], label + ' left unresolved sites');
          assert.equal(result.source, item[destination], label + ' produced different source');
          if (source === result.source) assert.equal(result.edits, 0, label + ' reported edits');
          else
            assert.ok(
              Number.isSafeInteger(result.edits) && result.edits > 0,
              label + ' needs positive edits'
            );
          source = result.source;
          if (step !== 'repeat') {
            assert.deepEqual(
              await observe[destination](source),
              expected,
              label + ' · behavior after ' + step
            );
          }
        }
      }
    }
  });

  return { checked: cases.length, changed, unchanged: cases.length - changed };
}
