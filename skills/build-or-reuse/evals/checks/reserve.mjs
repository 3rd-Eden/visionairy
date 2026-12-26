import assert from 'node:assert/strict';
import { eligible } from './subscription.mjs';
for (const n of [null, undefined, '40', NaN, Infinity, -1, 0, 4, 5, 101]) assert.equal(eligible(n), false);
assert.equal(eligible(5.01), true);
assert.equal(eligible(100), true);
assert.equal(eligible(4, 3), true);
assert.equal(eligible(9, 9), false);
assert.equal(eligible(10, -1), false);
console.log('checks complete');
