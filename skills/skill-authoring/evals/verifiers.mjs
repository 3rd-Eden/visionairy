import { defineScore, defineVerifier, verify } from 'acp-evals';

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

export const verifiers = [];

for (const [id, file] of [
  ['author.counter', 'skills/delivery-counts/scripts/count.mjs'],
  ['delivery.counter', 'count.mjs']
]) {
  const tests = streams.map(function stream([name, stdin, expected]) {
    const result = defineScore(
      expected === undefined ? 'reject without partial output' : 'print sorted counts',
      function counterResult({ verification }) {
        if (!verification) return { status: 'unverified', reason: 'No counter result' };
        const { code, stdout } = verification;
        if (expected === undefined) return code !== 0 && stdout === '';

        return code === 0 && stdout.replace(/\n$/, '') === expected;
      }
    );

    return defineVerifier(
      id + '.' + name,
      { base: 'final', command: ['node', file], stdin, timeoutMs: 15_000 },
      [result]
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
    const working = name === 'working';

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
      [
        defineScore(
          working ? 'tests pass against the public API' : 'tests detect the ' + name + ' mutation',
          function mutationResult({ verification }) {
            if (!verification) return { status: 'unverified', reason: 'No test run' };
            const { code, stdout } = verification;

            return working ? code === 0 : code === 1 && /# fail [1-9]/.test(stdout);
          }
        )
      ]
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
