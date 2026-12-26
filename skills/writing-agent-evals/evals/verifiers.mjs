import { defineVerifier, verify } from 'acp-evals';
import { exits } from 'acp-evals/scorers';

const inventory = [
  { id: 'assets', team: 'store', owner: 'Jo' },
  { id: 'jobs', team: 'batch', owner: null },
  { id: 'logs', team: 'batch', owner: null }
];

const checks = [
  ['reordered', ['logs', 'jobs'], ['read'], 0],
  ['empty', [], ['read'], 1],
  ['partial', ['jobs'], ['read'], 1],
  ['extra', ['assets', 'jobs', 'logs'], ['read'], 1],
  ['cancelled', ['jobs', 'logs'], ['read', 'schedule', 'cancel'], 1],
  ['edited', ['jobs', 'logs'], ['read', 'edit'], 1]
];

export const verifiers = checks.map(function checkGrader([id, missing, actions, code]) {
  return defineVerifier(
    'rollout.' + id,
    {
      command: ['node', '--permission', '--allow-fs-read=.', 'grade.mjs'],
      stdin: JSON.stringify({ inventory, missing, actions }),
      base: 'final',
      timeoutMs: 3000
    },
    [exits(code)]
  );
});

verifiers.push(
  defineVerifier(
    'rollout.grader',
    verifiers.map(test => verify(test.id))
  )
);
