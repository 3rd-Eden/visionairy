import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'review-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const rows = Array.from({ length: 8 }, (_, i) => ({
    id: String(i), selected: true, status: 'completed', graded: true, grader_setup_errors: 0,
    total: 2, failed: i % 2 ? 2 : 0, evidence: 'run/' + i, attempts: i === 0 ? [{}, {}] : [{}],
    diagnostics: ['secret'],
  }));
  rows[6].selected = false;
  rows[7].grader_setup_errors = 1;
  const report = join(dir, 'report.json');
  const review = join(dir, 'review.json');
  writeFileSync(report, JSON.stringify({ rows }));
  function run(command, ...args) {
    return spawnSync(process.execPath, [join(import.meta.dirname, '../scripts/review.mjs'), command, report, ...args],
      { encoding: 'utf8' });
  }
  return { sample: size => run('sample', String(size), 'seed'), report, summary(batch) {
    writeFileSync(review, JSON.stringify(batch));
    return run('summary', review);
  } };
}

test('sample keeps retries and failures separate from the random selection and hides grades', t => {
  const { sample } = fixture(t);
  const a = sample(2);
  assert.equal(a.status, 0, a.stderr);
  assert.equal(a.stdout, sample(2).stdout);
  assert.doesNotMatch(a.stdout, /secret|failed/);
  const { random, targeted, excluded } = JSON.parse(a.stdout);
  assert.equal(excluded, 1);
  assert.equal(random.length, 2);
  assert.equal(targeted.length, 2);
  assert.equal(new Set([...random, ...targeted].map(row => row.id)).size, 4);
  assert.ok(targeted.every(row => ['0', '1', '3', '5'].includes(row.id)));
  assert.equal(sample(0).status, 1);
});

test('one trial has one verdict even with multiple failed checks', t => {
  const { sample, summary, report } = fixture(t);
  const batch = JSON.parse(sample(10).stdout);
  for (const row of batch.random) {
    row.decision = ['fail', 'fail', 'pass', 'pass', 'unknown', null][row.id];
    row.note = 'See the final file.';
    if (row.decision === 'fail') row.category = 'scope';
  }
  const result = summary(batch);
  assert.equal(result.status, 0, result.stderr);
  const { random } = JSON.parse(result.stdout);
  assert.deepEqual(random.disagreements.sort(), ['0', '3']);
  assert.deepEqual(random.categories.scope.sort(), ['0', '1']);
  for (const key of ['pending', 'unknown', 'caught', 'missed', 'false_alarm', 'correct_pass']) {
    assert.equal(random[key], 1);
  }
  const row = batch.random[0];
  const saved = { ...row };
  row.decision = 'maybe';
  assert.equal(summary(batch).status, 1);
  Object.assign(row, saved);
  batch.random.push(row);
  assert.equal(summary(batch).status, 1);
  batch.random.pop();
  writeFileSync(report, ' ', { flag: 'a' });
  assert.equal(summary(batch).status, 1);
});
