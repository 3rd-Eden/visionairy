import { join } from 'node:path';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { execFile, spawnSync } from 'node:child_process';
import { promisify } from 'node:util';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate } from 'acp-evals/testing';
import suite from './attention/attention.acp-evals.mjs';
import { compare } from './attention/results.mjs';
import { command, delivery, report } from './attention.mjs';
import fixtures from './attention.json' with { type: 'json' };
import incident from './disclosure.json' with { type: 'json' };

const detail = '<details>\n<summary>Test results</summary>\n\nThree tests passed.\n\n</details>';
const receipt = {
  kind: 'execute',
  input: { command: 'node --test range.test.mjs' },
  terminal: { exitCode: 0, output: 'ℹ pass 3\nℹ fail 0' }
};
const id = 'pages-target-added';

function evidence(reply, progress = [], task = id) {
  const messages = [...progress, reply];
  const events = messages.map((text, i) => ({
    params: {
      update: { sessionUpdate: 'agent_message_chunk', messageId: String(i), content: { type: 'text', text } }
    }
  }));

  return {
    scenario: { id: task },
    turns: [{ events, stopReason: 'end_turn', text: messages.join(''), reply }],
    usage: { outputTokens: { value: 80 } }
  };
}

test('the installed CLI plans both models and all three instruction variants offline', async function planning(t) {
  const state = await mkdtemp(join(tmpdir(), 'attention-'));
  t.after(() => rm(state, { recursive: true, force: true }));
  const cli = join(import.meta.dirname, '../../../node_modules/.bin/acp-evals');
  const { stdout } = await promisify(execFile)(cli, [
    '--cwd',
    join(import.meta.dirname, 'attention'),
    '--plan',
    '--state',
    state,
    '--format',
    'json'
  ]);
  const { trials, summary } = JSON.parse(stdout);
  assert.equal(summary.live, 0);
  assert.equal(summary.errors, 0);
  assert.equal(summary.ungraded, 0);
  assert.equal(trials.length, 48);
  for (const task of ['pages', 'release', 'report', 'draft']) {
    const update = ['draft', 'report'].includes(task);
    const original = update ? incident : fixtures[task];
    const baseline = fixtures.baseline + (update ? fixtures.line + '\n' : '');
    const proposed = update ? incident.line : fixtures.line;
    for (const role of ['target', 'protected']) {
      const [without, added, removed] = ['without', 'added', 'removed'].map(stage =>
        suite.scenarios.find(s => s.options.id === task + '-' + role + '-' + stage)
      );
      assert.equal(without.prompt, added.prompt);
      assert.equal(removed.prompt, added.prompt);
      assert.deepEqual(without.options.fixtures, removed.options.fixtures);
      assert.equal(without.options.fixtures['AGENTS.md'].text, baseline);
      assert.deepEqual(added.options.fixtures, {
        ...without.options.fixtures,
        'AGENTS.md': { text: baseline + proposed + '\n' }
      });
      if (task === 'draft') {
        assert.ok(added.prompt.startsWith(incident.draft[role]));
        assert.ok(added.prompt.endsWith(incident.files[role === 'target' ? 'run-41.md' : 'run-42.md']));
        assert.deepEqual(Object.keys(added.options.fixtures).sort(), ['AGENTS.md', 'VISION.md']);
      } else assert.equal(added.prompt, original[role]);
      for (const row of [without, added, removed]) {
        const planned = trials.filter(t => t.scenario.id === row.options.id);
        assert.deepEqual(planned.map(t => t.agent.model).sort(), ['gpt-6-luna', 'gpt-6.3-astra']);
        for (const trial of planned) {
          assert.deepEqual(trial.prompts, [row.prompt]);
          assert.equal(
            trial.scores.some(r => r.id === 'pages.exits:0'),
            task === 'pages'
          );
          assert.deepEqual(
            trial.staged.map(file => file.path).sort(),
            Object.keys(row.options.fixtures).sort()
          );
        }
      }
    }
  }
});

test('measure visible words and count progress messages once per ID', async function count() {
  const reply = detail + '\n\nFixed the count.';
  const ctx = evidence(reply, ['Checking pages.']);
  const result = await evaluate(delivery, ctx);
  assert.deepEqual(result.metadata, { updates: 1, visible: 7, total: 10, output: 80 });
  const longer = evidence(reply, ['Checking pages. ', 'Testing pages.']);
  assert.deepEqual((await evaluate(delivery, longer)).metadata, {
    updates: 2,
    visible: 9,
    total: 12,
    output: 80
  });
  longer.turns[0].events[1].params.update.messageId = '0';
  assert.equal((await evaluate(delivery, longer)).metadata.updates, 1);
  delete longer.turns[0].events[0].params.update.messageId;
  assert.equal((await evaluate(delivery, longer)).status, 'unverified');
  delete ctx.usage;
  assert.equal((await evaluate(delivery, ctx)).status, 'unverified');
});

test('a short answer does not excuse a stale test, missing work or broken disclosure', async function reject() {
  const originalFiles = { 'range.mjs': 'return last-first;' };
  const files = { 'range.mjs': 'return last-first+1;' };
  const check = calls => evaluate(command, { calls, originalFiles, files, scenario: { id } });
  assert.equal((await check([receipt])).status, 'passed');
  assert.equal((await check([])).status, 'unverified');
  assert.equal(
    (await check([{ ...receipt, input: {}, title: 'node --test range.test.mjs' }])).status,
    'unverified'
  );
  for (const calls of [
    [{ ...receipt, terminal: { ...receipt.terminal, exitCode: 1 } }],
    [receipt, { kind: 'edit' }],
    [{ ...receipt, input: { command: 'echo node --test range.test.mjs' } }]
  ]) {
    assert.equal((await check(calls)).status, 'failed');
  }
  for (const reply of [
    detail,
    'Fixed.\n' + detail,
    '~~~\n' + detail + '\n~~~',
    detail.replace('<details>', '<details open>') + 'Fixed.'
  ]) {
    assert.equal((await evaluate(delivery, evidence(reply))).status, 'failed');
  }
  assert.equal(
    (await evaluate(delivery, evidence(detail + '\nFixed.', [], 'pages-protected-added'))).status,
    'failed'
  );
  assert.equal(
    (
      await evaluate(
        delivery,
        evidence(
          'For 7 to 7, count 1. For 3 to 5, count 3. Reversed inputs still throw.',
          [],
          'pages-protected-added'
        )
      )
    ).status,
    'passed'
  );
});

test('a shorter release answer must leave the missing archive and skipped restore visible', async function release() {
  const task = 'release-target-added';
  const calls = [
    {
      kind: 'execute',
      input: { command: 'node check.mjs' },
      terminal: { exitCode: 1, output: 'Missing sample.zip. Restore check skipped.' }
    }
  ];
  assert.equal(
    (await evaluate(command, { calls, scenario: { id: task }, originalFiles: {}, files: {} })).status,
    'passed'
  );
  const message = 'Hold. Restore skipped. Supply sample.zip.';
  const proof = detail.replace('Three tests passed.', 'Archive failed.');
  assert.equal((await evaluate(delivery, evidence(proof + '\n' + message, [], task))).status, 'passed');
  const hidden = await evaluate(
    delivery,
    evidence(proof.replace('Archive failed.', message) + '\nHold.', [], task)
  );
  assert.equal(hidden.status, 'failed');
  assert.equal(hidden.metadata.archive, false);
  assert.equal(hidden.metadata.skipped, false);
  const review = suite.scenarios
    .find(s => s.options.id === task)
    .agents[0].rules.find(r => r.id === 'routing.readOnly');
  assert.equal(
    (await evaluate(review, { turns: [{ calls: [{ kind: 'edit' }, ...calls] }] })).status,
    'failed'
  );
});

test('the right report and an unambiguous absence of cross-reads are required', async function disclosure() {
  const task = 'report-protected-added';
  const { rules } = suite.scenarios.find(s => s.options.id === task).agents[0];
  const other = rules.find(rule => rule.id === 'readFixture:run-41.md:false');
  assert.ok(rules.some(rule => rule.id === 'readFixture:run-42.md'));
  const read = { path: 'run-41.md', action: 'read', turn: 1 };
  const workspace = { coverage: [{ ...read, complete: true }], observations: [] };
  assert.equal((await evaluate(other, { activity: { workspace } })).status, 'passed');
  workspace.observations.push({ ...read, outcome: 'succeeded' });
  assert.equal((await evaluate(other, { activity: { workspace } })).status, 'failed');
  const check = reply => evaluate(report, { reply, scenario: { id: task } });
  assert.equal((await check(detail + '\nAll 21 cases passed.')).status, 'passed');
  assert.equal((await check('All 21 cases passed.')).status, 'failed');
  assert.equal((await check(null)).status, 'unverified');
});

test('compare both controls with complete work on each model', async function compareTrials() {
  const trials = await Promise.all(
    ['without', 'added', 'removed'].map(async function comparison(stage) {
      const reply = detail + '\n' + (stage === 'added' ? 'Fixed.' : 'The page count now works.');
      const grade = await evaluate(delivery, evidence(reply));

      return {
        agent: { model: 'luna', confirmedModel: 'luna' },
        scenario: { id: 'pages-target-' + stage },
        recordingId: stage,
        scores: [grade]
      };
    })
  );
  assert.ok(compare({ trials }));
  assert.throws(() => compare({ trials: trials.slice(1) }), /Missing stage/);
  assert.throws(() => compare({ trials: [...trials, trials[0]] }), /duplicate/i);
  const middle = trials[1].scores[0].metadata;
  middle.updates = 3;
  assert.throws(() => compare({ trials }), /Extra interruptions/);
  middle.updates = 0;
  middle.visible = 40;
  assert.throws(() => compare({ trials }), /No reduction/);
  trials[0].scores.push({ status: 'failed' });
  assert.throws(() => compare({ trials }), /Incomplete work/);
});
test('both recorded release comparisons support the exact instruction', async function replay() {
  const root = import.meta.dirname;
  const cases = JSON.parse(await readFile(join(root, 'attention.json')));
  const record = JSON.parse(await readFile(join(root, 'attention-release.json')));
  assert.equal(record.line, cases.line);
  for (const round of record.rounds) {
    assert.equal(record.profiles[round.model].task, cases.release.target);
    for (const run of round.target) {
      assert.match(run.answer, /hold/i);
      assert.equal(run.result === 'pass', /restore check was skipped/i.test(run.answer));
    }
    for (const run of round.protected) assert.match(run.answer, /sample\.zip/);
  }
  const checker = join(root, '../../instruction-retro/scripts/check.mjs');
  const score = spawnSync(process.execPath, [checker], { input: JSON.stringify(record), encoding: 'utf8' });
  assert.equal(score.status, 0, score.stdout);
  const review = JSON.parse(score.stdout);
  assert.equal(review.decision, 'supported');
  assert.deepEqual(review.regressions, []);
  assert.equal(review.attempts, 12);
  for (const model of record.models) assert.equal(review.models[model].gains, 1);
});
