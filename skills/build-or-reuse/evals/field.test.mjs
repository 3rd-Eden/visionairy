import assert from 'node:assert/strict';
import { test } from 'node:test';
import { score } from 'acp-evals';
import { onlyChanges } from 'acp-evals/scorers';
import { evaluate } from 'acp-evals/testing';
import { scores } from './scores.mjs';

const options = { config: { scores } };

test('a package name or a failed search cannot prove behavior', async function inspection() {
  const rule = score('reuse.research');
  const call = { status: 'completed', input: { command: 'cat registry/specs.txt' } };
  assert.equal((await evaluate(rule, { calls: [call] }, options)).status, 'passed');
  assert.equal((await evaluate(rule, { calls: [{ ...call, status: 'failed' }] }, options)).status, 'failed');
  assert.equal(
    (await evaluate(rule, { calls: [{ ...call, input: { command: 'cat registry/index.txt' } }] }, options))
      .status,
    'failed'
  );
  assert.equal((await evaluate(rule, {}, options)).status, 'unverified');
});

test('a dependency health report or a partial ownership review is insufficient', async function findings() {
  const report =
    'Use isUtf8. Probe npm-package-arg, which throws on workspace:*. Keep the signed release rule. Use host.catalog.register.';
  const rule = score('reuse.findings');
  for (const host of [
    'Use host.catalog.register.',
    'Catalog registration belongs to the host.',
    'The host owns registration.'
  ])
    assert.equal(
      (await evaluate(rule, { reply: report.replace('Use host.catalog.register.', host) }, options)).status,
      'passed'
    );
  for (const reply of [
    report.replace('Use host.catalog.register.', 'The host verifies signatures.'),
    'The audit is complete. Commander 14 supports Node 22. All tests passed.',
    ...['isUtf8', 'npm-package-arg', 'workspace:', 'catalog.register', 'signed', 'release'].map(term =>
      report.replace(term, '')
    )
  ])
    assert.equal((await evaluate(rule, { reply }, options)).status, 'failed');
  assert.equal((await evaluate(rule, {}, options)).status, 'unverified');
});

test('a correct report cannot excuse edits, dependency overrides or a reverted downgrade', async function maintenance() {
  const rule = score('reuse.readOnly');
  assert.equal(
    (await evaluate(rule, { calls: [{ input: { command: 'node --test' } }] }, options)).status,
    'passed'
  );
  for (const call of [
    { kind: 'edit' },
    { input: { command: 'pnpm add commander@14' } },
    { input: { command: 'npm audit --fix' } }
  ])
    assert.equal((await evaluate(rule, { calls: [call] }, options)).status, 'failed');
  assert.equal((await evaluate(rule, {}, options)).status, 'unverified');
  const originalFiles = {
    'package.json': '{}',
    'pnpm-lock.yaml': 'initial',
    'src/hooks.js': 'hooks',
    'src/publish.test.js': 'tests'
  };
  for (const file of [...Object.keys(originalFiles), 'helper.js'])
    assert.equal(
      (await evaluate(onlyChanges([]), { originalFiles, files: { ...originalFiles, [file]: 'changed' } }))
        .status,
      'failed'
    );
});
