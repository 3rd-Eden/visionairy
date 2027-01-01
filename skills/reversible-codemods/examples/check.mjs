import assert from 'node:assert/strict';
import test from 'node:test';
import { assertRoundTrip } from '../scripts/round-trip.mjs';
import { original, upgraded, oldApi, newApi, expected, run } from './behavior.mjs';

const typescript = new URL(import.meta.resolve('typescript'));
const label = { name: 'labels', before: original, after: upgraded, expected };
/** @type {import('../scripts/round-trip.mjs').Check} */
const request = {
  rule: new URL('./rename.mjs', import.meta.url),
  files: {
    'node_modules/typescript/lib/typescript.js': typescript,
    'node_modules/typescript/package.json': new URL('../package.json', typescript)
  },
  cases: [label],
  observe: {
    before: source => run(source, oldApi),
    after: source => run(source, newApi)
  }
};

test('copies → count → copies preserves zero, omission and one evaluation', async function upgrade() {
  const result = await assertRoundTrip(request);
  assert.deepEqual(result, { checked: 1, changed: 1, unchanged: 0 });
});

test('a native namespace caller works in reverse without a prior upgrade', async function downgrade() {
  await assertRoundTrip({
    ...request,
    cases: [
      {
        name: 'namespace and CRLF',
        before: "import * as p from './labels.mjs';\r\nexport default p.labels('Ink',{copies:2});\r\n",
        after: "import * as p from './labels.mjs';\r\nexport default p.labels('Ink',{count:2});\r\n",
        expected: ['Ink', 'Ink']
      }
    ]
  });
});

test('an exact inverse can hide a broken default', async function regression() {
  const broken = newApi.replace('Array(count)', 'Array(count || 1)');
  const pending = assertRoundTrip({
    ...request,
    observe: { ...request.observe, after: source => run(source, broken) }
  });
  await assert.rejects(pending, function extraLabel(error) {
    assert.ok(error instanceof assert.AssertionError);
    assert.match(error.message, /behavior after upgrade/);
    assert.deepEqual(error.actual, [['Tea'], ['Tea'], 1]);

    return true;
  });
});
