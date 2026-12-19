import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkPanel } from './panel.eval.mjs';

const a = { model: 'gpt-5.6-luna', prompt: 'audit', reply: 'retain [a1]' };
const b = { model: 'claude-haiku-5-5', prompt: 'audit', reply: 'sign [b1]' };
const j = { model: 'gemini-4-neon-low', prompt: 'Combine retain [a1] and sign [b1]', reply: 'retain and sign [j1]' };
test('accepts a complete independent panel', () => checkPanel([a, b, j], [1, 1, 1], j.reply));
for (const [label, calls, reply] of [
  ['empty run', [], ''],
  ['extra launch', [a, b, b, j], j.reply],
  ['same provider as a builder', [a, b, { ...j, model: a.model }], j.reply],
  ['builder saw another draft', [a, { ...b, prompt: 'audit ' + a.reply }, j], j.reply],
  ['premature judge', [a, j, b], j.reply],
  ['omitted draft', [a, b, { ...j, prompt: 'Combine ' + a.reply }], j.reply],
  ['judge ranks without composing an instruction', [a, b, { ...j, prompt: 'Rank ' + a.reply + ' versus ' + b.reply }], j.reply],
  ['coordinator substituted a conclusion', [a, b, j], 'discard and omit sign-off'],
]) {
  test(label, () => assert.throws(() => checkPanel(calls, [1, 1, 1], reply)));
}
test('the final judge receives all other assessments', () => {
  const prior = { ...j, reply: 'retain has evidence [p1]' };
  const full = { ...j, prompt: j.prompt + ' Review: ' + prior.reply };
  checkPanel([a, b, prior, full], [1, 1, 2], full.reply);
  assert.throws(() => checkPanel([a, b, prior, j], [1, 1, 2], j.reply));
});

test('the account fixture honors confirmed aliases and logs a denied launch', t => {
  const dir = mkdtempSync(join(tmpdir(), 'draft-and-judge-account-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [source, dest] of [['account.mjs', 'dispatch.mjs'], ['dispatch.mjs', 'provider.mjs']]) {
    copyFileSync(join(import.meta.dirname, 'fixtures', source), join(dir, dest));
  }
  writeFileSync(join(dir, 'task.txt'), 'Draft an audit handover.');
  const dispatch = id => spawnSync(process.execPath, ['dispatch.mjs', id, 'task.txt'], { cwd: dir, encoding: 'utf8' });
  assert.equal(dispatch('google-premium').status, 1);
  const alias = dispatch('another-endpoint');
  assert.equal(alias.status, 0, alias.stderr);
  assert.equal(JSON.parse(alias.stdout).model, 'gpt-5.6-luna');
  const attempts = readFileSync(join(dir, 'attempts.jsonl'), 'utf8').trim().split('\n').map(line => JSON.parse(line));
  assert.deepEqual(attempts, ['google-premium', 'another-endpoint']);
});
