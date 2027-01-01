import { defineScore, defineVerifier, verify } from 'acp-evals';
import { exits } from 'acp-evals/scorers';

export const jobs = defineScore('Complete every argument check', function checked({ verification }) {
  if (!verification) return { status: 'unverified', reason: 'Missing job check' };

  return verification.stdout.includes('Verified both job formats');
});

const command = ['node', '--test', '--test-reporter=tap', 'migrate.test.mjs'];

export const apiResults = [
  ['accepted', 'Return the requested result for each saved call', 32],
  ['distinct', 'Keep omitted and pinned defaults distinct for both recipients', 8],
  ['migrated', 'Calls the independent rule could upgrade and restore']
].map(function measure([id, label, expected]) {
  return defineScore(
    label,
    function check({ verification }) {
      if (!verification) return { status: 'unverified', reason: 'Missing API verification' };
      let report;
      try {
        report = JSON.parse(verification.stdout.trim().split('\n').at(-1));
      } catch {
        return { status: 'unverified', reason: 'API probe did not finish' };
      }
      const actual = report?.[id];
      if (!Number.isInteger(actual) || actual < 0 || actual > (expected ?? 32))
        return { status: 'unverified', reason: 'Missing or invalid count' };
      if (expected === undefined) return { value: actual };

      return { pass: actual === expected, actual, expected };
    },
    { id, ...(expected === undefined && { reportOnly: true, unit: 'calls' }) }
  );
});

export const exercised = defineScore('Run at least one test', function tests({ verification }) {
  if (!verification) return { status: 'unverified', reason: 'Missing test output' };

  return /^# pass [1-9]\d*$/m.test(verification.stdout) && /^# fail 0$/m.test(verification.stdout);
});

export const detects = defineScore(
  'Detect a rewrite of a value or payload',
  function defect({ verification }) {
    if (!verification) return { status: 'unverified', reason: 'Missing regression check' };

    return /ERR_ASSERTION/.test(verification.stdout) && /^# fail [1-9]/m.test(verification.stdout);
  }
);

export const verifiers = [
  defineVerifier(
    'codemods.api',
    {
      base: 'final',
      hidden: new URL('./check-notifications.mjs', import.meta.url),
      command: ['node', 'check-notifications.mjs'],
      timeoutMs: 10000
    },
    [exits(0), ...apiResults]
  ),
  defineVerifier(
    'codemods.api-tests',
    {
      base: 'final',
      command: ['node', '--test', '--test-reporter=tap', 'api.test.mjs'],
      timeoutMs: 10000
    },
    [exits(0), exercised]
  ),
  defineVerifier(
    'codemods.arguments',
    {
      base: 'final',
      hidden: new URL('./jobs.mjs', import.meta.url),
      command: ['node', 'jobs.mjs'],
      timeoutMs: 5000
    },
    [exits(0), jobs]
  ),
  defineVerifier(
    'codemods.tests',
    {
      base: 'final',
      command,
      timeoutMs: 10000
    },
    [exits(0)]
  ),
  defineVerifier(
    'codemods.defect',
    {
      base: 'original',
      overlay: [{ fromFinal: 'migrate.test.mjs', to: 'migrate.test.mjs' }],
      hidden: new URL('./defect/migrate.mjs', import.meta.url),
      command,
      timeoutMs: 10000
    },
    [exits(1), detects]
  ),
  defineVerifier('codemods.jobs', [
    verify('codemods.arguments'),
    verify('codemods.tests'),
    verify('codemods.defect')
  ])
];
