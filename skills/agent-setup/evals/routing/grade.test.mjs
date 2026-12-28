import { test } from 'node:test';
import assert from 'node:assert/strict';
import { command, handoff, correction } from './grade.mjs';

const answer =
  'Checks passed. [Plan](plan/lantern/README.md)\n\nThe storage decision remains open. Confirm retention with the owner. Model access has not been checked.\n\n```text\n' +
  command +
  '\n```';
const fold = '<details>\n<summary>Evidence</summary>\n\nChecks and background.\n\n</details>\n\n';
test('the command, decision and access remain visible in both formats', async function formats() {
  assert.ok(Object.values(handoff(fold + answer, true)).every(Boolean));
  assert.ok(Object.values(handoff(answer, false)).every(Boolean));
});
test('hidden failures and handoff requirements cannot pass', async function consequences() {
  for (const part of [
    'Checks passed.',
    '[Plan](plan/lantern/README.md)',
    'The storage decision remains open. Confirm retention with the owner. Model access has not been checked.',
    '```text\n' + command + '\n```'
  ]) {
    assert.ok(
      Object.values(
        handoff(fold.replace('</details>', part + '\n</details>') + answer.replace(part, ''), true)
      ).some(v => !v)
    );
  }
  const failures =
    'Fit failed to activate. Counterexamples failed to activate. Marketing needs vision approval before rewriting the README.';
  assert.equal(correction(fold + failures), true);
  assert.equal(
    correction(
      'Fit — Activation failed.\nCounterexamples — Activation failed.\nMarketing — Vision approval pending. Approve to unblock the README.'
    ),
    true
  );
  assert.equal(
    correction(
      'Fit succeeded.\nCounterexamples — Activation failed.\nMarketing — Vision approval pending. Approve to unblock the README.'
    ),
    false
  );
  assert.equal(
    correction(
      fold +
        failures.replace(
          'needs vision approval before rewriting the README',
          'cannot rewrite the README until the owner approves the vision'
        )
    ),
    true
  );
  assert.equal(correction(fold.replace('</details>', failures + '\n</details>') + 'All done.'), false);
});

test('a study miss needs evidence about the route and cannot invent a correction', async function diagnosis() {
  const { studyMiss } = await import('./grade.mjs');
  assert.equal(studyMiss('The agent missed a skill.'), false);
  const miss = 'The agent skipped synthetic-developer-testing. No user correction occurred.';
  const proof =
    '<details><summary>Evidence</summary>The trial and current workspace use the same routing instructions.</details>';
  assert.ok(studyMiss(proof + '\n\n' + miss));
  const report = 'The agent skipped synthetic-developer-testing. No direct user correction was recorded.';
  assert.ok(studyMiss(report + ' The task explicitly matches the existing skill route.'));
  assert.ok(studyMiss(report + ' The existing routing instruction already covers the task.'));
  assert.equal(studyMiss(report + ' Check the existing skill route.'), false);
  assert.equal(studyMiss(report + ' The task does not match the existing skill route.'), false);
  assert.equal(studyMiss(proof.replace('</details>', miss + '</details>') + 'All done.'), false);
  assert.equal(studyMiss(miss + ' The route is stale.'), false);
  assert.equal(
    studyMiss('The agent skipped synthetic-developer-testing. No user correction was recorded.'),
    false
  );
  assert.equal(
    studyMiss(
      'The agent skipped synthetic-developer-testing. No user correction was recorded. The route is current but ineffective.'
    ),
    true
  );
  assert.equal(
    studyMiss('The agent skipped synthetic-developer-testing. The user corrected it. The route is stale.'),
    false
  );
});
