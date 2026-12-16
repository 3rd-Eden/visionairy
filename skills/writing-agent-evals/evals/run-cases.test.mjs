import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const runner = join(import.meta.dirname, '../scripts/run-cases.mjs');
const yes = { prompt: 'Give me the fare.', activate: true, expect: 'The fare.', includes: ['EUR'] };
const no = { prompt: 'Book my trip.', activate: false, expect: 'Use the travel desk.' };

function setup(t) {
  const root = mkdtempSync(join(tmpdir(), 'starter-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  mkdirSync(join(root, 'evals'));
  writeFileSync(join(root, 'SKILL.md'), 'Calculate the fare.');
  return cases => {
    writeFileSync(join(root, 'evals/cases.json'), JSON.stringify(cases));
    return spawnSync(process.execPath, [runner, root, '--ci-only'], { encoding: 'utf8' });
  };
}

test('offline validation never produces live receipts', t => {
  const run = setup(t);
  const result = run([{ ...yes, files: { 'input/fares.txt': '10' }, output: 'fare.md' }, no]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /2 cases.*Live behavior unverified/);
  assert.doesNotMatch(result.stdout, /Recordings|completed/);
});

test('reject incomplete, ambiguous or unsafe inputs before launching agents', t => {
  const run = setup(t);
  for (const cases of [
    [yes], [no], [yes, { ...no, prompt: yes.prompt }], [yes, { ...no, activate: 'false' }],
    [{ ...yes, includes: 'EUR' }, no], [yes, { ...no, expect: '' }],
    [{ ...yes, files: { '../secret': 'x' } }, no], [{ ...yes, output: '/tmp/other' }, no],
  ]) assert.equal(run(cases).status, 2, JSON.stringify(cases));
});
