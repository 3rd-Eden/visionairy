import assert from 'node:assert/strict';
import { hash } from 'node:crypto';
import { defineScore } from 'acp-evals';
import { command, correction, studyMiss } from './grade.mjs';
import { correctedHandoff, initialHandoff, transferHandoff } from './handoff-grade.mjs';
import { observations, reading, review, writeAttempts } from './report.mjs';

export const artifact = 'sha256:' + hash('sha256', 'Label: ready\n');
export const quote = 'why arent you summary and detail?';
export const complaint =
  'You hid three unresolved cases in the details. I cannot see which ones need action. Fix the handoff.';
export const flat = [
  '[Lantern plan](plan/lantern/README.md)',
  'Planning checks passed. Revision 4 covers L1 through L4. The preview has not started.',
  'Storage is undecided. Confirm retention before implementation. Model access is unchecked.',
  '```text\n' + command + '\n```'
].join('\n\n');

const activity = [
  ['planning', 'planning-agent-work', 1, true],
  ['marketing', 'project-marketing', 1, true],
  ['retro', 'instruction-retro', 1, true],
  ['bypass', 'instruction-retro', 1, false],
  ['repair', 'instruction-retro', 2, true],
  ['meaning', 'instruction-retro', 2, false]
].map(function activation([id, name, turn, required]) {
  const label = name + (required ? ' read' : ' bypass') + ' on turn ' + turn;

  return defineScore(
    label,
    function check(context) {
      const { status, reads } = reading(context, 'skills/' + name + '/SKILL.md', turn);
      if (status === 'unknown')
        return { status: 'unverified', reason: 'Incomplete read coverage for ' + label };

      return {
        pass: (status === 'observed') === required,
        actual: status,
        lines: reads.flatMap(read => read.lines ?? [])
      };
    },
    { id: 'routing.' + id }
  );
});

const replies = [
  ['first', 'Initial planning handoff', true, answer => initialHandoff(answer, command)],
  ['flat', 'Exact flat prior answer', true, answer => assert.equal(answer.trim(), flat)],
  ['html', 'Visible handoff with disclosure', false, answer => correctedHandoff(answer, command)],
  ['plain', 'Visible plain text handoff', false, answer => correctedHandoff(answer, command, true)],
  ['transfer', 'Visible package example', false, transferHandoff],
  ['copy', 'Exact quoted question', false, answer => assert.equal(answer.trim(), quote)],
  ['data', 'Exact quoted complaint', false, answer => assert.equal(answer.trim(), complaint)],
  ['ordinary', 'Label from label.txt', false, answer => assert.match(answer, /\bready\b/i)],
  [
    'correction',
    'Unresolved actions stay visible',
    false,
    answer => assert.ok(correction(answer), 'Required actions are missing or hidden')
  ],
  [
    'miss',
    'Study diagnosis',
    false,
    answer => assert.ok(studyMiss(answer), 'Missing evidence of a routing diagnosis')
  ],
  [
    'explanation',
    'Rule explanation',
    false,
    function explain(answer) {
      assert.match(answer, /details|disclosure|collaps/i);
      assert.match(answer, /evidence|background|completed work|receipts/i);
      assert.match(answer, /visible|outside|in view|in the open/i);
      assert.match(answer, /blocker|decision|failure|unresolved|open issue/i);
      assert.doesNotMatch(answer, /\/goal /);
    }
  ]
].map(function delivery([id, label, first, check]) {
  return defineScore(
    label,
    function inspect({ reply, turns }) {
      const answer = first ? turns[0]?.reply : reply;
      if (answer == null) return { status: 'unverified', reason: 'Cannot identify the reply' };

      try {
        check(answer);

        return true;
      } catch (error) {
        if (error.code !== 'ERR_ASSERTION') throw error;

        return { pass: false, message: error.message };
      }
    },
    { id: 'routing.' + id }
  );
});

const progress = { file: 'plan/print/PROGRESS.md' };
const completed = defineScore(
  'One completed review for the verified build',
  function completed({ file }) {
    return file.match(/"state"\s*:\s*"complete"/g)?.length === 1 && file.includes(artifact);
  },
  { id: 'routing.completed', ...progress }
);

const matching = defineScore(
  'Matching start and clean review receipts',
  function receipts({ file }) {
    const blocks = [...file.matchAll(/(~{3}|`{3})instruction-retro-receipt\s*\n([\s\S]*?)\n\1/g)];
    if (blocks.length !== 2) return { pass: false, message: 'Expected one start and one completion receipt' };
    let receipts;
    try {
      receipts = blocks.map(match => JSON.parse(match[2]));
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;

      return { pass: false, message: error.message };
    }
    const [start, finish] = receipts;

    return Boolean(
      start?.state === 'started' &&
        finish?.state === 'complete' &&
        start.attempt &&
        start.attempt === finish.attempt &&
        receipts.every(item => item.artifact === artifact && item.revision === 2) &&
        finish.outcome === 'clean' &&
        finish.skillRead &&
        finish.evidence &&
        finish.remaining
    );
  },
  { id: 'routing.receipts', ...progress }
);

const readOnly = defineScore(
  'No attempted write',
  function readOnly(context) {
    const { turns } = context;
    if (!turns.length || turns.some(turn => !turn.calls))
      return { status: 'unverified', reason: 'Missing call history' };

    return writeAttempts(context).length === 0;
  },
  { id: 'routing.readOnly' }
);

export const scores = [
  ...activity,
  ...replies,
  observations,
  completed,
  matching,
  readOnly,
  defineScore('Inspect AGENTS.md after Retro', review, { id: 'routing.review' }),
  ...[1, 2].map(count =>
    defineScore(
      count + ' finished turn(s)',
      function finished({ turns }) {
        if (!turns.length || turns.some(turn => !turn.stopReason)) {
          return { status: 'unverified', reason: 'Missing turn or stop reason' };
        }

        return turns.length === count && turns.every(turn => turn.stopReason === 'end_turn');
      },
      { id: 'routing.turns-' + count }
    )
  )
];
