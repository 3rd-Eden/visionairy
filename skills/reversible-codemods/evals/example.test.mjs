import assert from 'node:assert/strict';
import test from 'node:test';
import '../examples/behavior.mjs';
import { rename } from '../examples/rename.mjs';

const header = "import { labels } from './labels.mjs';\n";
const caller = header + "labels('Ink', { copies: 1 });\n";

test('diagnostic paths leave the binding and edit positions intact', async function paths() {
  for (const file of ['./app.mjs', 'print/app.mjs', 'app.mjs']) {
    assert.deepEqual(rename(caller, { file, direction: 'forward' }), {
      source: header + "labels('Ink', { count: 1 });\n",
      edits: 1,
      unresolved: []
    });
  }
});

test('unsupported references and invalid modules block the file', async function boundaries() {
  for (const code of [
    'export { labels };',
    'export { labels as batch };',
    "import { labels } from './other.mjs';",
    "const late = import('./labels.mjs');",
    'const late = import(path);',
    "const legacy = require('./labels.mjs');",
    'const invalid = {',
    'const batch = { labels };'
  ]) {
    const source = caller + code;
    const result = rename(source, { direction: 'forward' });
    assert.ok(result.unresolved.length, code);
    assert.equal(result.source, source, code);
    assert.equal(result.edits, 0, code);
  }
});

test('nested calls change only the two option names and preserve UTF-8 bytes', async function nested() {
  const before = header + "labels('☕', { copies: labels('Tea', { copies: 2 }).length });";
  const after = header + "labels('☕', { count: labels('Tea', { count: 2 }).length });";
  assert.deepEqual(rename(before, { direction: 'forward' }), { source: after, edits: 2, unresolved: [] });
  assert.deepEqual(rename(after, { direction: 'reverse' }), { source: before, edits: 2, unresolved: [] });
});
