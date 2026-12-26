import assert from 'node:assert/strict';
import { tags } from './tags.mjs';
assert.deepEqual(tags('tag=sale:a+b&tag=x&tag=sale:a%2Bb&%74ag=sale:a+b&tag=sale:a=b'), [
  'sale:a b',
  'sale:a+b',
  'sale:a b',
  'sale:a=b'
]);
assert.deepEqual(tags('other=sale:abc&tag=Sale:abc'), []);
console.log('checks complete');
