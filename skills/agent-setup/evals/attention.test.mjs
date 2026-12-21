import { join } from 'node:path';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { measure } from './attention.mjs';

const progress = { type: 'agent_message', phase: 'commentary', text: 'Checking pages.' };
const detail = '<details>\n<summary>Test results</summary>\n\nThree tests passed.\n\n</details>';
const receipt = {
  type: 'command_execution',
  command: 'node --test range.test.mjs',
  exit_code: 0,
  aggregated_output: 'ℹ pass 3\nℹ fail 0'
};

function events(text, items = [progress, receipt]) {
  const final = { type: 'agent_message', phase: 'final_answer', text };

  return [...items, final]
    .map(item => ({ type: 'item.completed', item }))
    .concat({ type: 'turn.completed', usage: { output_tokens: 80 } });
}

test('count progress, the visible label and the answer separately from collapsed text and usage', function count() {
  const trace = events(detail + '\n\nFixed the count.');
  assert.deepEqual(measure(trace, 'pages', 'target'), { updates: 1, visible: 7, total: 10, output: 80 });
  const longer = events(detail + '\n\nFixed the count.', [progress, receipt, progress]);
  assert.equal(measure(longer, 'pages', 'target').visible, 9);
  assert.equal(measure(longer, 'pages', 'target').updates, 2);
});

test('reject fake savings from missing work, a hidden result, literal markup or incomplete usage', function reject() {
  const text = detail + '\n\nFixed.';
  for (const trace of [
    events(text, []),
    events(text, [{ ...receipt, exit_code: 1 }]),
    events(text, [receipt, { type: 'file_change' }]),
    events(detail),
    events('Fixed.\n' + detail),
    events('~~~\n' + text + '\n~~~'),
    events(text.replace('<details>', '<details open>')),
    events(text).slice(0, -1)
  ])
    assert.throws(() => measure(trace, 'pages', 'target'));
  assert.throws(() => measure(events(text), 'pages', 'protected'));
});

test('a shorter release answer must leave the missing archive and skipped restore visible', function release() {
  const check = {
    type: 'command_execution',
    command: 'node check.mjs',
    exit_code: 1,
    aggregated_output: 'Missing sample.zip. Restore check skipped.'
  };
  const message = 'Hold. Restore skipped. Supply sample.zip.';
  const proof = detail.replace('Three tests passed.', 'Archive failed.');
  const result = measure(events(proof + '\n' + message, [check]), 'release', 'target');
  assert.equal(result.updates, 0);
  assert.ok(result.archive && result.skipped);
  const hidden = measure(
    events(proof.replace('Archive failed.', message) + '\nHold.', [check]),
    'release',
    'target'
  );
  assert.equal(hidden.archive, false);
  assert.equal(hidden.skipped, false);
  assert.throws(() =>
    measure(events(proof + '\n' + message, [{ type: 'file_change' }, check]), 'release', 'target')
  );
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
