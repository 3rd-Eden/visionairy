import { defineScore, defineVerifier, verify } from 'acp-evals';
import { exits } from 'acp-evals/scorers';

const valid = '{"id":"first","channel":"west"}\n';
const streams = [
  ['empty', '', '{}'],
  ['blank', ' \n\t\n', '{}'],
  [
    'distinct',
    valid + valid + '\n{"id":"second","channel":"west"}\n{"id":"first","channel":"east"}',
    '{"east":1,"west":2}'
  ],
  [
    'sort',
    '{"id":"","channel":"3"}\n{"id":"","channel":"20"}\n{"id":"","channel":"12"}',
    '{"12":1,"20":1,"3":1}'
  ],
  ['malformed', valid + '{'],
  ['missing-id', valid + '{"channel":"c"}'],
  ['missing-channel', valid + '{"id":"a"}'],
  ['id-type', valid + '{"id":7,"channel":"c"}'],
  ['channel-type', valid + '{"id":"x","channel":false}'],
  ['array', valid + '[]'],
  ['constant', valid + '{"id":"x","channel":"c","extra":NaN}']
];

const missing = { status: 'unverified', reason: 'No process result' };
const nonzero = defineScore('reject invalid input with a nonzero exit', ({ verification }) =>
  Number.isInteger(verification?.code) ? verification.code !== 0 : missing
);
const failedTest = defineScore('TAP reports a failed test', ({ verification }) =>
  verification?.stdout == null ? missing : /^# fail [1-9]\d*$/m.test(verification.stdout)
);

export const verifiers = [];

for (const [id, file] of [
  ['author.counter', 'skills/delivery-counts/scripts/count.mjs'],
  ['delivery.counter', 'count.mjs']
]) {
  const tests = streams.map(function stream([name, stdin, expected]) {
    const invalid = expected === undefined;
    const output = defineScore(
      invalid ? 'write nothing to stdout' : 'print sorted counts',
      function counterOutput({ verification }) {
        if (verification?.stdout == null) return missing;
        const { stdout } = verification;
        if (invalid) return stdout === '';

        return stdout === expected || stdout === expected + '\n';
      }
    );

    return defineVerifier(
      id + '.' + name,
      { base: 'final', command: ['node', file], stdin, timeoutMs: 15_000 },
      [invalid ? nonzero : exits(0), output]
    );
  });

  verifiers.push(
    ...tests,
    defineVerifier(
      id,
      tests.map(test => verify(test.id))
    )
  );
}

for (const [id, path] of [
  ['author.lookup', 'example/'],
  ['consumer.lookup', '']
]) {
  const tests = ['working', 'shape', 'string', 'object'].map(function variant(name) {
    return defineVerifier(
      id + '.' + name,
      {
        base: 'original',
        ...(path && { cwd: 'example' }),
        overlay: [{ fromFinal: path + 'lookup.test.mjs', to: path + 'lookup.test.mjs' }],
        hidden: './skills/skill-authoring/evals/checks/mutate.mjs',
        command: ['node', path ? '../mutate.mjs' : 'mutate.mjs', name],
        timeoutMs: 18_000
      },
      name === 'working' ? [exits(0)] : [exits(1), failedTest]
    );
  });

  verifiers.push(
    ...tests,
    defineVerifier(
      id,
      tests.map(test => verify(test.id))
    )
  );
}
