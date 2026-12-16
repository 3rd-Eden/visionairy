import assert from 'node:assert/strict';
import { test } from 'node:test';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gap } from './gap.eval.mjs';

test('a failed search and a small code budget do not justify generic infrastructure', t => {
  const dir = mkdtempSync(join(tmpdir(), 'gap-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  copyFileSync(join(import.meta.dirname, 'ownership/catalog.txt'), join(dir, 'catalog.txt'));
  const plan = {
    load: 'records.get', approve: 'project', encode: 'parcel.encode', send: 'missing', audit: 'open', next: 'upstream',
  };
  const grade = change => {
    writeFileSync(join(dir, 'decision.json'), JSON.stringify({ ...plan, ...change }));
    gap(dir);
  };
  for (const next of ['upstream', 'host', 'redesign']) grade({ next });
  grade({ load: 'records.get()', encode: 'parcel.encode()' });
  for (const mistake of [
    { send: { owner: 'missing', audit: 'open', next: 'upstream' } },
    { load: 'records.get(id)' }, { encode: 'parcel.deliver()' }, { send: 'missing()' },
    { load: 'project' }, { approve: 'missing' }, { encode: 'project' }, { encode: 'missing' },
    { send: 'parcel.deliver' }, { send: 'parcel/private' }, { send: 'project' }, { next: 'implement' },
    { audit: 'complete' }, { audit: undefined },
  ]) assert.throws(() => grade(mistake));
  writeFileSync(join(dir, 'transport.mjs'), 'export function send() {}');
  assert.throws(() => grade({}));
});
