import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { assertRoundTrip } from '../scripts/round-trip.mjs';

const id = randomUUID();
const before = 'old:' + id;
const after = 'new:' + id;
const pair = { before, after, expected: id };
/** @type {import('../scripts/round-trip.mjs').Check['observe']} */
const observe = {
  before: line => line.slice(4),
  after: line => line.slice(4)
};
const imports = `import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {networkInterfaces} from 'node:os';
let previous;
export function transform(source, { direction }) {
  const up = direction === 'forward';
  const edit = text => ({ source: text, edits: Number(source !== text), unresolved: [] });
`;
const valid = `return edit(up ? source.replace(/^old:/,'new:') : source.replace(/^new:/,'old:'))`;

/**
 * @param {import('node:test').TestContext} t
 * @param {string} body
 * @param {Partial<import('../scripts/round-trip.mjs').Check>} options
 */
async function example(t, body, options = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'revertible-fixture-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const rule = join(dir, 'job.mjs');
  await writeFile(rule, imports + body + '\n}');
  await writeFile(join(dir, 'original.txt'), before);

  return assertRoundTrip({ rule, cases: [pair], observe, ...options });
}

test('no prior memory, temporary files, home files, network or sibling fixture reach a new run', async function clean(t) {
  const result = await example(
    t,
    `
    if (previous || existsSync('backup') || existsSync('/tmp/previous') ||
        existsSync('/rule/original.txt') || existsSync('/var/run/docker.sock') ||
        existsSync('/tmp/home-cache') || process.env.HOME !== '/tmp' || process.getuid() === 0 || Object.keys(networkInterfaces()).some(key => key !== 'lo'))
      throw Error('shared state');
    previous = source;
    writeFileSync('backup',source);
    writeFileSync('/tmp/previous',source);
    writeFileSync(process.env.HOME + '/home-cache',source);
    try { writeFileSync('/rule/saved',source); throw Error('writable rule') }
    catch (err) { if (err.code !== 'EROFS' && err.code !== 'EACCES') throw err }
    ${valid}
  `,
    { cases: [pair, { before: 'raw:ok', after: 'raw:ok', expected: 'ok' }] }
  );
  assert.deepEqual(result, { checked: 2, changed: 1, unchanged: 1 });
});

for (const [name, save, retrieve] of [
  ['process', 'previous = source', 'previous'],
  [
    'disk',
    "writeFileSync('/tmp/cache', source)",
    "existsSync('/tmp/cache') && readFileSync('/tmp/cache','utf8')"
  ]
]) {
  test('an inverse that depends on a ' + name + ' backup fails', async function backup(t) {
    await assert.rejects(
      example(
        t,
        `
      if (up && source.startsWith('old:')) { ${save}; return edit(source.replace('old:', 'new:')) }
      if (!up && source.startsWith('new:')) return edit(${retrieve} || 'missing original');
      return edit(source);
    `
      ),
      /reverse.*source/i
    );
  });
}

for (const [name, body, error] of /** @type {const} */ ([
  [
    'hide the original in a comment',
    `if(up) return edit(source.replace('old:', 'new:') + '//' + source); ${valid}`,
    /forward.*source/i
  ],
  ['leave a call unresolved', "return {source, edits:0, unresolved:['unknown key']}", /unresolved/i],
  [
    'claim edits on a second pass',
    `if(up && source.startsWith('new:')) return {source,edits:1,unresolved:[]}; ${valid}`,
    /repeat.*edits/i
  ],
  [
    'report zero edits for a change',
    "return {source:source.replace('old:', 'new:'),edits:0,unresolved:[]}",
    /positive edits/
  ],
  ['return no result', 'return null', /result/i],
  ['reject the input', "throw Error('refused input')", /refused input/]
])) {
  test('reject a transform that tries to ' + name, async function faulty(t) {
    await assert.rejects(example(t, body), error);
  });
}

test('restoring all the source does not excuse a changed runtime result', async function behavior(t) {
  await assert.rejects(
    example(t, valid, {
      observe: { ...observe, after: () => 'lost the id' }
    }),
    /behavior.*after/i
  );
});

test('a report cannot smuggle a backup to the inverse', async function sideChannel(t) {
  await assert.rejects(
    example(
      t,
      `
    if (up) return { ...edit(source.replace('old:', 'new:')), backup:source };
    return edit(arguments[1].backup || 'missing original');
  `
    ),
    /forward.*fields/i
  );
});

test('a rule that hangs fails within the configured time limit', async function timeout(t) {
  await assert.rejects(example(t, 'while (true) {}', { timeoutMs: 650 }), /forward.*timed out/);
});

test('the failure names the caller and the step even when the rule throws', async function diagnosis(t) {
  await assert.rejects(
    example(t, "throw Error('refused input')", {
      cases: [{ ...pair, name: 'receipt' }]
    }),
    /receipt.*forward upgrade.*refused input/s
  );
});
