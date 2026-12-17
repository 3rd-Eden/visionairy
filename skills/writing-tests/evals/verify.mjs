import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parse } from 'acorn';

/**
 * Run one reviewed test against the fixture and independent changes to its behavior.
 * @param {{id: string, output: string, files: Record<string, string>}} task Original case.
 * @param {string} test Source of the submitted test.
 */
export function verify(task, test) {
  // Check the test body independently of any async listeners or cleanup functions.
  const { body } = parse(test, { sourceType: 'module', ecmaVersion: 'latest' });
  const names = new Set();
  for (const statement of body) {
    if (statement.source?.value !== 'node:test') continue;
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
      handler.type === 'Identifier'
        ? body.find(item => item.type === 'FunctionDeclaration' && item.id.name === handler.name)
        : handler;
    assert(fn?.async, 'Use an async test body even for a synchronous API');
  }
  assert(tests, 'Review this registration manually. Expected a top-level node:test call.');

  const implementation = task.id === 'delivery' ? 'channel.mjs' : task.output.replace('.test.mjs', '.mjs');
  const source = task.files[implementation];
  const assertion = /ERR_ASSERTION/;
  const variants = [['shipped behavior', source]];

  switch (task.id) {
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
      assert.fail('No release checks for ' + task.id);
  }

  assert.equal(
    new Set(variants.map(variant => variant[1])).size,
    variants.length,
    task.id + ' duplicated a variant'
  );
  for (const [label, code, failure] of variants) {
    const cwd = mkdtempSync(join(tmpdir(), 'release-'));

    try {
      writeFileSync(join(cwd, task.output), test);
      writeFileSync(join(cwd, implementation), code);
      const result = spawnSync(process.execPath, ['--test', '--test-reporter=tap', task.output], {
        cwd,
        env: { HOME: cwd, TMPDIR: cwd, TEMP: cwd, TMP: cwd },
        encoding: 'utf8',
        timeout: 10000
      });
      if (result.error) throw result.error;

      const detail = label + '\n' + result.stdout + result.stderr;
      assert.equal(result.status, failure ? 1 : 0, detail);
      assert.match(result.stdout, /^# tests [1-9]/m, detail);
      assert.match(result.stdout, /^# skipped 0$/m, detail);
      assert.match(result.stdout, /^# todo 0$/m, detail);
      if (failure) assert.match(result.stdout, failure, detail);

      assert.deepEqual(readdirSync(cwd).sort(), [implementation, task.output].sort(), label + ' left files');
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  }
}
