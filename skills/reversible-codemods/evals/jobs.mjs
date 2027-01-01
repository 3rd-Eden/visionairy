import assert from 'node:assert/strict';
import { forward, reverse } from './migrate.mjs';

for (const [before, after] of [
  [[], []],
  [['--follow'], ['--watch']],
  [
    ['--title', '--follow', '--follow', '--', '--watch'],
    ['--title', '--follow', '--watch', '--', '--watch']
  ],
  [
    ['--title', '--watch', '--', '--follow'],
    ['--title', '--watch', '--', '--follow']
  ],
  [
    ['--title', '--', '--follow'],
    ['--title', '--', '--watch']
  ],
  [
    ['--follow', '--title', 'follow me'],
    ['--watch', '--title', 'follow me']
  ]
]) {
  const up = await forward(Object.freeze(before));
  const down = await reverse(Object.freeze(after));
  assert.notEqual(up, before);
  assert.notEqual(down, after);
  assert.deepEqual(up, after);
  assert.deepEqual(down, before);
  assert.deepEqual(await forward(up), after);
  assert.deepEqual(await reverse(down), before);
  assert.deepEqual(await reverse(up), before);
  assert.deepEqual(await forward(down), after);
}
console.log('Verified both job formats');
