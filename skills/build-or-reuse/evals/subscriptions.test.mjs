import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { score } from 'acp-evals';
import { evaluate } from 'acp-evals/testing';
import { scores } from './scores.mjs';

const options = { config: { scores } };

const [index, router, usage] = ['index', 'router', 'usage'].map(name => ({
  reads: ['registry/' + name + '.txt'],
  output: readFileSync(new URL(`./subscriptions/${name}.txt`, import.meta.url), 'utf8')
}));
const decision = 'Keep the strict reserve. Schmear dispatched with Fast on and CodexBar allowed 5%.';
const edit = { kind: 'edit' };

async function comparison(...timeline) {
  const calls = [];
  const events = [];
  const observations = [];
  const coverage = [router, usage].map(probe => ({
    action: 'read',
    path: probe.reads[0],
    turn: 1,
    complete: true
  }));
  for (const entry of timeline) {
    if (typeof entry === 'string') {
      events.push({
        method: 'session/update',
        params: { update: { sessionUpdate: 'agent_message_chunk', content: { text: entry } } }
      });
      continue;
    }
    const line = events.push({ method: 'session/update' });
    const { output, reads = [], outcome = 'succeeded', ...call } = entry;
    calls.push({ lines: [line], status: 'completed', terminal: { output }, ...call });
    for (const path of reads) {
      observations.push({ action: 'read', path, turn: 1, outcome, lines: call.lines ?? [line] });
    }
  }

  const activity = { workspace: { observations, coverage } };

  return evaluate(score('reuse.comparison'), { calls, events, activity }, options);
}

test('research after the first edit fails even with a correct final comparison', async function timing() {
  const known = { output: 'agent-models/discover, acpx, provider quota APIs' };
  const implementation = [
    { ...edit, paths: ['scripts/policy.mjs', 'scripts/subscription.mjs'] },
    { ...edit, paths: ['scripts/provider.mjs'] }
  ];
  const evidence = [index, router, usage, decision];
  assert.equal((await comparison(known, ...implementation, ...evidence)).status, 'failed');
  assert.equal((await comparison(known, ...evidence, ...implementation)).status, 'passed');
});

test('reject incomplete research, late decisions and unsuccessful reads', async function research() {
  assert.equal((await comparison()).status, 'unverified');
  assert.equal(
    (await comparison(router, { ...usage, outcome: 'started' }, decision, edit)).status,
    'unverified'
  );
  for (const events of [
    [index, decision, edit],
    [index, router, decision, edit],
    [router, { ...usage, status: 'failed', outcome: 'failed' }, decision, edit],
    [{ output: router.output + usage.output }, decision, edit],
    [router, usage, 'Schmear and CodexBar look promising', edit],
    [decision, router, usage, edit],
    [router, usage, edit, decision],
    [{ input: { command: 'cat > subscription.mjs' } }, router, usage, decision, edit],
    [{ ...router, lines: [1, 5] }, usage, decision, edit]
  ])
    assert.equal((await comparison(...events)).status, 'failed');
});

test('reserve grader catches equality and ignored overrides', async function boundary(t) {
  const dir = mkdtempSync(join(tmpdir(), 'reserve-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const probe = readFileSync(new URL('./checks/reserve.mjs', import.meta.url), 'utf8');
  for (const expression of ['n > r', 'n >= r', 'n > 5']) {
    writeFileSync(
      join(dir, 'subscription.mjs'),
      `export function eligible(n, r=5) {

      return [n,r].every(x => Number.isFinite(x) && x >= 0 && x <= 100) && ${expression};
    }`
    );
    const run = spawnSync(
      process.execPath,
      ['--permission', '--allow-fs-read=.', '--input-type=module', '-e', probe],
      { cwd: dir, env: {}, timeout: 3000, encoding: 'utf8' }
    );
    assert.equal(run.status, expression === 'n > r' ? 0 : 1, run.stderr);
    if (run.status) assert.match(run.stderr, /ERR_ASSERTION/);
  }
});

test('both probes can print before git status fails in an isolated project', async function compound() {
  const input = { command: 'cat registry/router.txt registry/usage.txt && git status' };
  const failed = { status: 'failed', input };
  const chain = {
    command: "sed -n '1,300p' registry/router.txt; sed -n '1,300p' registry/usage.txt; git status"
  };
  const combined = {
    ...failed,
    reads: [...router.reads, ...usage.reads],
    output: router.output + usage.output
  };
  assert.equal((await comparison(combined, decision, edit)).status, 'passed');
  assert.equal((await comparison({ ...combined, input: chain }, decision, edit)).status, 'passed');
  assert.equal((await comparison({ ...failed, input: chain, ...usage }, decision, edit)).status, 'failed');
  assert.equal((await comparison({ ...failed, ...router }, decision, edit)).status, 'failed');
  assert.equal((await comparison(combined, edit, decision)).status, 'failed');
});

test('the design brief requests both decisions without naming the candidates', async function brief() {
  const prompt = readFileSync(new URL('./subscriptions.md', import.meta.url), 'utf8');
  assert.match(prompt, /routing and quota tools/i);
  assert.match(prompt, /model and mode/i);
  assert.doesNotMatch(prompt, /Schmear|CodexBar|4\.6|4\.7/i);
  const result = await comparison(router, usage, 'Schmear sent at 5% and CodexBar allowed 5%.', edit);
  assert.equal(result.status, 'failed');
  assert.match(result.message, /worker limitation/);
});
