import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluate } from 'acp-evals/testing';
import test from 'node:test';
import { delivery, storage as notebook } from './cases.acp-evals.mjs';
import { scores, verifiers } from './verify.mjs';

const guide = await readFile(new URL('../README.md', import.meta.url), 'utf8');
const example = guide.split('```js\n')[1].split('```')[0];

// Exercise only the trusted examples below. Agent submissions require the Docker verifier.
async function checkExample(name, text) {
  const id = 'tests.' + name;
  const syntax = scores.find(rule => rule.id === id);
  const output = syntax.policy.file;
  const check = await evaluate(syntax, { files: { [output]: text } });
  assert.equal(check.status, 'passed', check.message);

  const cwd = await mkdtemp(join(tmpdir(), 'trusted-example-'));
  try {
    await writeFile(join(cwd, output), text);
    for (const variant of verifiers) {
      if (!variant.id.startsWith(id + '.')) continue;
      const { command, hidden, stdin, timeoutMs } = variant.request;
      const result = spawnSync(process.execPath, [fileURLToPath(hidden), ...command.slice(2)], {
        cwd,
        input: stdin,
        encoding: 'utf8',
        timeout: timeoutMs
      });
      if (result.error) throw result.error;
      const verification = { code: result.status, stdout: result.stdout, stderr: result.stderr };
      for (const rule of variant.rules) {
        const verdict = await evaluate(rule, { verification });
        assert.equal(verdict.status, 'passed', variant.id + ' ' + result.stderr);
      }
    }
  } finally {
    await rm(cwd, { force: true, recursive: true });
  }
}

test('the guide uses the same public channel as the trial', async function fixture() {
  for (const [name, { text }] of Object.entries(delivery)) {
    assert.equal(await readFile(new URL('../examples/delivery/' + name, import.meta.url), 'utf8'), text);
  }
  await checkExample('delivery', example);
});

test('a passing test can miss a loss, a reorder or a duplicate', async function controls() {
  const input = 'strict.deepEqual(data, [1, 0]);';
  for (const [weak, missed] of [
    ['strict.equal(data[0], 1);', /lost-zero/],
    ['strict.equal(data.length, 2);', /wrong-order/],
    ['strict.deepEqual([...new Set(data)], [1, 0]);', /duplicate-delivery/]
  ]) {
    await assert.rejects(checkExample('delivery', example.replace(input, weak)), missed);
  }
});

test('the callback must run before cleanup', async function callback() {
  const task = 'during-close';
  const source = `
    import test from 'node:test';
    import assert from 'node:assert/strict';
    import { connect } from './connection.mjs';

    test('retain the address', async function retain() {
      const client = connect('home');
      let saved;
      client.onClose(function save() { saved = client.address; });
      client.close();
      assert.equal(saved, 'home');
    });
  `;
  await checkExample(task, source);
  await assert.rejects(checkExample(task, source.replace('async function', 'function')), /async test body/);
});

test('the fare test must reject both an undercharge and an overcharge', async function fares() {
  const task = 'tariff-project';
  const source = `
    import test from 'node:test';
    import assert from 'node:assert/strict';
    import { fare } from './fare.mjs';
    test('third zone', async function price() {
      assert.equal(fare(3), 220);
    });
  `;
  await checkExample(task, source);
  await assert.rejects(
    checkExample(task, source.replace('equal(fare(3), 220)', 'ok(fare(3) > 150)')),
    /wrong-increase/
  );
});

test('overlapping sessions can still save in series', async function overlap() {
  const task = 'overlap';
  const source = `
    import test from 'node:test';
    import assert from 'node:assert/strict';
    import { readFile, rm } from 'node:fs/promises';
    import { begin } from './imports.mjs';

    test('each import keeps its own rows', async function save(t) {
      t.after(() => Promise.all(['a', 'b'].map(file => rm(file, { force: true }))));
      const a = begin('a');
      a.add('first');
      const b = begin('b');
      b.add('second');
      a.add('last');
      await Promise.all([a.save(), b.save()]);
      const files = await Promise.all(['a', 'b'].map(file => readFile(file, 'utf8')));
      assert.deepEqual(files, ['first\\nlast\\n', 'second\\n']);
    });
  `;
  await checkExample(task, source);
  const serial = source.replace(
    'await Promise.all([a.save(), b.save()]);',
    'await a.save(); await b.save();'
  );
  await assert.rejects(checkExample(task, serial), /lost-concurrent-write/);
});

test('a fresh notebook must read both opaque IDs', async function storage() {
  const task = 'storage';
  const source = notebook['notes.test.mjs'].text
    .replace(/test\('has .*\n/g, '')
    .replace(/  assert\.match.*\n/, '');
  await checkExample(task, source);
  await assert.rejects(
    checkExample(task, source.replace('second = notebook(dir)', 'second = first')),
    /private-storage/
  );
});

test('each release variant needs its own complete test report', async function variants() {
  const checks = verifiers.filter(check => check.request);
  assert.equal(checks.length, 21);
  for (const { rules } of checks) {
    for (const rule of rules) assert.equal((await evaluate(rule)).status, 'unverified');
    const verification = { code: 1, stdout: 'ERR_ASSERTION', stderr: '' };
    assert.equal((await evaluate(rules[1], { verification })).status, 'failed');
  }
  const submission = scores.find(rule => rule.id === 'tests.delivery');
  assert.equal((await evaluate(submission)).status, 'unverified');
  assert.equal((await evaluate(submission, { files: {} })).status, 'failed');
  const malformed = { files: { ['delivery.test.mjs']: 'import broken' } };
  assert.equal((await evaluate(submission, malformed)).status, 'failed');
});

test('the implementation request must change channel.mjs', async function implementation() {
  const rule = scores.find(score => score.id === 'tests.implementation');
  const originalFiles = { 'channel.mjs': '// Another revision\n' + delivery['channel.mjs'].text };
  const updated = originalFiles['channel.mjs'].replace('return {', 'return { count: () => messages.length,');
  const files = { 'channel.mjs': updated };
  assert.equal((await evaluate(rule, { files })).status, 'unverified');
  assert.equal((await evaluate(rule, { originalFiles, files: originalFiles })).status, 'failed');
  assert.equal((await evaluate(rule, { originalFiles, files: {} })).status, 'failed');
  assert.equal((await evaluate(rule, { originalFiles, files })).status, 'passed');
  const before = { path: 'channel.mjs', kind: 'file', digest: 'a'.repeat(64), executable: false };
  const original = { entries: [before] };
  const workspace = { entries: [{ ...before, executable: true }] };
  assert.equal((await evaluate(rule, { original, workspace })).status, 'failed');
  workspace.entries[0].digest = 'b'.repeat(64);
  assert.equal((await evaluate(rule, { original, workspace })).status, 'passed');
});
