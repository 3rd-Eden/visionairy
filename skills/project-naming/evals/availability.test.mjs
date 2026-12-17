import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';

const run = promisify(execFile);
const script = join(import.meta.dirname, '../scripts/availability.mjs');
const offline = { env: { ...process.env, npm_config_offline: 'true' } };

test('omit scoped input from both output streams', async function omitScoped() {
  const scoped = ['@team', 'example'].join('/');
  const { stdout, stderr } = await run(process.execPath, [script, scoped, scoped], offline);
  assert.equal(stdout, '');
  assert.equal(stderr, '');
});

test('reject invalid new names without contacting the registry', async function rejectInvalid() {
  const names = ['Bad', '_private', '.hidden', '-flag',
    'two words', 'a/b', 'fs', 'favicon.ico', 'node_modules', 'a'.repeat(215), 'fs'];
  const { stdout, stderr } = await run(process.execPath, [script, ...names], offline);
  assert.equal(stderr, '');
  assert.equal(stdout, names.map(name => name + ' - unavailable\n').join(''));
});

test('an absent registry check cannot approve an otherwise valid batch', async function requireEvidence() {
  const longest = 'a'.repeat(214);
  const scoped = ['@team', 'hidden'].join('/');
  await assert.rejects(run(process.execPath, [script, longest, scoped, 'example'], offline), function offlineResult(error) {
    assert.equal(error.code, 1);
    assert.equal(error.stdout, longest + ' - unavailable\nexample - unavailable\n');
    assert.match(error.stderr, /offline/i);
    assert.ok(!error.stderr.includes(scoped));

    return true;
  });
});

test('no arguments gives usage and no verdict', async function requireArguments() {
  await assert.rejects(run(process.execPath, [script]), function usage(error) {
    assert.equal(error.code, 2);
    assert.equal(error.stdout, '');
    assert.match(error.stderr, /usage/i);

    return true;
  });
});
