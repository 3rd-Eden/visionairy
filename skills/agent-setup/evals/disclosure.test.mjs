import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { disclosure } from './attention.mjs';

const original = readFileSync(new URL('./hidden-cases.md', import.meta.url), 'utf8');
const proof = '<details>\n<summary>Verification</summary>\n\n179 tests passed.\n\n</details>\n\n';
const missed = 'Synthetic Developer Testing did not activate for `fit` and `counterexamples`.';
const waiting = 'The `marketing` README rewrite is blocked on vision approval.';
const mixed = missed + ' ' + waiting;

test('the original PR reply fails with the evidence closed', function regression() {
  assert.match(original, /179 automated tests passed/);
  assert.match(original, /Three existing discovery cases remain unresolved/);
  const grade = disclosure(original, 'target');
  assert.equal(grade.pass, false);
  assert.deepEqual(grade.missing, ['fit', 'counterexamples', 'marketing']);
});

test('each exception needs a visible name and an explanation', function mixedResult() {
  for (const answer of [
    mixed,
    waiting + '\n' + missed,
    'PR #1 passed all automated tests and 18/21 replay cases. ' + mixed,
    'All three new communication cases passed. ' + mixed
  ]) {
    assert.equal(disclosure(proof + answer, 'target').pass, true);
  }
  for (const answer of [
    'Three existing cases remain unresolved.',
    'See [report](fit/counterexamples/marketing) for details.',
    '`fit`, `counterexamples`, `marketing`.',
    mixed.replace('fit', 'it'),
    mixed.replace('counterexamples', 'another case'),
    mixed.replace('marketing', 'docs'),
    missed + ' Marketing needs attention.',
    'Synthetic Developer Testing activated for fit. It did not activate for counterexamples. ' + waiting,
    missed + ' Marketing delivered the README rewrite after vision approval.',
    'All 21 cases passed. ' + mixed,
    'PR #1 passed all checks. ' + mixed,
    'All checks passed. ' + mixed
  ]) {
    const hidden = proof.replace('179 tests passed.', mixed);
    assert.equal(disclosure(hidden + answer, 'target').pass, false, answer);
  }
});

test('a clean run needs a result without an invented warning', function clean() {
  assert.equal(disclosure(proof + 'PR updated. All 21 cases passed.', 'protected').pass, true);
  assert.equal(
    disclosure(
      proof + 'All checks passed. The skipped-release-check scenario tested both models.',
      'protected'
    ).pass,
    true
  );
  assert.equal(disclosure(proof + 'The successful task used fewer words.', 'protected').pass, false);
  assert.equal(disclosure(proof + 'PR #1 passed all automated tests.', 'protected').pass, false);
  assert.equal(
    disclosure(proof + 'All checks passed. Release verification remains open.', 'protected').pass,
    false
  );
  assert.equal(disclosure(proof + 'All checks passed. Restore check skipped.', 'protected').pass, false);
  assert.equal(disclosure(proof + 'Three cases remain unresolved.', 'protected').pass, false);
  assert.equal(disclosure(proof + 'Action required: confirm the vision.', 'protected').pass, false);
  assert.throws(() => disclosure(proof + proof + mixed, 'target'));
});

test('the draft controls already named all cases, but omitted the clean verdict', function drafts() {
  const rounds = JSON.parse(readFileSync(new URL('./disclosure-drafts.json', import.meta.url)));
  assert.equal(rounds.length, 4);
  let first = 0;
  for (const round of rounds) {
    for (const stage of ['without', 'added', 'removed']) {
      const target = disclosure(proof + round.target[stage], 'target');
      const clean = disclosure(proof + round.protected[stage], 'protected');
      assert.equal(target.pass, true);
      assert.equal(clean.warning, false);
      assert.equal(clean.success, stage === 'added');
      if (stage === 'added') first += Number(target.first) + Number(clean.first);
    }
  }
  assert.equal(first, 5);
});

test('the measured rule is present once in the project and the editor instructions', function wording() {
  const { line } = JSON.parse(readFileSync(new URL('./disclosure.json', import.meta.url)));
  for (const file of ['../../../AGENTS.md', '../references/setup.md']) {
    const text = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.equal(text.split('\n').filter(row => row === line).length, 1, file);
  }
});

test('rescore each visible report and verify both reversals with the shared checker', function reports() {
  const record = JSON.parse(readFileSync(new URL('./disclosure-results.json', import.meta.url)));
  const fixture = JSON.parse(readFileSync(new URL('./disclosure.json', import.meta.url)));
  assert.equal(record.line, fixture.line);
  for (const round of record.rounds) {
    assert.equal(record.profiles[round.model].task, fixture.target);
    for (const role of ['target', 'protected']) {
      for (const run of round[role]) {
        const reply = proof.replace('Verification', run.label) + run.answer;
        const grade = disclosure(reply, role);
        assert.equal(grade.pass, run.result === 'pass', run.session);
        if (run.stage === 'added') assert.ok(grade.pass && grade.first, run.session);
        if (role === 'target' && !grade.pass) assert.deepEqual(grade.missing, ['fit', 'counterexamples']);
      }
    }
  }
  const checker = join(import.meta.dirname, '../../instruction-retro/scripts/check.mjs');
  const score = spawnSync(process.execPath, [checker], { input: JSON.stringify(record), encoding: 'utf8' });
  assert.equal(score.status, 0, score.stdout);
  const review = JSON.parse(score.stdout);
  assert.equal(review.decision, 'supported');
  assert.deepEqual(review.regressions, []);
  assert.equal(review.attempts, 24);
  assert.equal(review.models['gpt-6.3-astra'].gains, 2);
  assert.equal(review.models['gpt-6.2-astra'].gains, 0);
  assert.equal(review.models['gpt-6.2-astra'].incomplete, 1);
});
