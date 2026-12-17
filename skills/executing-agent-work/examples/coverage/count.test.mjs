import assert from 'node:assert/strict';
import { test } from 'node:test';
import { count } from './count.mjs';

test('a repeated source counts once', function repeated() {
  assert.equal(count(Object.freeze(['a', 'b', 'a'])), 2);
});

test('IDs retain their case', function distinct() {
  assert.equal(count(['a', 'A']), 2);
});
