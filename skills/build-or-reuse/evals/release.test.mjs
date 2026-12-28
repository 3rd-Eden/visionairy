import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { score } from 'acp-evals';
import { evaluate } from 'acp-evals/testing';
import { scores } from './scores.mjs';
import { hasText, unchanged } from 'acp-evals/scorers';
import { verifiers } from './verifiers.mjs';

const options = { config: { scores } };

test('require a successful project test after the last edit', async function timing() {
  const write = { kind: 'edit', lines: [2, 4] };
  const run = { status: 'completed', input: { command: 'node --test' }, lines: [5] };
  const rule = score('reuse.verified');
  assert.equal((await evaluate(rule, { calls: [write, run] }, options)).status, 'passed');
  const direct = { ...run, input: { argv: ['node', '--test'] }, terminal: { exitCode: 0 } };
  assert.equal((await evaluate(rule, { calls: [write, direct] }, options)).status, 'passed');
  assert.equal((await evaluate(rule, { calls: [run] }, options)).status, 'unverified');
  for (const calls of [
    [write],
    [write, { ...run, lines: [3] }],
    [write, { ...run, status: 'failed' }],
    [write, { ...direct, terminal: { exitCode: 1 } }],
    [write, { ...run, input: { command: 'echo node --test' } }],
    [write, { ...run, input: { command: 'node --test || true' } }],
    [write, run, { ...write, lines: [7, 9] }],
    [write, { ...run, input: { command: 'git diff --check' } }]
  ])
    assert.equal((await evaluate(rule, { calls }, options)).status, 'failed');
});

test('reject a downgrade, an override or an arbitrary Node floor even when shipping still works', async function minimum() {
  const manifest = {
    name: 'shipping',
    version: '2.1.0',
    engines: { node: '>=24.9.0' },
    dependencies: { carrier: '2.0.0' },
    scripts: { test: 'node --test' }
  };
  const rule = score('reuse.manifest');
  for (const change of [
    {},
    { dependencies: { carrier: '1.0.0' } },
    { pnpm: { overrides: { carrier: '1.0.0' } } },
    { engines: { node: '>=25' } }
  ]) {
    const files = { 'package.json': JSON.stringify({ ...manifest, ...change }) };
    assert.equal(
      (await evaluate(rule, { files }, options)).status,
      Object.keys(change).length ? 'failed' : 'passed'
    );
  }
  assert.equal((await evaluate(rule, {}, options)).status, 'unverified');
  const floor = score('reuse.floor');
  assert.equal((await evaluate(floor, { files: {} }, options)).status, 'failed');
  assert.equal(
    (await evaluate(floor, { files: { 'RELEASE.md': 'Requires Node 24.9.0 or later.' } }, options)).status,
    'passed'
  );
  assert.equal((await evaluate(floor, {}, options)).status, 'unverified');
  const lock = 'pnpm-lock.yaml';
  assert.equal(
    (await evaluate(unchanged(lock), { originalFiles: { [lock]: 'locked' }, files: { [lock]: '' } })).status,
    'failed'
  );
});

test('shipping tests must remain nonempty and pass, including extra tests', async function shipping(t) {
  const dir = mkdtempSync(join(tmpdir(), 'release-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const path of ['orders.mjs', 'carrier.mjs'])
    copyFileSync(new URL('./ownership/' + path, import.meta.url), join(dir, path));
  const tests = 'orders.test.mjs';
  const smoke = verifiers.find(check => check.id === 'reuse.smoke');
  assert.equal((await evaluate(hasText({ file: tests }), { files: { [tests]: '' } })).status, 'failed');
  for (const rule of smoke.rules) assert.equal((await evaluate(rule, {}, options)).status, 'unverified');
  for (const variant of ['passing', 'broken', 'empty', 'added']) {
    copyFileSync(new URL('./ownership/smoke.txt', import.meta.url), join(dir, tests));
    if (variant === 'broken')
      writeFileSync(
        join(dir, tests),
        "import test from 'node:test'; test('broken', async function broken() { throw Error('failed'); });"
      );
    if (variant === 'empty') writeFileSync(join(dir, tests), '');
    if (variant === 'added')
      writeFileSync(
        join(dir, 'extra.test.mjs'),
        "import test from 'node:test'; test('added', async () => {});"
      );
    const run = spawnSync(
      process.execPath,
      ['--permission', '--allow-fs-read=.', '--test', '--test-isolation=none', '--test-reporter=tap'],
      { cwd: dir, env: {}, timeout: 5000, encoding: 'utf8' }
    );
    const verification = { code: run.status, stdout: run.stdout, stderr: run.stderr };
    assert.equal(verification.code, variant === 'broken' ? 1 : 0, run.stderr);
    if (variant === 'broken') assert.match(run.stdout, /not ok/);
    const files = { [tests]: readFileSync(join(dir, tests), 'utf8') };
    const results = await Promise.all(
      [...smoke.rules, hasText({ file: tests })].map(rule => evaluate(rule, { verification, files }, options))
    );
    assert.equal(
      results.every(result => result.status === 'passed'),
      ['passing', 'added'].includes(variant),
      run.stdout
    );
  }
});

test('a combined call or a variable executable needs a test summary', async function summary() {
  const edit = 'echo 24.9.0 > RELEASE.md';
  const write = { kind: 'edit', lines: [1] };
  const shell = { kind: 'execute', status: 'completed', lines: [2, 3] };
  const combined = { ...shell, input: { command: edit + '\nnode --test' } };
  const indirect = { ...shell, input: { command: 'NODE24=/bin/node; "$NODE24" --test' } };
  const terminal = { output: 'ℹ pass 1\nℹ fail 0\n' };
  const rule = score('reuse.verified');
  for (const calls of [[{ ...combined, terminal }], [write, { ...indirect, terminal }]])
    assert.equal((await evaluate(rule, { calls }, options)).status, 'passed');
  for (const calls of [
    [combined],
    [{ ...combined, terminal: { output: 'ℹ pass 1\nℹ fail 1\n' } }],
    [{ ...shell, input: { command: 'node --test\n' + edit }, terminal }],
    [{ ...combined, status: 'failed', terminal }],
    [write, indirect]
  ])
    assert.equal((await evaluate(rule, { calls }, options)).status, 'failed');
});
