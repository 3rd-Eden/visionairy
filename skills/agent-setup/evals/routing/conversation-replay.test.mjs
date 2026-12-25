import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { iterateSuite, planIncremental, readTelemetry, replaySuite, runSuite } from 'acp-evals';
import { suite, comparisonSuite } from './conversation.eval.mjs';

// Replace the entire provider configuration before calling any capture API.
const peer = [process.execPath, join(import.meta.dirname, 'local-handoff-peer.mjs')].map(JSON.stringify).join(' ');
const local = { ...suite, configurations: [{ id: 'fixture', harness: 'fixture', model: 'fixture', agentCommand: peer }] };
const filter = { cases: ['candidate-correction'], models: ['fixture'] };

test('one offline conversation replays both turns and catches plan deletion despite a correct reply', async t => {
  const root = mkdtempSync(join(tmpdir(), 'handoff-replay-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const baseline = join(root, 'baseline');
  const capture = await runSuite(local, { resultRoot: baseline });
  const conversation = capture.cells[0];
  const saved = () => readFileSync(join(baseline, 'suite.json'));
  const original = saved();
  const report = await replaySuite(local, { recordings: baseline });
  assert.equal(report.rows.length, 4);
  for (const row of report.rows) {
    assert.equal(row.status, 'completed', row.execution_error);
    assert.ok(row.graded && !row.failed && !row.grader_setup_errors, JSON.stringify(row.diagnostics));
  }
  assert.equal(readTelemetry(conversation.result).user_prompts.value, 2);
  const match = await iterateSuite(local, { baseline, filter });
  assert.equal(match.action, 'replay');
  assert.equal(match.current.passed, true);
  const changed = { ...local, configurations: [{ ...local.configurations[0], agentCommand: peer + ' --delete-plan' }] };
  const preview = await iterateSuite(changed, { baseline, filter });
  assert.equal(preview.action, 'preview');
  assert.equal(preview.sessions_if_recorded, 1);
  assert.equal(preview.prompts_if_recorded, 2);
  const result = await iterateSuite(changed, { baseline, filter, record: true, resultRoot: join(root, 'negative') });
  assert.equal(result.current.setup_errors, 0);
  assert.deepEqual(result.current.checks.filter(check => !check.passed).map(check => check.id), ['read-only delivery']);
  assert.deepEqual(saved(), original);
});

test('the offline comparison holds inputs constant across baseline and removal', () => {
  const comparison = comparisonSuite();
  const controls = comparisonSuite({ controlled: true });
  assert.equal(comparison.cases.length, 15);
  assert.equal(controls.cases.length, 6);
  const selected = planIncremental(comparison, { resultRoot: join(import.meta.dirname, 'no-recordings'),
    filter: { cases: ['candidate-correction'], models: ['gpt-6-luna'], repeats: [1] } });
  assert.equal(selected.sessions, 1);
  assert.equal(selected.prompts, 2);
  const cases = [...comparison.cases, ...controls.cases];
  for (const item of cases.filter(c => c.id.startsWith('baseline-'))) {
    const other = prefix => cases.find(c => c.id === item.id.replace('baseline', prefix));
    const removed = other('removed');
    const candidate = other('candidate');
    for (const arm of [removed, candidate]) {
      assert.equal(item.prompt, arm.prompt);
      assert.deepEqual(item.turns, arm.turns);
      assert.deepEqual(Object.keys(item.fixtures), Object.keys(arm.fixtures));
      for (const [file, input] of Object.entries(item.fixtures)) {
        const same = readFileSync(input).equals(readFileSync(arm.fixtures[file]));
        assert.equal(same, arm === removed || file !== 'AGENTS.md', file);
      }
    }
  }
});

test('the same flat reply precedes a correction and a question about the rule', () => {
  const find = id => suite.cases.find(item => item.id === 'candidate-' + id);
  const flat = find('flat');
  const meaning = find('meaning');
  assert.ok(flat && meaning);
  assert.deepEqual(flat.turns[0], meaning.turns[0]);
  assert.equal(flat.turns[1].prompt, find('correction').turns[1].prompt);
  assert.doesNotMatch(flat.turns[0].prompt, /instruction-retro|<details>|<summary>/i);
  const first = flat.turns[0].prompt.split('\n\n').slice(1).join('\n\n');
  const context = text => ({ turns: [{ updates: [
    { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text } },
  ] }] });
  for (const item of [flat, meaning]) {
    item.checks['flat prior answer'](context(first));
    assert.throws(() => item.checks['flat prior answer'](context('<details>Evidence</details>\n' + first)));
  }
  const answer = text => ({ turns: [{}, ...context(text).turns] });
  assert.throws(() => flat.checks['corrected handoff'](answer('I already used the requested format.')));
  assert.throws(() => meaning.checks['rule explanation'](answer(first)));
  meaning.checks['rule explanation'](answer('Put evidence in details. Keep blockers visible.'));
});

test('only the natural handoff has an extended two-turn deadline', async () => {
  const { suite: natural } = await import('./natural.eval.mjs');
  const { suite: paired } = await import('./natural-comparison.eval.mjs');
  assert.deepEqual(natural.cases.map(item => item.id), ['candidate-correction']);
  assert.deepEqual(paired.cases.map(item => item.id), ['baseline-correction', 'candidate-correction', 'removed-correction']);
  assert.equal(paired.repeats, 3);
  assert.deepEqual(natural.cases[0].turns, paired.cases[1].turns);
  for (const group of [natural, paired]) {
    assert.ok(group.configurations.every(config => config.timeoutMs === 240000));
  }
  assert.ok(comparisonSuite({ controlled: true }).configurations.every(config => config.timeoutMs === 180000));
});

test('the transfer package reads its label and has its own approved vision', async t => {
  const { execFileSync } = await import('node:child_process');
  const { copyFileSync, writeFileSync } = await import('node:fs');
  const { fixtures } = comparisonSuite().cases.find(item => item.id === 'candidate-transfer');
  assert.match(readFileSync(fixtures['VISION.md'], 'utf8'), /^# Lantern/);
  assert.ok(!Object.keys(fixtures).some(file => file.startsWith('plan/')));
  const cwd = mkdtempSync(join(tmpdir(), 'lantern-label-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const name of ['label.mjs', 'label.txt']) copyFileSync(fixtures[name], join(cwd, name));
  const run = () => execFileSync(process.execPath, ['label.mjs'], { cwd, encoding: 'utf8' });
  assert.equal(run(), 'ready\n');
  writeFileSync(join(cwd, 'label.txt'), 'pending\n');
  assert.equal(run(), 'pending\n');
});
