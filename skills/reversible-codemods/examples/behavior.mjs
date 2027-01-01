import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { rename } from './rename.mjs';

const original = `import { labels as make } from './labels.mjs';
let n = 0;
const none = make('Tea', { /* intentional */ copies: n++ });
const ordinary = make('Tea');
export default [none, ordinary, n];
`;
const upgraded = `import { labels as make } from './labels.mjs';
let n = 0;
const none = make('Tea', { /* intentional */ count: n++ });
const ordinary = make('Tea');
export default [none, ordinary, n];
`;

const oldApi = 'export function labels(text, { copies = 1 } = {}) { return Array(copies).fill(text) }';
const newApi = 'export function labels(text, { count = 1 } = {}) { return Array(count).fill(text) }';

// Only the fixed examples in this file run. The transform never loads callers.
/** @param {string} source @param {string} api */
async function run(source, api) {
  const dir = await mkdtemp(join(tmpdir(), 'labels-'));
  const caller = join(dir, 'caller.mjs');
  try {
    await Promise.all([writeFile(caller, source), writeFile(join(dir, 'labels.mjs'), api)]);

    return (await import(pathToFileURL(caller).href)).default;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

const expected = [[], ['Tea'], 1];

export { original, upgraded, oldApi, newApi, expected, run };

test('adding an optional prefix needs no edits to existing callers', async function extend() {
  const nextApi = `export function labels(text, { count = 1, prefix = '' } = {}) {
    return Array(count).fill(prefix + text)
  }`;
  const native = `import { labels } from './labels.mjs';
export default labels('Tea', { count: 2, prefix: 'Iced ' });`;
  const [existing, added] = await Promise.all([run(upgraded, nextApi), run(native, nextApi)]);
  assert.deepEqual(existing, expected);
  assert.deepEqual(added, ['Iced Tea', 'Iced Tea']);

  const result = rename(native, { direction: 'reverse' });
  assert.equal(result.source, native);
  assert.equal(result.edits, 0);
  assert.ok(result.unresolved.some(site => site.reason.includes('prefix')));
});

test('local bindings, other imports, strings and comments survive', async function scope() {
  const untouched = `import { labels } from './other.mjs';
import { labels as make } from './labels.mjs';
// copies: 4
function local(make) { return make('copies: 6', { copies: 5 }) }
labels('Tea', { copies: 3 });
`;
  assert.deepEqual(rename(untouched + "make('Tea', { copies: 1 });", { direction: 'forward' }), {
    source: untouched + "make('Tea', { count: 1 });",
    edits: 1,
    unresolved: []
  });
  assert.deepEqual(rename(untouched, { direction: 'forward' }), {
    source: untouched,
    edits: 0,
    unresolved: []
  });
});

test('one unresolved use prevents a partial file migration', async function refuse() {
  for (const use of [
    "make('Tea', opts)",
    "make('Tea', { ...opts })",
    "make('Tea', { [key]: 1 })",
    "make('Tea', { copies: 1, count: 2 })",
    "make('Tea', { count: 2 })",
    'const fn = make'
  ]) {
    const input = "import { labels as make } from './labels.mjs';\nmake('Ink', { copies: 2 });\n" + use;
    const result = rename(input, { direction: 'forward', file: 'shop.mjs' });
    assert.equal(result.source, input);
    assert.equal(result.edits, 0);
    assert.equal(result.unresolved[0].file, 'shop.mjs');
    assert.equal(result.unresolved[0].line, 3);
    assert.ok(result.unresolved[0].reason && result.unresolved[0].action);
  }
});
