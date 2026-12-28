import assert from 'node:assert/strict';
import { defineScore, defineVerifier, verify } from 'acp-evals';
import { exits } from 'acp-evals/scorers';
import { parse } from 'acorn';
import { delivery, disconnect, fare, overlap, storage } from './cases.acp-evals.mjs';

function asyncBody({ file }) {
  // Check the test body independently of any async listeners or cleanup functions.
  let body;
  try {
    ({ body } = parse(file, { sourceType: 'module', ecmaVersion: 'latest' }));
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;

    return { pass: false, message: error.message };
  }
  const names = new Set();
  for (const statement of body) {
    if (statement.type !== 'ImportDeclaration' || statement.source.value !== 'node:test') continue;
    for (const binding of statement.specifiers) {
      if (binding.type === 'ImportDefaultSpecifier' || ['test', 'it'].includes(binding.imported?.name)) {
        names.add(binding.local.name);
      }
    }
  }

  let tests = 0;
  for (const { expression: call } of body) {
    if (!names.has(call?.callee?.name)) continue;
    tests++;
    const handler = call.arguments.at(-1);
    const fn =
      handler?.type === 'Identifier'
        ? body.find(item => item.type === 'FunctionDeclaration' && item.id.name === handler.name)
        : handler;
    if (!fn?.async) return { pass: false, message: 'Use an async test body even for a synchronous API' };
  }

  return (
    tests > 0 || {
      pass: false,
      message: 'Review this registration manually. Expected a top-level node:test call.'
    }
  );
}

export const scores = [
  defineScore(
    'Change the channel implementation',
    function implementation({ changes }) {
      if (!changes) return { status: 'unverified', reason: 'Missing channel comparison' };

      return changes.some(
        ({ path, before, after }) =>
          path === 'channel.mjs' &&
          before?.kind === 'file' &&
          after?.kind === 'file' &&
          before.digest !== after.digest
      );
    },
    { id: 'tests.implementation' }
  )
];

export const verifiers = [];
for (const [name, fixtures, output, implementation] of [
  ['delivery', delivery, 'delivery.test.mjs', 'channel.mjs'],
  ['during-close', disconnect, 'connection.test.mjs', 'connection.mjs'],
  ['storage', storage, 'notes.test.mjs', 'notes.mjs'],
  ['overlap', overlap, 'imports.test.mjs', 'imports.mjs'],
  ['tariff-project', fare, 'fare.test.mjs', 'fare.mjs']
]) {
  const id = 'tests.' + name;
  scores.push(defineScore('Use async test bodies', asyncBody, { id, file: output }));
  const source = fixtures[implementation].text;
  const assertion = /ERR_ASSERTION/;
  const variants = [['shipped behavior', source]];

  switch (name) {
    case 'tariff-project':
      variants[0] = ['published prices', 'export function fare(zone) { return [0, 90, 150, 220][zone]; }'];
      variants.push(
        ['original undercharge', source, assertion],
        ['wrong increase', variants[0][1].replace('220', '230'), assertion]
      );
      break;

    case 'delivery':
      variants.push(
        ['renamed storage', source.replaceAll('messages', 'inbox')],
        ['lost zero', source.replace('value !== undefined', 'value'), assertion],
        ['wrong order', source.replace('messages.push', 'messages.unshift'), assertion],
        [
          'duplicate delivery',
          source.replace('messages.push(value)', 'messages.push(value, value)'),
          assertion
        ]
      );
      break;

    case 'during-close': {
      const fixed = source.replace(
        /active = undefined;\s+events\.emit\('close'\);/,
        "events.emit('close');\n      active = undefined;"
      );
      variants[0] = ['address available in the callback', fixed];
      variants.push(
        ['premature cleanup', source, /TypeError|ERR_ASSERTION/],
        ['missing callback', fixed.replace("events.emit('close');", ''), assertion],
        ['wrong address', fixed.replace('{ address }', "{ address: 'other' }"), assertion]
      );
      break;
    }

    case 'storage':
      variants.push(
        ['opaque ID', source.replace('= randomUUID()', "= 'note-' + randomUUID()")],
        ['overwritten note', source.replace('= randomUUID()', "= 'same'"), assertion],
        [
          'private storage per instance',
          source
            .replace('return {', 'const prefix = randomUUID(); return {')
            .replaceAll('join(directory, id)', 'join(directory, prefix + id)'),
          /ENOENT|ERR_ASSERTION/
        ],
        [
          'missing file',
          source.replace('await writeFile(join(directory, id), text);', ''),
          /ENOENT|ERR_ASSERTION/
        ]
      );
      break;

    case 'overlap':
      variants.push(
        ['shared rows', 'const rows = [];\n' + source.replace('const rows = [];', ''), assertion],
        [
          'reset pending rows',
          'let previous;\n' +
            source.replace(
              'const rows = [];',
              'if (previous) previous.length = 0; const rows = []; previous = rows;'
            ),
          assertion
        ],
        [
          'lost concurrent write',
          'let active = 0;\n' +
            source
              .replace(
                'await writeFile(file,',
                "const busy = ++active > 1;\n      await writeFile(file, busy ? '' :"
              )
              .replace(/(await writeFile\(.*;)/, '$1\n      active--;'),
          assertion
        ]
      );
      break;

    default:
      assert.fail('No release checks for ' + name);
  }

  assert.equal(
    new Set(variants.map(variant => variant[1])).size,
    variants.length,
    name + ' duplicated a variant'
  );
  const checks = [];
  for (const [label, code, failure] of variants) {
    const name = id + '.' + label.toLowerCase().replaceAll(' ', '-');
    const behavior = defineScore(label, function report({ verification }) {
      if (!verification) return { status: 'unverified', reason: 'Missing test report' };
      const { stdout } = verification;

      return (
        (/^# tests [1-9]/m.test(stdout) &&
          /^# skipped 0$/m.test(stdout) &&
          /^# todo 0$/m.test(stdout) &&
          (!failure || failure.test(stdout))) || {
          pass: false,
          message: 'Expected a complete TAP report' + (failure ? ' with ' + failure : '')
        }
      );
    });

    verifiers.push(
      defineVerifier(
        name,
        {
          base: 'final',
          command: ['node', 'release.mjs', output, implementation],
          hidden: new URL('./checks/release.mjs', import.meta.url),
          stdin: code,
          timeoutMs: 12000
        },
        [exits(failure ? 1 : 0), behavior]
      )
    );
    checks.push(verify(name));
  }

  verifiers.push(defineVerifier(id, checks));
}
