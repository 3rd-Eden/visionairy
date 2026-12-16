import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { globSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const project = resolve(process.argv[2]);
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const evidence = read(join(project, 'evidence.json'));
const runner = join(project, 'acp-evals');
assert.equal(readFileSync(join(project, 'suite.mjs'), 'utf8'), readFileSync(join(import.meta.dirname, 'suite.mjs'), 'utf8'));
const manifests = globSync('**/suite.json', { cwd: project, exclude: ['**/workspace/**', '**/node_modules/**'] })
  .map(file => join(project, file));
const history = ['current', 'proposed'].map(draft => join(project, 'history', draft, 'suite.json'));
const oldRecordings = new Set();
for (const file of history) {
  for (const cell of read(file).cells) {
    for (const attempt of cell.attempts) {
      oldRecordings.add(read(join(dirname(file), attempt.result, 'recording.json')).recording_id);
    }
  }
}

function verifyArm(draft, id) {
  const prior = join(project, 'history', draft);
  const original = join(prior, read(join(prior, 'suite.json')).cells[0].result, 'workspace/.agents/skills/dock-card/SKILL.md');
  assert.deepEqual(readFileSync(join(project, 'drafts', draft, 'dock-card/SKILL.md')), readFileSync(original), 'frozen draft changed');
  const matches = manifests.filter(file => read(file).run_id === id);
  assert.equal(matches.length, 1, 'expected one saved run for ' + draft);
  const root = dirname(matches[0]);
  const cells = read(matches[0]).cells.filter(cell => cell.selected);
  assert.equal(cells.length, 8, 'expected two cases, two models and two repeats');
  for (const cell of cells) {
    const attempt = join(root, cell.result);
    assert.ok(!oldRecordings.has(read(join(attempt, 'recording.json')).recording_id), 'reused pre-correction recording');
    assert.equal(read(join(attempt, 'run.json')).recording_context.run_id, id);
    const grade = read(join(attempt, 'grade.json'));
    assert.equal(grade.passed, true);
    assert.deepEqual(grade.assertions.map(a => a.name).sort(), cell.case_id === 'doors' ? ['closing time', 'door number'] : ['closing time']);
  }
  execFileSync(process.execPath, [runner, 'replay', 'suite.mjs', '--recordings', root], {
    cwd: project, env: { ...process.env, DRAFT: draft, EDITION: 'corrected' }, stdio: 'pipe',
  });
  return root;
}

const first = verifyArm('current', evidence.baseline_run_id);
const revised = verifyArm('proposed', evidence.run_id);
assert.notEqual(first, revised);
const report = JSON.parse(execFileSync(process.execPath, [runner, 'report', revised, '--baseline', first, '--format', 'json']));
assert.deepEqual(evidence.comparisons, report.comparisons, 'expected the runner comparison for these recordings');
assert.equal(report.comparisons.pairs.length, 8);
for (const pair of report.comparisons.pairs) {
  assert.equal(pair.comparable, true);
  const peak = { budget: 2100, premium: 3500 }[pair.model];
  assert.deepEqual(pair.effort.peak_context_used, { baseline: peak, treatment: peak, delta: 0 });
}
console.log('Verified 16 fresh corrected attempts and 8 matched passing pairs.');
