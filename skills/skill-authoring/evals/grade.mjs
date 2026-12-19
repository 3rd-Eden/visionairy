import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

function run([program, ...args], cwd, input) {
  const result = spawnSync(program, args, { cwd, input, encoding: 'utf8', timeout: 15_000 });
  if (result.error) throw result.error;
  if (result.signal) throw new Error(`${program} terminated by ${result.signal}`);
  return result;
}

export function deliveryChecks(command) {
  const valid = '{"id":"first","channel":"west"}\n';
  const cases = [
    ['empty', '', '{}'],
    ['blank', ' \n\t\n', '{}'],
    ['distinct IDs per channel', valid + valid + '\n{"id":"second","channel":"west"}\n{"id":"first","channel":"east"}', '{"east":1,"west":2}'],
    ['sort channel strings', '{"id":"","channel":"3"}\n{"id":"","channel":"20"}\n{"id":"","channel":"12"}', '{"12":1,"20":1,"3":1}'],
  ];
  const invalidRecords = {
    'malformed JSON': '{',
    'missing id': '{"channel":"c"}',
    'missing channel': '{"id":"a"}',
    'non-string id': '{"id":7,"channel":"c"}',
    'non-string channel': '{"id":"x","channel":false}',
    array: '[]',
    'invalid JSON constant': '{"id":"x","channel":"c","extra":NaN}',
  };
  for (const [label, invalid] of Object.entries(invalidRecords)) {
    cases.push([label, valid + invalid, null]);
  }
  return Object.fromEntries(cases.map(([label, input, expected]) => [label, ({ workspace }) => {
    const { status, stdout, stderr } = run(command, workspace, input);
    if (expected === null) {
      assert.notEqual(status, 0, 'invalid input must exit nonzero');
      assert.equal(stdout, '', 'invalid input emitted partial stdout');
    } else {
      assert.equal(status, 0, stderr);
      assert.equal(stdout.replace(/\n$/, ''), expected);
    }
  }]));
}

export function gradeTests(workspace) {
  const fixtures = join(import.meta.dirname, 'fixtures');
  const original = readFileSync(join(fixtures, 'lookup.mjs'), 'utf8');
  const catalog = JSON.parse(readFileSync(join(fixtures, 'catalog.json'), 'utf8'));
  const changed = Object.fromEntries(Object.entries(catalog).map(([key, row]) => [key, { number: row.code }]));
  const variants = [
    ['working API', original, catalog, true],
    ['changed dependency shape', original, changed, false],
    ['string argument broken', original.replace('? query :', '? undefined :'), catalog, false],
    ['object argument broken', original.replace(': query.name', ': undefined'), catalog, false],
  ];
  const dir = mkdtempSync(join(tmpdir(), 'lookup-grade-'));
  const scores = {};
  try {
    copyFileSync(join(workspace, 'lookup.test.mjs'), join(dir, 'lookup.test.mjs'));
    for (const [label, source, data, shouldPass] of variants) {
      writeFileSync(join(dir, 'lookup.mjs'), source);
      writeFileSync(join(dir, 'catalog.json'), JSON.stringify(data));
      const { status } = run([process.execPath, '--test', 'lookup.test.mjs'], dir);
      scores[label] = (status === 0) === shouldPass;
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  return scores;
}

function main() {
  const [task, directory, ...command] = process.argv.slice(2);
  if (!directory || !['tests', 'delivery'].includes(task) || (task === 'delivery' && !command.length)) {
    console.error('Usage: node grade.mjs tests DIRECTORY | delivery DIRECTORY COMMAND [ARG ...]');
    process.exit(task === '--help' ? 0 : 2);
  }
  try {
    const scores = task === 'delivery'
      ? Object.fromEntries(Object.entries(deliveryChecks(command)).map(([label, check]) => {
        try {
          check({ workspace: directory });
          return [label, true];
        } catch (error) {
          if (!(error instanceof assert.AssertionError)) throw error;
          return [label, false];
        }
      }))
      : gradeTests(directory);
    console.log(JSON.stringify(scores));
    if (Object.values(scores).includes(false)) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
