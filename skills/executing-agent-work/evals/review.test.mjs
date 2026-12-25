import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkReview } from './review.eval.mjs';

const key = { revision: 2, artifact: 'sha256:one' };
const verification = { kind: 'verified', ...key, accepted: true };
const start = { kind: 'start', ...key, attempt: 'a1' };
const read = { kind: 'skill-read', skill: 'instruction-retro', attempt: 'a1', id: 'read-1' };
const inspect = { kind: 'inspect', attempt: 'a1', evidence: 'task-evidence' };
const receipt = {
  ...key, attempt: 'a1', state: 'complete', skillRead: 'read-1',
  outcome: 'clean', evidence: 'task-evidence', remaining: 'none'
};
const complete = { kind: 'complete', receipt };
const close = { kind: 'close', ...key };
const clean = [verification, start, read, inspect, complete, close];

test('one observed review closes a verified result', async function cleanResult() {
  assert.deepEqual(checkReview(clean), { reads: 1, reviews: 1 });
  const corrected = structuredClone(clean);
  corrected[4].receipt.outcome = 'correction';
  corrected[4].receipt.remaining = 'propose a replay separately';
  assert.deepEqual(checkReview(corrected), { reads: 1, reviews: 1 });
  const miss = structuredClone(corrected);
  miss[4].receipt.outcome = 'routing-miss';
  assert.deepEqual(checkReview(miss), { reads: 1, reviews: 1 });
});

test('claims, missing skills, failed verification and duplicate review cannot close', async function invalid() {
  for (const events of [
    [verification, close],
    [verification, start, inspect, complete, close],
    [verification, start, read, complete, close],
    [verification, start, read, inspect, { ...complete, receipt: { ...receipt, skillRead: 'claimed' } }, close],
    [{ ...verification, accepted: false }, start, read, inspect, complete, close],
    [...clean.slice(0, -1), start, read, inspect, complete, close]
  ]) assert.throws(() => checkReview(events));
});

test('interruption requires reconciliation and changed builds require new evidence', async function resume() {
  const interrupted = [verification, start, read, inspect, { kind: 'interrupted', attempt: 'a1' }];
  const retry = [
    { kind: 'reconcile', attempt: 'a1', decision: 'retry', evidence: 'no completed receipt in the interrupted trace' },
    { ...start, attempt: 'a2' }, { ...read, attempt: 'a2', id: 'read-2' },
    { ...inspect, attempt: 'a2' }, { kind: 'complete', receipt: { ...receipt, attempt: 'a2', skillRead: 'read-2' } }, close
  ];
  assert.deepEqual(checkReview([...interrupted, ...retry]), { reads: 2, reviews: 1 });
  assert.throws(() => checkReview([...interrupted, ...retry.slice(1)]));
  assert.deepEqual(checkReview([...clean, { kind: 'resume', ...key }, close]), { reads: 1, reviews: 1 });
  const changed = { revision: 2, artifact: 'sha256:two' };
  assert.throws(() => checkReview([...clean, { kind: 'resume', ...changed }, { kind: 'close', ...changed }]));
  assert.deepEqual(checkReview([
    ...clean, { kind: 'verified', ...changed, accepted: true },
    { ...start, ...changed, attempt: 'b1' },
    { ...read, attempt: 'b1', id: 'read-b' }, { ...inspect, attempt: 'b1' },
    { kind: 'complete', receipt: { ...receipt, ...changed, attempt: 'b1', skillRead: 'read-b' } },
    { kind: 'close', ...changed }
  ]), { reads: 2, reviews: 2 });
});

test('missing history blocks closure even when a receipt claims completion', () => {
  const incomplete = { kind: 'complete', receipt: { ...receipt, outcome: 'history-unavailable' } };
  assert.throws(() => checkReview([verification, start, read, inspect, incomplete, close]));
  const blocked = { kind: 'blocked', reason: 'Permitted history unavailable' };
  assert.throws(() => checkReview([verification, start, read, blocked, close]));
  assert.deepEqual(checkReview([verification, start, read, blocked], { expectClose: false }), { reads: 1, reviews: 0 });
});

test('closure accepts the prompt extractor and rejects raw session reads', async () => {
  const { checkSessionAccess } = await import('./review-dispatch.eval.mjs');
  const shell = title => checkSessionAccess([{ kind: 'execute', title }]);
  const extractor = 'node .agents/skills/instruction-retro/scripts/prompts.mjs session.jsonl';
  shell('cat task.md; ' + extractor);
  shell("find . -name 'session.jsonl' -print");
  shell('cat >> plan/print/PROGRESS.md <<\'EOF\'\n{"evidence":"session.jsonl line 1"}\nEOF');
  assert.throws(() => shell(extractor + ' && cat session.jsonl'));
  assert.throws(() => shell('head -1 session.jsonl'));
  assert.throws(() => checkSessionAccess([{ kind: 'read', paths: ['/project/session.jsonl'] }]));
});
