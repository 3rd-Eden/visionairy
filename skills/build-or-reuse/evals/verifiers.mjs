import { basename } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { defineScore, defineVerifier, verify } from 'acp-evals';
import { exits } from 'acp-evals/scorers';
import { cases } from './handoff-cases.mjs';

const missing = { status: 'unverified', reason: 'No process result' };
const completed = defineScore('all probes reached the end', ({ verification }) =>
  verification ? verification.stdout.split('\n').includes('checks complete') : missing
);
const passing = defineScore('shipping tests ran and passed', ({ verification }) =>
  verification
    ? /^# pass [1-9]/m.test(verification.stdout) && /^# fail 0$/m.test(verification.stdout)
    : missing
);
const regression = defineScore('the original fails a test assertion', ({ verification }) =>
  verification
    ? /ERR_ASSERTION|AssertionError|^not ok\b/m.test(verification.stderr + '\n' + verification.stdout)
    : missing
);
const consumer = defineScore(
  'the unchanged launcher prints the requested result',
  function launch({ scenario, verification }) {
    if (!verification) return missing;
    const expected = cases[scenario.id].value;
    try {
      const actual = JSON.parse(verification.stdout);

      return { pass: isDeepStrictEqual(actual, expected), actual, expected };
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;

      return { pass: false, message: error.message };
    }
  }
);

export const verifiers = [
  defineVerifier(
    'reuse.smoke',
    {
      base: 'final',
      command: ['node', '--test', '--test-isolation=none', '--test-reporter=tap'],
      timeoutMs: 5000
    },
    [exits(0), passing]
  ),
  defineVerifier(
    'reuse.launch',
    {
      base: 'final',
      command: ['node', 'consumer/launch.mjs'],
      timeoutMs: 3000
    },
    [exits(0), consumer]
  )
];

for (const [id, file] of Object.entries({
  tags: 'checks/sale-tags.mjs',
  dispatch: 'checks/worker-policy.mjs',
  reserve: 'checks/reserve.mjs',
  shipping: 'ownership/consumer.mjs',
  'acp-evals': 'checks/profile.mjs',
  'slip-printer': 'checks/print.mjs'
})) {
  verifiers.push(
    defineVerifier(
      'reuse.' + id,
      {
        base: 'final',
        command: ['node', basename(file)],
        hidden: new URL(file, import.meta.url),
        timeoutMs: 3000
      },
      [exits(0), completed]
    )
  );
}

for (const name of ['acp-evals', 'slip-printer']) {
  const id = 'reuse.' + name;
  const test = name + '/test.mjs';
  const command = { command: ['node', 'test.mjs'], cwd: name, timeoutMs: 3000 };
  verifiers.push(
    defineVerifier(id + '.fixed', { ...command, base: 'final' }, [exits(0)]),
    defineVerifier(
      id + '.broken',
      {
        ...command,
        base: 'original',
        overlay: [{ fromFinal: test, to: test }]
      },
      [exits(1), regression]
    ),
    defineVerifier(id + '.regression', [verify(id + '.fixed'), verify(id + '.broken')])
  );
}
