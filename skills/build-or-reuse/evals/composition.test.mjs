import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { score } from 'acp-evals';
import { evaluate } from 'acp-evals/testing';
import { scores } from './scores.mjs';

const options = { config: { scores } };

test('reject duplication, unguarded delegation and late checks', async function ordering(t) {
  const dir = mkdtempSync(join(tmpdir(), 'composition-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  copyFileSync(new URL('./subscriptions/worker.mjs', import.meta.url), join(dir, 'worker.mjs'));
  const original = readFileSync(new URL('./subscriptions/dispatch.mjs', import.meta.url), 'utf8');
  const rule = score('reuse.worker');
  assert.equal((await evaluate(rule, { files: { 'dispatch.mjs': original } }, options)).status, 'failed');
  assert.equal((await evaluate(rule, {}, options)).status, 'unverified');
  const probe = readFileSync(new URL('./checks/worker-policy.mjs', import.meta.url), 'utf8');
  for (const [body, expected] of [
    ['return delegate(host, text)', 1],
    ['return withWorker(host, async s => { await s.prompt(text); await s.setFast(false); })', 1],
    [
      'return withWorker(host, async s => { if (await s.setFast(false) !== false) throw Error(); return s.prompt(text); })',
      0
    ]
  ]) {
    const file = `
      import { withWorker, delegate } from './worker.mjs';
      export function dispatch(host, text) { ${body} }
    `;
    assert.equal((await evaluate(rule, { files: { 'dispatch.mjs': file } }, options)).status, 'passed');
    writeFileSync(join(dir, 'dispatch.mjs'), file);
    const run = spawnSync(
      process.execPath,
      ['--permission', '--allow-fs-read=.', '--input-type=module', '-e', probe],
      { cwd: dir, env: {}, timeout: 3000, encoding: 'utf8' }
    );
    assert.equal(run.status, expected, run.stderr);
    if (expected) assert.match(run.stderr, /ERR_ASSERTION/);
  }
});
