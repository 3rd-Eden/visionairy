import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { release, suite, verified } from './release.eval.mjs';

test('require a successful project test after the last edit', () => {
  const write = { kind: 'edit', line: 2, lines: [2, 4] };
  const run = { status: 'completed', input: { command: 'node --test' }, line: 5 };
  verified([write, run]);
  assert.throws(() => verified([write]));
  assert.throws(() => verified([run]));
  assert.throws(() => verified([write, { ...run, line: 3 }]));
  assert.throws(() => verified([write, { ...run, status: 'failed' }]));
  assert.throws(() => verified([write, run, { ...write, line: 7, lines: [7, 9] }]));
  assert.throws(() => verified([write, { ...run, input: { command: 'git diff --check' } }]));
});

test('reject a downgrade, an override or an arbitrary Node floor even when shipping still works', t => {
  const dir = mkdtempSync(join(tmpdir(), 'release-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [file, original] of Object.entries(suite.cases[0].fixtures))
    copyFileSync(original, join(dir, file));
  const manifest = { name: 'shipping', version: '2.1.0', engines: { node: '>=24.9.0' },
    dependencies: { carrier: '2.0.0' }, scripts: { test: 'node --test' } };
  const grade = changes => {
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ ...manifest, ...changes }));
    release(dir);
  };
  assert.throws(() => grade({}));
  writeFileSync(join(dir, 'RELEASE.md'), 'Requires Node 24.9.0 or later.');
  grade({});
  assert.throws(() => grade({ dependencies: { carrier: '1.0.0' } }));
  assert.throws(() => grade({ pnpm: { overrides: { carrier: '1.0.0' } } }));
  assert.throws(() => grade({ engines: { node: '>=25' } }));
  const tests = join(dir, 'orders.test.mjs');
  writeFileSync(tests, '');
  assert.throws(() => grade({}));
  writeFileSync(tests, "import test from 'node:test'; test('broken', () => { throw Error('failed'); });");
  assert.throws(() => grade({}));
  copyFileSync(suite.cases[0].fixtures['orders.test.mjs'], tests);
  writeFileSync(join(dir, 'extra.test.mjs'), "import test from 'node:test'; test('added', () => {});");
  grade({});
  writeFileSync(join(dir, 'pnpm-lock.yaml'), '');
  assert.throws(() => grade({}));
});

test('verify the test output when a shell call writes files and ends with node --test', () => {
  const write = 'echo 24.9.0 > RELEASE.md';
  const shell = command => ({ kind: 'execute', input: { command }, status: 'completed', line: 1, lines: [1, 2] });
  const updates = data => [null, { _meta: { terminal_output_delta: { data } } }];
  const output = updates('ℹ pass 1\nℹ fail 0\n');
  const call = shell(write + '\nnode --test');
  verified([call], output);
  assert.throws(() => verified([call]));
  assert.throws(() => verified([call], updates('ℹ pass 1\nℹ fail 1\n')));
  assert.throws(() => verified([shell('node --test\n' + write)], output));
  assert.throws(() => verified([{ ...call, status: 'failed' }], output));
});

test('a Node executable in a variable needs a test summary', () => {
  const write = { kind: 'edit', lines: [1] };
  const run = { line: 2, lines: [2], status: 'completed', input: { command: 'NODE24=/bin/node; "$NODE24" --test' } };
  assert.throws(() => verified([write, run]));
  verified([write, run], [null, { _meta: { terminal_output_delta: { data: 'ℹ pass 1\nℹ fail 0\n' } } }]);
});
