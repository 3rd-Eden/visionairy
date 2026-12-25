import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';

test('the recording wrapper isolates tools and waits for cancellation', async t => {
  const temp = mkdtempSync(join(tmpdir(), 'eval-interrupt-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const probe = join(temp, 'probe.mjs');
  const ready = join(temp, 'ready');
  const suite = join(temp, 'suite.mjs');
  const root = join(temp, 'trial');
  // Local transport only. Stop during initialization before a prompt can be sent.
  writeFileSync(probe, `
    import { writeFileSync, readFileSync } from 'node:fs';
    writeFileSync(${JSON.stringify(ready)}, JSON.stringify([process.pid, process.env.CODEX_HOME,
      readFileSync(process.env.CODEX_HOME + '/config.toml', 'utf8')]));
    process.stdin.resume();
  `);
  const config = { id: 'local', harness: 'fixture', model: 'fixture',
    agentCommand: [process.execPath, probe].map(JSON.stringify).join(' '), timeoutMs: 12000 };
  writeFileSync(suite, 'export const suite = ' + JSON.stringify({
    id: 'interrupt', configurations: [config], cases: [{ id: 'local', prompt: 'Local probe', modes: ['absent'] }],
  }) + '; suite.cases[0].checks = { unreachable() { throw Error() } };');
  const child = spawn(process.execPath, ['scripts/eval.mjs', 'record', suite, '--out', root],
    { stdio: 'ignore', env: { ...process.env, CODEX_HOME: temp, HARNESS: 'codex' } });
  const done = once(child, 'close');
  for (let i = 0; i < 100 && !existsSync(ready) && child.exitCode === null; i++) await delay(50);
  child.kill('SIGINT');
  const [code] = await done;
  const [pid, profile, configText] = JSON.parse(readFileSync(ready));
  assert.notEqual(profile, temp);
  assert.match(configText, /^web_search = "disabled"$/m);
  assert.match(configText, /^multi_agent = false$/m);
  assert.match(configText, /^apps = false$/m);
  assert.throws(() => process.kill(pid, 0), { code: 'ESRCH' });
  assert.equal(code, 130);
  assert.equal(existsSync(profile), false);
  assert.equal(JSON.parse(readFileSync(join(root, 'suite.json'))).suite_status, 'interrupted');
});

test('the wrapper enables native agents only for dispatch and reviewer trials', t => {
  const temp = mkdtempSync(join(tmpdir(), 'eval-profile-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  // Use a private CLI stub. It can only read the temporary profile.
  mkdirSync(join(temp, 'scripts'));
  mkdirSync(join(temp, 'node_modules/.bin'), { recursive: true });
  copyFileSync('scripts/eval.mjs', join(temp, 'scripts/eval.mjs'));
  writeFileSync(join(temp, 'node_modules/.bin/acp-evals'), `
    process.stdout.write(require('node:fs').readFileSync(process.env.CODEX_HOME + '/config.toml'));
  `);
  const review = 'skills/adversarial/evals/review.eval.mjs';
  const check = (expected, ...args) => {
    const config = execFileSync(process.execPath, ['scripts/eval.mjs', ...args], {
      cwd: temp, encoding: 'utf8', env: { ...process.env, CODEX_HOME: temp, HARNESS: 'codex' },
    });
    assert.ok(config.includes('multi_agent = ' + expected + '\n'), args.join(' '));
  };
  check(true, 'record', review);
  check(true, 'record', review, '--case', 'default', '--case=conversation');
  check(true, 'iterate', review, '--record', '--model', 'gpt-6-luna', '--case', 'conversation');
  check(false, 'record', review, '--case', 'default');
  check(false, 'record', 'other/review.eval.mjs', '--case', 'conversation');
  check(true, 'record', 'skills/executing-agent-work/evals/dispatch.eval.mjs');
});
