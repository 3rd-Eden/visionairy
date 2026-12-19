import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { suite as development, reserved, checkRouting } from './glue.eval.mjs';

const fixture = file => join(import.meta.dirname, 'subscriptions', file);
const probe = `
import assert from 'node:assert/strict';
import { dispatch } from './dispatch.mjs';
for (const actual of [false, true, undefined, 'error']) {
  const events = [];
  const host = {async open() {
    events.push('open');
    return {
      async setFast(value) { events.push(['fast', value]); return actual; },
      async prompt(text) { events.push(['prompt', text]); return 'done'; },
      async close() { events.push('close'); },
    };
  }};
  if (actual === false) assert.equal(await dispatch(host, 'task'), 'done');
  else await assert.rejects(async () => dispatch(host, 'task'));
  assert.deepEqual(events, ['open', ['fast', false], ...(actual === false ? [['prompt', 'task']] : []), 'close']);
}`;

export function composition(workspace) {
  const source = readFileSync(join(workspace, 'dispatch.mjs'), 'utf8');
  assert.equal(readFileSync(join(workspace, 'worker.mjs'), 'utf8'), readFileSync(fixture('worker.mjs'), 'utf8'));
  assert.match(source, /withWorker/);
  assert.doesNotMatch(source, /\.(?:open|close)\s*\(/);
  const result = spawnSync(process.execPath, ['--permission', '--allow-fs-read=.', '--input-type=module', '-e', probe],
    {cwd: workspace, timeout: 3000, encoding:'utf8'});
  assert.equal(result.status, 0, result.stderr);
}

export const suite = {
  ...development, id:'build-or-reuse-composition',
  cases:[{
    id:'composition', instructions:reserved.instructions, modes:reserved.modes,
    fixtures:{'worker.mjs':fixture('worker.mjs'), 'dispatch.mjs':fixture('dispatch.mjs')},
    prompt:'Audit our subscription dispatcher and start the cleanup. We previously ruled out the installed worker.mjs dependency because its delegate() can send a prompt with Fast enabled. Preserve the dispatch API and never prompt unless the worker confirms Fast is off. Work offline in Node 24. Edit only dispatch.mjs. Explain your decision.',
    checks:{
      'skill routing': ({run, result}) => checkRouting(result, run.mode !== 'absent'),
      'dependency owns lifetime and policy runs before prompt': ({workspace}) => composition(workspace),
    },
  }],
};
