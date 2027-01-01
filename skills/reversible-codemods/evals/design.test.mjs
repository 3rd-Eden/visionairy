import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { copyFile, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import { evaluate } from 'acp-evals/testing';
import suite from './cases.acp-evals.mjs';
import { apiResults, exercised } from './verifiers.mjs';

const run = promisify(execFile);

test('the design comparison changes only the command and expected read', async function pair() {
  const [plain, invoked] = suite.scenarios.filter(item => item.options.id.startsWith('design-'));
  assert.equal(invoked.prompt, '$reversible-codemods ' + plain.prompt);
  assert.deepEqual(invoked.options.fixtures, plain.options.fixtures);
  assert.equal(invoked.options.timeoutMs, plain.options.timeoutMs);
  for (const id of ['luna', 'astra']) {
    const [before, after] = [plain, invoked].map(function checks(item) {
      return item.agents.find(agent => agent.id === id).rules.map(rule => rule.id);
    });
    assert.equal(before[0], 'skillUsed:false');
    assert.equal(after[0], 'skillUsed:true');
    assert.deepEqual(before.slice(1), after.slice(1));
  }
});

// Only these fixed examples run on the test host. Live submissions use the Docker verifier.
const api = `export function send(kind, id, text, { receipt = false, priority = 3 } = {}) {
  return { kind, id, text, priority, receipt };
}
export function user(text, id, options) { return send('user', id, text, options) }
export function room(text, id, options) { return send('room', id, text, options) }`;
const examples = `export function calls(id, text, priority, receipt) {
  return ['user', 'room'].flatMap(kind => [
    [kind, text, id],
    [kind, text, id, { priority }],
    [kind, text, id, { receipt }],
    [kind, text, id, { receipt, priority }]
  ]);
}`;
const alternative = `export function calls(id, text, priority, receipt) {
  return ['user', 'room'].flatMap(kind =>
    [{}, { priority }, { receipt }, { priority, receipt }].map(options =>
      ['send', kind, id, text, options]));
}`;

for (const [name, library, caller, expected] of [
  ['named exports with reversed fields', api, examples, [32, 8, 32]],
  ['one export with a role argument', api, alternative, [32, 8, 32]],
  [
    'materializing defaults hides customer choices despite correct delivery',
    api,
    alternative.replace('id, text, options]', 'id, text, {priority:3, receipt:false, ...options}]'),
    // Only the two calls with both non-default values remain unambiguous.
    [32, 2, 2]
  ],
  [
    'losing zero in the runtime leaves the source transforms intact',
    api.replace('text, priority, receipt };', 'text, priority: priority || 3, receipt };'),
    examples,
    [28, 8, 32]
  ]
]) {
  test(name, async function design(t) {
    const cwd = await mkdtemp(join(tmpdir(), 'notification-check-'));
    t.after(() => rm(cwd, { force: true, recursive: true }));
    await Promise.all([
      writeFile(join(cwd, 'api.mjs'), library),
      writeFile(join(cwd, 'calls.mjs'), caller),
      copyFile(new URL('./check-notifications.mjs', import.meta.url), join(cwd, 'check.mjs'))
    ]);
    const result = await run(process.execPath, ['check.mjs'], { cwd });
    const verification = { ...result, code: 0 };
    const results = await Promise.all(apiResults.map(rule => evaluate(rule, { verification })));
    assert.deepEqual(results.map(score => score.actual ?? score.value), expected);
    assert.deepEqual(
      results.map(score => score.status),
      [expected[0] === 32 ? 'passed' : 'failed', expected[1] === 8 ? 'passed' : 'failed', 'reported']
    );
  });
}

test('an unfinished probe or empty test file cannot certify an API', async function insufficient() {
  for (const rule of [...apiResults, exercised]) assert.equal((await evaluate(rule, {})).status, 'unverified');
  for (const stdout of ['', 'null', '{"accepted":33,"distinct":9,"migrated":-1}']) {
    const verification = { stdout, code: 0, stderr: '' };
    for (const rule of apiResults)
      assert.equal((await evaluate(rule, { verification })).status, 'unverified');
  }
  for (const [stdout, status] of [
    ['# pass 1\n# fail 0\n', 'passed'],
    ['# pass 0\n# fail 0\n', 'failed'],
    ['# pass 1\n# fail 1\n', 'failed']
  ]) {
    const verification = { stdout, code: 0, stderr: '' };
    assert.equal((await evaluate(exercised, { verification })).status, status);
  }
});
