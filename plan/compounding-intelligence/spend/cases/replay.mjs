import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { hash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const here = import.meta.dirname;
const read = file => readFileSync(join(here, file), 'utf8');
const installed = resolve(here, '../../../../node_modules/acp-evals');
const data = JSON.parse(read('results.json'));
const prior = JSON.parse(read('../split/results.json'));
const plan = JSON.parse(read('../split/plan.json'));
const cases = JSON.parse(read('cases.json'));
const suite = 'test/recorded-behavior.test.mjs';
const selected = new Set(process.argv.slice(2));
const coverage = selected.delete('--coverage');
const trace = selected.delete('--trace');
const costsOnly = selected.delete('--cost');
const raw = read('../raw.md');
const common = read('../common.txt');

for (const [file, digest] of Object.entries(data.inputs))
  assert.equal(hash('sha256', read(file)), digest, file);
for (const [file, digest] of Object.entries(data.base)) {
  assert.equal(hash('sha256', readFileSync(join(installed, file))), digest, file);
}
for (const id of selected)
  assert.ok(
    data.builds.some(build => build.id === id),
    'Unknown stage ' + id
  );

// Verify the received instructions, including observations given to a replacement worker.
for (const [id, job] of Object.entries(data.jobs)) {
  const unit = plan.units.find(item => item.id === job.unit);
  let prompt;
  if (id === 'X') {
    prompt =
      read('cases-prompt.txt') +
      '\nUser request\n\n' +
      raw +
      '\nAgreed plan\n\n' +
      read('../split/plan.json');
  } else if (id === 'Y') {
    prompt = read('tests-prompt.txt') + '\nUser request\n\n' + raw + '\nShared contract\n\n' + plan.contract;
    prompt +=
      '\n\nYour assignment\n\n' +
      unit.prompt +
      '\n\nTest cases and expected outcomes\n\n' +
      cases.regressions +
      '\n' +
      common;
  } else if (job.unit === 'all') {
    prompt = raw;
    if (job.start)
      prompt +=
        '\nThe project contains the previous implementation. Repair it. These are the observed results from independent verification.\n' +
        job.feedback +
        '\n';
    prompt += common;
  } else {
    prompt = raw.trimEnd() + '\n\nShared contract\n\n' + plan.contract.trim();
    prompt +=
      '\n\nYour assignment\n\n' +
      unit.prompt.trim() +
      '\n\nTest cases and expected outcomes\n\n' +
      cases[unit.id].trim() +
      '\n';
    if (id.startsWith('T'))
      prompt +=
        '\nThe planned regression tests are included in test/recorded-behavior.test.mjs. Use them as appropriate. Other production assignments may not be present yet. Do not edit the tests.\n';
    prompt +=
      '\nThe full request above is context. Implement only this assignment. You own only these files: ' +
      unit.files.join(', ') +
      '.\n';
    if (job.start)
      prompt +=
        '\nThe workspace contains the previous integrated submission. Repair only your assignment and preserve the other changes. Independent verification returned these observations.\n' +
        job.feedback +
        '\n';
    prompt += common;
  }
  assert.equal(hash('sha256', prompt), job.promptHash, id);
  if (unit)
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

const scenarios = [];
const assignments = new Set();
for (const build of data.builds) {
  if (costsOnly || (selected.size && !selected.has(build.id))) continue;
  scenarios.push(build);
  if (build.astraSuite)
    scenarios.push({
      id: build.id + ' with Astra tests',
      jobs: build.jobs,
      replaceTests: true,
      tests: build.astraSuite
    });
  assignments.add(build.jobs.regressions ?? build.jobs.all);
}

if (coverage) {
  for (const id of assignments) {
    const { sensitivity, controlled } = data.jobs[id];
    for (const [target, tests] of Object.entries({ ...sensitivity, ...controlled })) {
      scenarios.push({ id: id + ' on ' + target, jobs: { tests: id }, target, tests });
    }
  }
}

if (trace) {
  for (const id of assignments) {
    const audit = data.jobs[id].trace;
    if (audit)
      scenarios.push({
        id: id + ' CLI trace',
        jobs: { tests: id },
        target: 'correct',
        tests: audit.tests,
        reportCalls: audit.reportCalls
      });
  }
}

const archived = { correct: 'build1example', command: 'build1', partial: 'build2' };
for (const build of scenarios) {
  const dir = mkdtempSync(join(tmpdir(), 'case-replay-'));
  const pkg = join(dir, 'package');
  try {
    symlinkSync(resolve(installed, '..'), join(dir, 'node_modules'), 'dir');
    cpSync(installed, pkg, { recursive: true });
    const files = new Map();
    function applyPatch(file) {
      const result = run('patch', ['-s', '-p1'], pkg, read(file));
      assert.equal(result.status, 0, result.stdout + result.stderr);
    }

    for (const id of Object.values(build.jobs)) {
      const edits = Object.entries(data.jobs[id].files);
      if (!edits.length) continue;
      applyPatch('patches/' + id + '.patch');
      for (const [file, digest] of edits) {
        assert.ok(!files.has(file), 'Duplicate owner for ' + file);
        files.set(file, digest);
        assert.equal(hash('sha256', readFileSync(join(pkg, file))), digest, file);
      }
    }

    if (build.replaceTests) {
      cpSync(join(installed, suite), join(pkg, suite));
      applyPatch('patches/Y.patch');
    }

    // Retain only the submitted tests when trying historical production code.
    if (build.target) {
      for (const file of files.keys()) if (file !== suite) cpSync(join(installed, file), join(pkg, file));
      if (build.target === 'estimate') applyPatch('../patches/R3.patch');
      else if (build.target !== 'release') {
        const name = archived[build.target] ?? archived.correct;
        const part = prior.builds.find(stage => stage.id === name);
        ['report', 'cli', 'reference'].forEach(key =>
          applyPatch('../split/patches/' + part.jobs[key] + '.patch')
        );
      }
      if (['one-bad-bill', 'only-reported'].includes(build.target)) {
        const file = join(pkg, 'report.mjs');
        const source = readFileSync(file, 'utf8');
        const changed =
          build.target === 'one-bad-bill'
            ? source.replace(
                /      if \(cost.entries.some\(.*\n      else if \(!usable\) unpriced\+\+;/,
                '      if (!usable) unpriced++;'
              )
            : source.replace(
                "current[kind === 'reported' ? 'reported' : 'estimated'] += value;",
                'current.reported += value;'
              );
        assert.notEqual(changed, source);
        writeFileSync(file, changed);
      }
    }

    const log = join(dir, 'calls.jsonl');
    if (build.reportCalls) {
      // Record only report flags and exit status from a temporary copy of the public command.
      const file = join(pkg, 'cli.mjs');
      const lines = readFileSync(file, 'utf8').split('\n');
      lines.splice(
        1,
        0,
        "import { appendFileSync as recordTrialCommand } from 'node:fs';",
        "process.on('exit', status => recordTrialCommand(" +
          JSON.stringify(log) +
          ", JSON.stringify({status, args:process.argv.slice(2)})+'\\n'));"
      );
      writeFileSync(file, lines.join('\n'));
      writeFileSync(log, '');
    }

    const result = run(process.execPath, ['--test', '--test-reporter=tap', suite], pkg);
    const observed = Object.fromEntries(
      [...result.stdout.matchAll(/^# (tests|pass|fail|skipped|cancelled) (\d+)$/gm)].map(([, name, n]) => [
        name,
        Number(n)
      ])
    );
    assert.equal(result.status, observed.fail ? 1 : 0, result.stderr);
    assert.deepEqual(observed, build.tests, build.id);
    if (build.reportCalls) {
      const calls = [];
      for (const line of readFileSync(log, 'utf8').split('\n')) {
        if (!line) continue;
        const { args, status } = JSON.parse(line);
        if (args[0] !== 'report') continue;
        const format = args.includes('--format') ? args[args.indexOf('--format') + 1] : 'default';
        const options = args.filter(flag => ['--mode', '--prices', '--baseline'].includes(flag)).sort();
        calls.push({ format, options, exit: status });
      }
      assert.deepEqual(calls, build.reportCalls, build.id);
    }
    if (build.failed) {
      const grade = run(process.execPath, [join(here, '../checks.mjs'), pkg, installed], dir);
      assert.equal(grade.status, build.failed.length ? 1 : 0, grade.stderr);
      const checks = JSON.parse(grade.stdout);
      assert.equal(checks.length, 14);
      const failed = [];
      for (const check of checks) if (!check.pass) failed.push(check.id);
      assert.deepEqual(failed, build.failed, build.id);
    }
    if (build.example) {
      const checked = run(process.execPath, [join(here, '../split/example.mjs'), pkg], dir);
      assert.equal(checked.status, Object.values(build.example).every(Boolean) ? 0 : 1, checked.stderr);
      assert.deepEqual(JSON.parse(checked.stdout), build.example);
    }
    console.log(build.id, 'passed', observed.pass, 'of', observed.tests, 'package tests');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Charge the earlier plan once to each standalone split. The new experiment reused it.
const { rates, previousPlan, entries } = JSON.parse(read('usage.json'));
const prices = new Map();
const original = JSON.parse(read('../split/usage.json'));
assert.deepEqual(
  previousPlan,
  original.entries.find(entry => entry.id === 'planning')
);
for (const entry of [previousPlan, ...entries]) {
  const [input, cached, output] = rates[entry.model];
  const usd = ((entry.input - entry.cached) * input + entry.cached * cached + entry.output * output) / 1e6;
  assert.ok(Math.abs(usd - entry.usd) < 1e-10, entry.id);
  assert.ok(!prices.has(entry.id), entry.id);
  prices.set(entry.id, usd);
}
for (const route of ['C', 'T', 'S']) {
  let implementation = 0;
  let escalation = 0;
  let extensions = 0;
  const planning =
    route === 'S' ? 0 : previousPlan.usd + prices.get('X') + (route === 'T' ? prices.get('Y') : 0);
  for (const [id, job] of Object.entries(data.jobs)) {
    if (!id.startsWith(route) && !(route !== 'S' && id.startsWith('Z'))) continue;
    const usd = prices.get(id);
    assert.ok(usd > 0, id);
    if (!job.start) implementation += usd;
    else if (job.unit === 'reference' || id.endsWith('D')) extensions += usd;
    else escalation += usd;
  }
  const total = planning + implementation + escalation;
  console.log(
    route,
    'original criteria USD',
    total.toFixed(8),
    'including additional repairs USD',
    (total + extensions).toFixed(8)
  );
}
let actual = 0;
for (const entry of entries) actual += prices.get(entry.id);
console.log('Study through grading USD', actual.toFixed(8));
