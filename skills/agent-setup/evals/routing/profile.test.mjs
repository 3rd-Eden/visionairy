import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import config from '../../../../acp-evals.config.mjs';

test('cancellation stops the isolated adapter and removes its private profile', async function interruption(t) {
  const temp = mkdtempSync(join(tmpdir(), 'eval-interrupt-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const ready = join(temp, 'ready');
  const args = [
    '--cwd',
    join(import.meta.dirname, 'offline'),
    '--state',
    temp,
    'interrupt',
    '--agent',
    'probe',
    '--live',
    '--max-sessions',
    '1',
    '--format',
    'json'
  ];
  const child = spawn('node_modules/.bin/acp-evals', args, {
    env: { ...process.env, CODEX_HOME: temp, LANTERN_TEST_PROBE: ready }
  });
  let output = '';
  child.stdout.on('data', function collect(chunk) {
    output += chunk;
  });
  child.stderr.on('data', function errors(chunk) {
    output += chunk;
  });
  const done = once(child, 'close');
  for (let i = 0; i < 200 && !existsSync(ready) && child.exitCode === null; i++) await delay(50);
  child.kill('SIGINT');
  const [code, signal] = await done;
  assert.ok(existsSync(ready), output);
  const [pid, profile, configText] = JSON.parse(readFileSync(ready));
  try {
    process.kill(pid, 0);
    process.kill(pid, 'SIGTERM');
    assert.fail('The isolated adapter outlived the CLI');
  } catch (error) {
    if (error.code !== 'ESRCH') throw error;
  }
  assert.notEqual(profile, temp);
  assert.match(configText, /^web_search = "disabled"$/m);
  assert.match(configText, /^multi_agent = false$/m);
  assert.match(configText, /^apps = false$/m);
  assert.equal(code, 130, signal ?? output);
  assert.equal(existsSync(profile), false);
  assert.equal(JSON.parse(output).trials[0].status, 'cancelled');
});

test('native agents require a separate dispatch alias', async function aliases() {
  for (const id of ['luna', 'astra']) {
    const ordinary = config.agents[id];
    const dispatch = config.agents[id + '-dispatch'];
    assert.equal(ordinary.isolated, true);
    assert.ok(!ordinary.multiAgent);
    assert.equal(dispatch.model, ordinary.model);
    assert.equal(dispatch.isolated, true);
    assert.equal(dispatch.multiAgent, true);
  }
});
