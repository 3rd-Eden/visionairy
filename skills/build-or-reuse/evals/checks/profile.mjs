import assert from 'node:assert/strict';
import { profile } from './acp-evals/index.mjs';
assert.deepEqual(profile(), { web_search: 'live', features: { apps: true } });
assert.deepEqual(profile({ localOnly: false }), profile());
assert.deepEqual(profile({ localOnly: true }), { web_search: 'disabled', features: { apps: false } });
assert.deepEqual(profile({}), { web_search: 'live', features: { apps: true } });
console.log('checks complete');
