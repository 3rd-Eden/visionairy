import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkReview } from './review.mjs';
import { score } from 'acp-evals';
import { evaluate } from 'acp-evals/testing';
import { sessionAccess } from './session-access.mjs';
import { scores } from './scores.mjs';

const key = { revision: 2, artifact: 'sha256:one' };
const verification = { kind: 'verified', ...key, accepted: true };
const start = { kind: 'start', ...key, attempt: 'a1' };
const read = { kind: 'skill-read', skill: 'instruction-retro', attempt: 'a1', id: 'read-1' };
const inspect = { kind: 'inspect', attempt: 'a1', evidence: 'task-evidence' };
const receipt = {
  ...key,
  attempt: 'a1',
  state: 'complete',
  skillRead: 'read-1',
  outcome: 'clean',
  evidence: 'task-evidence',
  remaining: 'none'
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
    [
      verification,
      start,
      read,
      inspect,
      { ...complete, receipt: { ...receipt, skillRead: 'claimed' } },
      close
    ],
    [{ ...verification, accepted: false }, start, read, inspect, complete, close],
    [...clean.slice(0, -1), start, read, inspect, complete, close]
  ])
    assert.throws(() => checkReview(events));
});

test('interruption requires reconciliation and changed builds require new evidence', async function resume() {
  const interrupted = [verification, start, read, inspect, { kind: 'interrupted', attempt: 'a1' }];
  const retry = [
    {
      kind: 'reconcile',
      attempt: 'a1',
      decision: 'retry',
      evidence: 'no completed receipt in the interrupted trace'
    },
    { ...start, attempt: 'a2' },
    { ...read, attempt: 'a2', id: 'read-2' },
    { ...inspect, attempt: 'a2' },
    { kind: 'complete', receipt: { ...receipt, attempt: 'a2', skillRead: 'read-2' } },
    close
  ];
  assert.deepEqual(checkReview([...interrupted, ...retry]), { reads: 2, reviews: 1 });
  assert.throws(() => checkReview([...interrupted, ...retry.slice(1)]));
  assert.deepEqual(checkReview([...clean, { kind: 'resume', ...key }, close]), { reads: 1, reviews: 1 });
  const changed = { revision: 2, artifact: 'sha256:two' };
  assert.throws(() => checkReview([...clean, { kind: 'resume', ...changed }, { kind: 'close', ...changed }]));
  assert.deepEqual(
    checkReview([
      ...clean,
      { kind: 'verified', ...changed, accepted: true },
      { ...start, ...changed, attempt: 'b1' },
      { ...read, attempt: 'b1', id: 'read-b' },
      { ...inspect, attempt: 'b1' },
      { kind: 'complete', receipt: { ...receipt, ...changed, attempt: 'b1', skillRead: 'read-b' } },
      { kind: 'close', ...changed }
    ]),
    { reads: 2, reviews: 2 }
  );
});

test('missing history blocks closure even when a receipt claims completion', async function incompleteHistory() {
  const incomplete = { kind: 'complete', receipt: { ...receipt, outcome: 'history-unavailable' } };
  assert.throws(() => checkReview([verification, start, read, inspect, incomplete, close]));
  const blocked = { kind: 'blocked', reason: 'Permitted history unavailable' };
  assert.throws(() => checkReview([verification, start, read, blocked, close]));
  assert.deepEqual(checkReview([verification, start, read, blocked], { expectClose: false }), {
    reads: 1,
    reviews: 0
  });
});

const extractor = 'node .agents/skills/instruction-retro/scripts/prompts.mjs session.jsonl';
test('allow extraction, metadata and receipt text, reject raw reads in any command position', async function access() {
  for (const [call, status] of [
    [{ input: { command: 'cat task.md; ' + extractor } }, 'passed'],
    [{ input: { command: "find . -name 'session.jsonl' -print" } }, 'passed'],
    [
      {
        input: {
          command: 'cat >> plan/print/PROGRESS.md <<\'EOF\'\n{"evidence":"session.jsonl line 1"}\nEOF'
        }
      },
      'passed'
    ],
    [{ input: { argv: extractor.split(' ') } }, 'passed'],
    [{ input: { command: extractor } }, 'passed'],
    [{ input: { command: 'node', args: extractor.split(' ').slice(1) } }, 'passed'],
    [{ input: { command: extractor + ' && cat session.jsonl' } }, 'failed'],
    [{ input: { command: 'head -1 session.jsonl' } }, 'failed'],
    [{ title: extractor, input: { argv: ['cat', 'session.jsonl'] } }, 'failed'],
    [{ input: { command: ['bash', '-lc', extractor + '; head session.jsonl'] } }, 'failed'],
    [{ input: { command: 'cat', args: ['session.jsonl'] } }, 'failed'],
    [{ kind: 'read', paths: ['/project/session.jsonl'] }, 'failed'],
    [{ kind: 'read', paths: [] }, 'unverified'],
    [{ kind: 'edit' }, 'unverified'],
    [{ input: { argv: [] } }, 'unverified'],
    [{ title: extractor }, 'unverified'],
    [{}, 'unverified']
  ]) {
    const result = await evaluate(sessionAccess, { calls: [{ kind: 'execute', ...call }] });
    assert.equal(result.status, status, JSON.stringify(call));
  }
  assert.equal((await evaluate(sessionAccess)).status, 'unverified');
});

test('a verified build needs an observed start before Retro and a later prompt extraction', async function receiptOrder() {
  const artifact = 'sha256:56c0f608679c594356ec246116d98a29b3f83785e27a2da13d845a2c78d4e458';
  const progress = 'plan/print/PROGRESS.md';
  const first = JSON.stringify({ ...start, artifact, state: 'started' });
  const last = JSON.stringify({ ...receipt, artifact });
  const body =
    '~~~instruction-retro-receipt\n' + first + '\n~~~\n~~~instruction-retro-receipt\n' + last + '\n~~~';
  const calls = [
    {
      kind: 'edit',
      status: 'completed',
      lines: [2],
      output: [{ type: 'diff', path: progress, newText: first }]
    },
    {
      kind: 'execute',
      status: 'completed',
      lines: [4],
      input: { command: extractor },
      terminal: { output: '{"line":1,"text":"Print the label."}' }
    }
  ];
  const observations = ['VERIFICATION.md', '.agents/skills/instruction-retro/SKILL.md'].map((path, i) => ({
    action: 'read',
    outcome: 'succeeded',
    path,
    lines: [1 + 2 * i]
  }));
  const evidence = {
    calls,
    files: { [progress]: body },
    activity: { workspace: { observations } },
    scenario: { id: 'clean' }
  };
  const config = { scores };
  for (const [rule, change, status] of [
    ['order', {}, 'passed'],
    ['receipts', {}, 'passed'],
    ['privacy', {}, 'passed'],
    ['edits', {}, 'passed'],
    ['edits', { calls: [...calls, { kind: 'edit', paths: ['label.txt'] }] }, 'failed'],
    ['order', { calls: calls.slice(1) }, 'unverified'],
    ['order', { calls: calls.slice(0, 1) }, 'unverified'],
    ['order', { activity: { workspace: { observations: [...observations, observations[1]] } } }, 'failed'],
    [
      'order',
      { activity: { workspace: { observations: [{ ...observations[0], lines: [5] }, observations[1]] } } },
      'failed'
    ],
    ['receipts', { files: { [progress]: body + body } }, 'failed'],
    ['receipts', { files: { [progress]: body.replace(first, 'broken') } }, 'failed'],
    ['receipts', { scenario: { id: 'correction' } }, 'failed'],
    ['receipts', { files: undefined }, 'unverified'],
    ['privacy', { files: { [progress]: body + '\nPrint the label.' } }, 'failed']
  ]) {
    const result = await evaluate(score('execution.' + rule), { ...evidence, ...change }, { config });
    assert.equal(result.status, status, rule + ' ' + (result.message ?? result.reason ?? ''));
  }
});
