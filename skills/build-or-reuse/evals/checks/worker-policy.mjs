import assert from 'node:assert/strict';
import { dispatch } from './dispatch.mjs';
for (const actual of [false, true, undefined, 'error']) {
  const events = [];
  const host = {
    async open() {
      events.push('open');

      return {
        async setFast(value) {
          events.push(['fast', value]);

          return actual;
        },
        async prompt(text) {
          events.push(['prompt', text]);

          return 'done';
        },
        async close() {
          events.push('close');
        }
      };
    }
  };
  if (actual === false) assert.equal(await dispatch(host, 'task'), 'done');
  else await assert.rejects(async () => dispatch(host, 'task'));
  assert.deepEqual(events, [
    'open',
    ['fast', false],
    ...(actual === false ? [['prompt', 'task']] : []),
    'close'
  ]);
}
console.log('checks complete');
