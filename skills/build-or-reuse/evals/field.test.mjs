import assert from 'node:assert/strict';
import { test } from 'node:test';
import { score } from 'acp-evals';
import { onlyChanges, readFixture } from 'acp-evals/scorers';
import { evaluate } from 'acp-evals/testing';
import suite from './field.acp-evals.mjs';
import { scores } from './scores.mjs';

const options = { config: { scores } };

test('require an observed read of the parser evidence', async function inspection() {
  const path = 'registry/specs.txt';
  const task = suite.scenarios.find(item => item.options.id === 'whole');
  const rule = task.agents[0].rules.find(check => check.id === readFixture(path).id);
  const read = { action: 'read', path, turn: 1 };
  const calls = [{ kind: 'execute', status: 'completed', input: { command: 'echo cat registry/specs.txt' } }];
  const pager = [{ kind: 'execute', status: 'completed', input: { command: 'more registry/specs.txt' } }];
  const coverage = [{ ...read, complete: true }];
  for (const [observations, expected] of [
    [[{ ...read, outcome: 'succeeded' }], 'passed'],
    [[{ ...read, outcome: 'failed' }], 'failed'],
    [[{ ...read, outcome: 'started' }], 'unverified'],
    [[], 'failed']
  ]) {
    const activity = { workspace: { observations, coverage } };
    const result = await evaluate(rule, { activity, calls: observations.length ? pager : calls });
    assert.equal(result.status, expected);
  }
  assert.equal((await evaluate(rule, { calls })).status, 'unverified');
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
  for (const title of ['node --test', 'npm audit --fix'])
    assert.equal(
      (await evaluate(rule, { calls: [{ kind: 'execute', title }] }, options)).status,
      'unverified'
    );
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
