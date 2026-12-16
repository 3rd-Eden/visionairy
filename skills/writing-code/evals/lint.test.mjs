import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';

const config = fileURLToPath(new URL('../scripts/writing.json', import.meta.url));
const biome = fileURLToPath(import.meta.resolve('@biomejs/biome/bin/biome'));

function run(command, source, filename = 'sample.js') {
  const cwd = mkdtempSync(join(tmpdir(), 'writing-code-'));
  const file = join(cwd, filename);

  try {
    writeFileSync(file, source);

    const args = [biome, command, '--config-path=' + config, '--reporter=json', filename];
    if (command === 'format') args.push('--write');

    const result = spawnSync(process.execPath, args, { cwd, encoding: 'utf8' });
    assert.ok(result.stdout, result.stderr);

    const { diagnostics, summary } = JSON.parse(result.stdout);

    assert.equal(result.status, summary.errors ? 1 : 0, result.stderr);
    assert.equal(summary.changed + summary.unchanged, 1);
    assert.equal(summary.diagnosticsNotPrinted, 0);

    const output = readFileSync(file, 'utf8');
    if (command === 'lint') assert.equal(output, source);

    return { diagnostics, output };
  } finally {
    rmSync(cwd, { force: true, recursive: true });
  }
}

const lint = (source, filename) => run('lint', source, filename).diagnostics;

test('count distinct callers across repeated direct calls and callback arguments', function callers() {
  const helper = 'function key(row) { return row.id; }';

  for (const body of ['key(a) === key(b)', 'a.filter(key) || b.filter(key)']) {
    const found = lint(`${helper}
      function compare(a, b) { return ${body}; }
      function other(key) { return key(); }
    `);

    assert.equal(found.length, 1);
    assert.equal(found[0].severity, 'warning');
    assert.match(found[0].message, /one caller uses key/);
  }

  assert.deepEqual(lint(`${helper}
    const left = row => key(row);
    const right = row => key(row);
  `), []);
});

test('leave exported, recursive and stable callback references alone', function references() {
  assert.deepEqual(lint(`
    function shared() { return 1; }
    export { shared };
    function recur(n) { return n ? recur(n - 1) : shared(); }
    const listener = () => recur(4);
    on(listener);
    listener();
  `), []);
});

test('check direct JavaScript exports and public methods for JSDoc summaries', function summaries() {
  const found = lint(`
    /** @returns {boolean} True. */
    export function ready() {}
    /** @file Storage. */
    export const save = async x => x;
    export default class Store {
      #open() {}
      save() {}
      /** Close the store. */
      close() {}
    }
  `);

  assert.deepEqual(found.map(item => item.location.start.line), [3, 5, 8]);
  for (const item of found) {
    assert.equal(item.severity, 'error');
    assert.match(item.message, /JSDoc/);
  }
});

test('check TypeScript without a separate parser or JavaScript docs', function types() {
  const found = lint(`
    const clean = (value: string) => value.trim();
    export function name(text: string) { return clean(text); }
  `, 'sample.ts');

  assert.equal(found.length, 1);
  assert.match(found[0].message, /one caller uses clean/);
});

test('flag risky changes once per chain and preserve lexical bindings', function review() {
  const found = lint(`/** Show visible rows. */
    export async function list(fetch) {
      try {
        const rows = await fetch();

        return rows.filter(row => row.visible).map(row => { return this.format(row); }).filter(Boolean);
      } catch {
        return [];
      }
    }`);

  assert.equal(found.length, 3);
  assert.ok(found.every(item => item.severity === 'warning'));
  assert.ok(found.some(item => item.message.includes('catch')));
  assert.ok(found.some(item => item.message.includes('intermediate arrays')));
  assert.ok(found.some(item => item.message.includes('lexical bindings')));
  assert.deepEqual(lint('const ids = rows.map(row => row.id);'), []);
});

test('separate a return from preceding work and leave guards alone', function spacing() {
  const source = `/** Load the cache. */
export async function load(key) {
  if (!key) return;
  const entry = await get(key);
  return entry;
}`;
  const found = lint(source);

  assert.equal(found.length, 1);
  assert.match(found[0].message, /blank line/);
  assert.deepEqual(lint(source.replace('  return entry;', '\n  return entry;')), []);
});

test('detect redundant branches, class count and anonymous callbacks', function style() {
  const found = lint(`
    function choose(x) { if (x) return 1; else return 0; }
    class A {} class B {}
    items.map(function (item) { return item.id; });
  `);

  assert.equal(found.length, 3);
  assert.ok(found.some(item => item.category === 'lint/style/noUselessElse'));
  assert.ok(found.some(item => item.category === 'lint/style/noExcessiveClassesPerFile'));
  assert.ok(found.some(item => item.message.includes('callback')));
});

test('format a new file consistently and leave a second pass unchanged', function format() {
  const { output } = run('format', 'const names=rows.map((row)=>row.name||"guest")');

  assert.equal(output, "const names = rows.map(row => row.name || 'guest');\n");
  assert.equal(run('format', output).output, output);
});
