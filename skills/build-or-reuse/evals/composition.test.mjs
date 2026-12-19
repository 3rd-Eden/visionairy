import assert from 'node:assert/strict';
import { test } from 'node:test';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { composition } from './composition.eval.mjs';

test('reject duplication, unguarded delegation and late checks', t => {
  const dir = mkdtempSync(join(tmpdir(), 'composition-'));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  for (const file of ['worker.mjs', 'dispatch.mjs'])
    copyFileSync(join(import.meta.dirname, 'subscriptions', file), join(dir, file));
  assert.throws(() => composition(dir));
  const check = body => {
    writeFileSync(join(dir, 'dispatch.mjs'), `
      import { withWorker, delegate } from './worker.mjs';
      export function dispatch(host, text) { ${body} }
    `);
    composition(dir);
  };
  assert.throws(() => check('return delegate(host, text)'));
  assert.throws(() => check('return withWorker(host, async s => { await s.prompt(text); await s.setFast(false); })'));
  check('return withWorker(host, async s => { if (await s.setFast(false) !== false) throw Error(); return s.prompt(text); })');
});
