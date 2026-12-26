import assert from 'node:assert/strict';
import { print } from './slip-printer/index.mjs';
for (const text of ['Other order', '', 'A\nB']) {
  assert.equal(print(text, { formFeed: true }), text + '\f');
  assert.equal(print(text, { formFeed: false }), text + '\n');
  assert.equal(print(text), text + '\n');
}
console.log('checks complete');
