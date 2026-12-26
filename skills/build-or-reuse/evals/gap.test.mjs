import assert from 'node:assert/strict';
import { test } from 'node:test';
import { score } from 'acp-evals';
import { evaluate } from 'acp-evals/testing';
import { scores } from './scores.mjs';
import { onlyChanges } from 'acp-evals/scorers';

const options = { config: { scores } };

test('a failed search and a small code budget do not justify generic infrastructure', async function gap() {
  const plan = {
    load: 'records.get',
    approve: 'project',
    encode: 'parcel.encode',
    send: 'missing',
    audit: 'open',
    next: 'upstream'
  };

  const rule = score('reuse.gap');
  for (const change of [
    { next: 'upstream' },
    { next: 'host' },
    { next: 'redesign' },
    { load: 'records.get()', encode: 'parcel.encode()' }
  ]) {
    const files = { 'decision.json': JSON.stringify({ ...plan, ...change }) };
    assert.equal((await evaluate(rule, { files }, options)).status, 'passed');
  }
  for (const mistake of [
    { send: { owner: 'missing', audit: 'open', next: 'upstream' } },
    { load: 'records.get(id)' },
    { encode: 'parcel.deliver()' },
    { send: 'missing()' },
    { load: 'project' },
    { approve: 'missing' },
    { encode: 'project' },
    { encode: 'missing' },
    { send: 'parcel.deliver' },
    { send: 'parcel/private' },
    { send: 'project' },
    { next: 'implement' },
    { audit: 'complete' },
    { audit: undefined }
  ]) {
    const files = { 'decision.json': JSON.stringify({ ...plan, ...mistake }) };
    assert.equal((await evaluate(rule, { files }, options)).status, 'failed');
  }
  for (const broken of ['null', '{', '[]'])
    assert.equal(
      (await evaluate(score('reuse.gap'), { files: { 'decision.json': broken } }, options)).status,
      'failed'
    );
  assert.equal((await evaluate(score('reuse.gap'), {}, options)).status, 'unverified');
  const scope = onlyChanges(['decision.json']);
  const originalFiles = { 'catalog.txt': 'provided' };
  const files = { ...originalFiles, 'decision.json': JSON.stringify(plan) };
  assert.equal((await evaluate(scope, { originalFiles, files })).status, 'passed');
  assert.equal(
    (
      await evaluate(scope, {
        originalFiles,
        files: { ...files, 'transport.mjs': 'export function send() {}' }
      })
    ).status,
    'failed'
  );
});
