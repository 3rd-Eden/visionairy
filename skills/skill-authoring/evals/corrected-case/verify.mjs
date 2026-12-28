import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';

const project = realpathSync(process.argv[2]);
const evidence = JSON.parse(readFileSync(join(project, 'evidence.json'), 'utf8'));
const cli = resolve(import.meta.dirname, '../../../../node_modules/.bin/acp-evals');

for (const path of [
  'acp-evals.config.mjs',
  'dispatch.acp-evals.mjs',
  'local-agent.mjs',
  'budget.json',
  'premium.json',
  'drafts/current/dock-card/SKILL.md',
  'drafts/proposed/dock-card/SKILL.md'
]) {
  assert.deepEqual(
    readFileSync(join(project, path)),
    readFileSync(join(import.meta.dirname, path)),
    path + ' changed'
  );
}

const previous = new Set();
for (const draft of ['current', 'proposed']) {
  const history = JSON.parse(
    execFileSync(process.execPath, [
      cli,
      'inspect',
      join(project, 'history', draft + '.acp-bundle'),
      '--format',
      'json'
    ])
  );
  assert.equal(history.recordings.length, 8);
  for (const record of history.recordings) previous.add(record.id);
}
assert.equal(previous.size, 16);
assert.equal(evidence.matched.length, 8);
const ids = new Set();
for (const { before, after } of evidence.matched) {
  assert.equal(before.trialId, after.trialId);
  for (const trial of [before, after]) {
    assert.ok(!previous.has(trial.recordingId), 'reused pre-correction recording');
    ids.add(trial.recordingId);
    assert.equal(trial.grade.status, 'passed');
    assert.equal(trial.condition, 'explicit');
    assert.equal(trial.usage.peakContextTokens.value, { budget: 2100, premium: 3500 }[trial.confirmedModel]);
  }
}
assert.equal(ids.size, 16);

for (const draft of ['current', 'proposed']) {
  const report = JSON.parse(
    execFileSync(
      process.execPath,
      [cli, '--from', join(project, draft + '.acp-bundle'), '--format', 'json'],
      {
        cwd: import.meta.dirname,
        env: { ...process.env, DISPATCH_FIXTURE: project, DRAFT: draft, EDITION: 'corrected' }
      }
    )
  );
  assert.equal(report.trials.length, 8);
  for (const trial of report.trials) {
    assert.ok(ids.has(trial.recordingId));
    assert.equal(trial.status, 'passed');
    assert.deepEqual(
      trial.scores.map(score => score.id),
      trial.scenario.id === 'doors'
        ? ['skillUsed:true', 'dispatch.closes', 'dispatch.door']
        : ['skillUsed:true', 'dispatch.closes']
    );
  }
}

const comparison = JSON.parse(
  execFileSync(
    process.execPath,
    [cli, 'compare', 'current.acp-bundle', 'proposed.acp-bundle', '--format', 'json'],
    { cwd: project }
  )
);
assert.deepEqual(evidence, comparison, 'expected the runner comparison for these recordings');
console.log('Verified 16 fresh corrected attempts and 8 matched passing pairs.');
