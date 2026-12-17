import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { hash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const here = import.meta.dirname;
const read = file => readFileSync(join(here, file), 'utf8');
const installed = resolve(here, '../../../../node_modules/acp-evals');
const data = JSON.parse(read('results.json'));
const plan = JSON.parse(read('plan.json'));
const prior = JSON.parse(read('../results.json'));
const selected = new Set(process.argv.slice(2));

for (const [file, digest] of Object.entries(data.inputs))
  assert.equal(hash('sha256', read(file)), digest, file);
for (const [file, digest] of Object.entries(data.base)) {
  assert.equal(hash('sha256', readFileSync(join(installed, file))), digest, file);
}
for (const file of ['raw.md', 'common.txt', 'checks.mjs', 'fixture.mjs']) {
  assert.equal(data.inputs['../' + file], prior.inputs[file], file);
}
for (const id of selected)
  assert.ok(
    data.builds.some(build => build.id === id),
    'Unknown build ' + id
  );

// Verify the exact text that each session received, including feedback on a repair.
for (const [id, job] of Object.entries(data.jobs)) {
  const unit = plan.units.find(item => item.id === job.unit);
  let prompt = read('../raw.md').trimEnd() + '\n\nShared contract\n\n' + plan.contract.trim();
  prompt += '\n\nYour assignment\n\n' + unit.prompt.trim();
  prompt +=
    '\n\nThe full request above is context. Implement only this assignment. You own only these files: ';
  prompt += unit.files.join(', ') + '.\n';
  if (job.start) {
    prompt +=
      '\nThe workspace contains the previous integrated submission. Repair only your assignment and preserve the other changes. Independent verification returned these observations.\n';
    prompt += job.feedback + '\n';
  }
  assert.equal(hash('sha256', prompt + read('../common.txt')), job.promptHash, id);
  for (const file of Object.keys(job.files)) assert.ok(unit.files.includes(file), id + ' changed ' + file);
}

function run(cmd, args, dir, input) {
  const result = spawnSync(cmd, args, {
    cwd: dir,
    input,
    encoding: 'utf8',
    timeout: 90000,
    env: { PATH: process.env.PATH, HOME: dir, TMPDIR: dir, LANG: 'en_US.UTF-8', TERM: 'dumb' }
  });
  if (result.error) throw result.error;

  return result;
}

// Replay each recorded submission. Also try the repaired tests with the original code.
const scenarios = [];
for (const build of data.builds) {
  if (selected.size && !selected.has(build.id)) continue;
  scenarios.push(build);
  if (build.testsOnFirstBuild) {
    const first = data.builds.find(item => item.id === build.testsOnFirstBuild.id);
    scenarios.push({
      id: first.id + ' with repaired tests',
      jobs: { ...first.jobs, regressions: build.jobs.regressions },
      tests: build.testsOnFirstBuild.tests
    });
  }
}

for (const build of scenarios) {
  const dir = mkdtempSync(join(tmpdir(), 'split-replay-'));
  const pkg = join(dir, 'package');
  try {
    symlinkSync(resolve(installed, '..'), join(dir, 'node_modules'), 'dir');
    cpSync(installed, pkg, { recursive: true });

    // Each patch contains only the assigned files, relative to the original release.
    const files = new Map();
    plan.units.forEach(function applyAssignment(unit) {
      const id = build.jobs[unit.id];
      const job = data.jobs[id];
      assert.equal(job.unit, unit.id);
      if (!Object.keys(job.files).length) return;
      for (const [file, digest] of Object.entries(job.files)) {
        assert.ok(!files.has(file), 'Duplicate owner for ' + file);
        files.set(file, digest);
      }
      const patch = read('patches/' + id + '.patch');
      const applied = run('patch', ['-s', '-p1'], pkg, patch);
      assert.equal(applied.status, 0, applied.stdout + applied.stderr);
    });
    for (const [file, digest] of files)
      assert.equal(hash('sha256', readFileSync(join(pkg, file))), digest, file);

    const suite = run(
      process.execPath,
      ['--test', '--test-reporter=tap', 'test/recorded-behavior.test.mjs'],
      pkg
    );
    const counts = Object.fromEntries(
      [...suite.stdout.matchAll(/^# (tests|pass|fail) (\d+)$/gm)].map(([, key, count]) => [
        key,
        Number(count)
      ])
    );
    assert.equal(suite.status, counts.fail ? 1 : 0, suite.stdout + suite.stderr);
    assert.deepEqual(counts, build.tests, build.id);
    if (!build.failed) {
      console.log(build.id + ' failed', counts.fail, 'of', counts.tests, 'tests');
      continue;
    }

    const result = run(process.execPath, [join(here, '../checks.mjs'), pkg, installed], dir);
    assert.equal(result.status, build.failed.length ? 1 : 0, result.stderr);
    const observed = JSON.parse(result.stdout);
    assert.equal(observed.length, 14);
    const failed = [];
    for (const check of observed) if (!check.pass) failed.push(check.id);
    assert.deepEqual(failed, build.failed, build.id);
    if (build.example) {
      const checked = run(process.execPath, [join(here, 'example.mjs'), pkg], dir);
      assert.equal(checked.status, Object.values(build.example).every(Boolean) ? 0 : 1, checked.stderr);
      assert.deepEqual(JSON.parse(checked.stdout), build.example);
    }
    console.log(
      build.id,
      'checks',
      14 - build.failed.length,
      '/ 14, tests',
      build.tests.pass,
      '/',
      build.tests.tests
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Cache hits are part of input. Reasoning tokens are already in output.
const [earlier, current] = ['../usage.json', 'usage.json'].map(function ledger(file) {
  const { entries, rates } = JSON.parse(read(file));
  const costs = new Map();
  for (const entry of entries) {
    const [input, cached, output] = rates[entry.model];
    const price =
      ((entry.input - entry.cached) * input + entry.cached * cached + entry.output * output) / 1e6;
    assert.ok(Math.abs(price - entry.usd) < 1e-10, entry.id);
    assert.ok(!costs.has(entry.id), entry.id);
    costs.set(entry.id, price);
  }

  return function total(ids) {
    let sum = 0;
    for (const id of ids) {
      assert.ok(costs.has(id), 'Missing cost for ' + id);
      sum += costs.get(id);
    }

    return sum;
  };
});

const earlierJobs = prior.attempts.map(attempt => attempt.id);
const raw = earlier(earlierJobs.filter(id => id.startsWith('R')));
const guided = earlier(['planning', ...earlierJobs.filter(id => id.startsWith('H'))]);
const tasks = Object.keys(data.jobs);
const extra = tasks.filter(id => data.jobs[id].unit === 'reference' && data.jobs[id].start);
const split = current(['planning', ...tasks.filter(id => !extra.includes(id))]);
const setup = current(['isolationProbe', 'environmentProbe', 'coordinationThroughGrading']);
const followup = current(extra);
const full = split + setup + followup + current(['coordinationForExamples']);
console.log('USD for raw, guided and split', ...[raw, guided, split].map(cost => cost.toFixed(8)));
console.log('Split with example repairs', (split + followup).toFixed(8));
console.log('Split with all experiment overhead through grading', full.toFixed(8));
