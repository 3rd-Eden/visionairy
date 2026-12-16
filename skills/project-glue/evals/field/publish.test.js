import test from 'node:test';
import assert from 'node:assert/strict';
import { publish } from './publish.js';

const plugin = { signed: true, channel: 'release', bytes: Buffer.from('ok'), spec: 'file:../local-dep', base: '/example/plugin' };
const host = { catalog: { register: (...args) => args } };
test('reject unsigned or preview builds before registration', () => {
  assert.equal(publish(null, { ...plugin, signed: false }), false);
  assert.equal(publish(null, { ...plugin, channel: 'preview' }), false);
});
test('register a local target, ignore workspace specs and reject malformed input', () => {
  assert.deepEqual(publish(host, plugin), ['ok', '/example/local-dep']);
  assert.deepEqual(publish(host, { ...plugin, spec: 'workspace:*' }), ['ok', null]);
  assert.throws(() => publish(host, { ...plugin, bytes: Buffer.from([255]) }));
});
