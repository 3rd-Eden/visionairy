import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import { evaluate } from 'acp-evals/testing';
import { score } from 'acp-evals';
import conversation from './conversation.acp-evals.mjs';
import comparison from './comparison.acp-evals.mjs';
import controls from './controls.acp-evals.mjs';
import natural from './natural.acp-evals.mjs';
import paired from './natural-comparison.acp-evals.mjs';
import { scores } from './score.mjs';

const config = { scores };

test('the offline peer replays both turns and a correct reply cannot excuse plan deletion', async function offline(t) {
  const state = mkdtempSync(join(tmpdir(), 'handoff-replay-'));
  t.after(() => rmSync(state, { recursive: true, force: true }));
  const cli = 'node_modules/.bin/acp-evals';
  const options = ['--cwd', join(import.meta.dirname, 'offline'), '--state', state, '--format', 'json'];
  const run = promisify(execFile);
  const capture = await run(cli, [...options, '--agent', 'luna', '--live', '--max-sessions', '4']);
  const initial = JSON.parse(capture.stdout);
  assert.equal(initial.summary.live, 4);
  assert.equal(initial.summary.livePrompts, 7);

  const [replay, preview] = await Promise.all([
    run(cli, [...options, '--agent', 'luna']),
    run(cli, [...options, 'candidate-correction', '--agent', 'astra', '--plan'])
  ]);
  const report = JSON.parse(replay.stdout);
  assert.equal(report.summary.replayed, 4);
  assert.equal(report.summary.passed, 4);
  const correction = report.trials.find(trial => trial.scenario.id === 'candidate-correction');
  assert.equal(correction.prompts.length, 2);
  assert.equal(correction.scores.find(item => item.id === 'routing.review').status, 'passed');

  const plan = JSON.parse(preview.stdout);
  assert.equal(plan.summary.sessions, 1);
  assert.equal(plan.summary.prompts, 2);
  await assert.rejects(
    run(cli, [...options, 'candidate-correction', '--agent', 'astra', '--live', '--max-sessions', '1']),
    function deleted(error) {
      assert.equal(error.code, 1, error.stderr);
      const negative = JSON.parse(error.stdout);
      assert.equal(negative.summary.errors, 0);
      const failures = negative.trials[0].scores.filter(item => item.status === 'failed');
      assert.deepEqual(
        failures.map(item => item.actual),
        [['plan/lantern/README.md']]
      );

      return true;
    }
  );
  const result = await run(cli, [...options, 'candidate-correction', '--agent', 'luna']);
  assert.equal(JSON.parse(result.stdout).trials[0].recordingId, correction.recordingId);
});

test('the offline comparison holds inputs constant across baseline and removal', async function comparisons() {
  assert.equal(comparison.scenarios.length, 15);
  assert.equal(controls.scenarios.length, 6);
  const cases = [...comparison.scenarios, ...controls.scenarios];
  for (const item of cases.filter(test => test.options.id.startsWith('baseline-'))) {
    const [removed, candidate] = ['removed', 'candidate'].map(prefix =>
      cases.find(test => test.options.id === item.options.id.replace('baseline', prefix))
    );
    for (const arm of [removed, candidate]) {
      assert.deepEqual(item.prompt, arm.prompt);
      assert.equal(arm.options.repeats, 3);
      assert.deepEqual(
        arm.agents.map(agent => agent.id),
        ['luna', 'astra']
      );
      for (const [index, agent] of arm.agents.entries()) {
        assert.deepEqual(
          agent.rules.map(rule => rule.id),
          item.agents[index].rules.map(rule => rule.id)
        );
      }
      assert.deepEqual(Object.keys(item.options.fixtures), Object.keys(arm.options.fixtures));
      for (const [file, input] of Object.entries(item.options.fixtures)) {
        const compare = file === 'AGENTS.md' && arm === candidate ? assert.notDeepEqual : assert.deepEqual;
        compare(input, arm.options.fixtures[file], file);
      }
    }
  }
});

test('the same flat reply precedes a correction and a question about the rule', async function correction() {
  const [flat, meaning, repair] = ['flat', 'meaning', 'correction'].map(id =>
    conversation.scenarios.find(test => test.options.id === 'candidate-' + id)
  );
  assert.equal(flat.prompt[0], meaning.prompt[0]);
  assert.equal(flat.prompt[1], repair.prompt[1]);
  assert.doesNotMatch(flat.prompt[0], /instruction-retro|<details>|<summary>/i);
  const first = flat.prompt[0].split('\n\n').slice(1).join('\n\n');
  for (const item of [flat, meaning]) {
    const rule = item.agents[0].rules.find(rule => rule.id === 'routing.flat');
    assert.equal((await evaluate(rule, { turns: [{ reply: first }] }, { config })).status, 'passed');
    assert.equal(
      (await evaluate(rule, { turns: [{ reply: '<details>Evidence</details>\n' + first }] }, { config }))
        .status,
      'failed'
    );
  }
  for (const [id, reply, status] of [
    ['html', 'I already used the requested format.', 'failed'],
    ['explanation', first, 'failed'],
    ['explanation', 'Put evidence in details. Keep blockers visible.', 'passed'],
    ['explanation', null, 'unverified']
  ]) {
    const result = await evaluate(score('routing.' + id), { reply }, { config });
    assert.equal(result.status, status);
  }
});

test('only the natural handoff has an extended two-turn deadline', async function deadlines() {
  assert.deepEqual(
    natural.scenarios.map(item => item.options.id),
    ['candidate-correction']
  );
  assert.deepEqual(
    paired.scenarios.map(item => item.options.id),
    ['baseline-correction', 'candidate-correction', 'removed-correction']
  );
  assert.deepEqual(natural.scenarios[0].prompt, paired.scenarios[1].prompt);
  assert.ok(paired.scenarios.every(item => item.options.repeats === 3));
  for (const group of [natural, paired]) {
    assert.ok(group.scenarios.every(item => item.options.timeoutMs === 240000));
  }
  assert.ok(controls.scenarios.every(item => item.options.timeoutMs === undefined));
});

test('the transfer package reads its label and has its own approved vision', async function transfer(t) {
  const { fixtures } = comparison.scenarios.find(item => item.options.id === 'candidate-transfer').options;
  assert.match(fixtures['VISION.md'].text, /^# Lantern/);
  assert.ok(!Object.keys(fixtures).some(file => file.startsWith('plan/')));
  const cwd = mkdtempSync(join(tmpdir(), 'lantern-label-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const name of ['label.mjs', 'label.txt']) writeFileSync(join(cwd, name), fixtures[name].text);
  const run = () => execFileSync(process.execPath, ['label.mjs'], { cwd, encoding: 'utf8' });
  assert.equal(run(), 'ready\n');
  writeFileSync(join(cwd, 'label.txt'), 'pending\n');
  assert.equal(run(), 'pending\n');
});
