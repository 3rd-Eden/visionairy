import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { resolve, join, dirname } from 'node:path';
import { mkdtempSync, symlinkSync, rmSync, readFileSync } from 'node:fs';
import { assess, choose, reserveValue } from './policy.mjs';
import { copilotPool, cursorId, grokPool, permit } from './provider.mjs';

const now = Date.parse('2026-12-12T12:00Z');
const usage = {
  status: 'ok',
  plan: 'Premium',
  period: 'weekly',
  usedPercent: 0.303,
  resetsAt: '2026-12-15T12:00Z',
  payAsYouGo: { mode: 'unlimited' },
};
const snapshot = {
  remainingPercentage: 21.1,
  resetDate: '2027-01-01T00:00Z',
  tokenBasedBilling: true,
  entitlementRequests: 1500,
  usedRequests: 1183,
  isUnlimitedEntitlement: false,
};
const row = { id: 'gpt-6-luna', provider: { kind: 'copilot' }, billing: { tokenPrices: { batchSize: 1000000 } } };
const grok = grokPool(usage, [
  'grok-4.6',
  'grok-4.7',
  'grok-4.7-fast',
  'grok-5',
  'composer-2.5',
  'auto',
  'claude-opus-5',
]);
const copilot = copilotPool(snapshot, [row]);
const select = (pools, options = {}, reserve = 5) =>
  choose(
    pools.map(p => assess(p, reserve, now)),
    options,
  );

test('intersect the advertised catalog with plan coverage, independent of overage settings', () => {
  assert.deepEqual(grok.models, ['grok-4.6', 'grok-4.7', 'composer-2.5']);
  assert.equal(grok.remainingPercent, 99.697);
  assert.equal(select([grok]).model, 'grok-4.7');
  assert.equal(select([grok], { model: 'composer-2.5' }).model, 'composer-2.5');
  for (const model of ['grok-4.7-fast', 'claude-opus-5', 'grok-5', 'auto'])
    assert.equal(select([grok], { model }), null);
  for (const plan of ['Plus', 'Premium', 'Super', 'Ultra'])
    assert.ok(select([grokPool({ ...usage, plan }, ['grok-4.7'])]));
  for (const extra of [
    { plan: 'Pro' },
    { period: 'monthly' },
    { partialFailure: 'network' },
    { usedPercent: null },
    { usedPercent: -1 },
    { status: 'error' },
  ])
    assert.equal(select([grokPool({ ...usage, ...extra }, ['grok-4.7'])]), null);
});

test('read the Copilot premium pool and filter policy, billing, BYOK, Auto and Fast', () => {
  const other = [
    { id: 'auto' },
    { provider: undefined },
    { provider: { kind: 'loki' } },
    { policy: { state: 'disabled' } },
    { billing: {} },
    { id: 'fast-model' },
    { id: 'grok-4.7[fast=true]' },
  ];
  assert.deepEqual(copilotPool(snapshot, [row, ...other.map(change => ({ ...row, ...change }))]).models, [row.id]);
  assert.equal(copilot.remainingPercent, 21.1);
  assert.equal(select([copilotPool({ ...snapshot, usedRequests: 1500 }, [row])]), null);
  assert.equal(select([copilotPool(undefined, [row])]), null);
  assert.equal(select([copilotPool({ ...snapshot, isUnlimitedEntitlement: true }, [row])]), null);
  assert.equal(
    select([copilotPool({ ...snapshot, tokenBasedBilling: false }, [{ ...row, billing: { multiplier: 0 } }])])
      .model,
    row.id,
  );
});

test('rank by time left and reserve, and keep extra work local behind pace', () => {
  assert.equal(select([copilot, grok]).route, 'grok-build');
  const expiring = { ...copilot, resetsAt: '2026-12-13T00:00Z' };
  const fresh = { ...grok, remainingPercent: 80, resetsAt: '2026-12-19T12:00Z' };
  assert.equal(select([fresh, expiring]).route, 'copilot');
  assert.equal(select([fresh, copilot], { optional: true }), null);
  assert.equal(select([expiring, fresh], { route: 'grok-build' }).route, 'grok-build');
  assert.equal(select([grok], { route: 'copilot' }), null);
  assert.equal(select([{ ...copilot, models: ['grok-4.9', 'grok-4.10'] }]).model, 'grok-4.10');
});

test('reject stale, exhausted and malformed readings, even with zero reserve', () => {
  for (const change of [
    { remainingPercent: 0 },
    { remainingPercent: null },
    { remainingPercent: NaN },
    { remainingPercent: 101 },
    { resetsAt: null },
    { resetsAt: '2026-12-12T12:00Z' },
    { resetsAt: '2027-02-01' },
  ]) {
    assert.equal(select([{ ...grok, ...change }], {}, 0), null);
  }
  const low = { ...grok, remainingPercent: 5 };
  assert.equal(select([low]), null);
  assert.equal(select([low, copilot]).route, 'copilot');
  assert.ok(select([low], {}, reserveValue('4.99')));
  for (const n of ['-2', '101', 'NaN', '', '5%']) assert.throws(() => reserveValue(n));
});

test('a standard looking Cursor name can resolve to Fast', () => {
  const ids = ['grok-4.7', 'grok-4.7[fast=true]', 'grok-4.7[fast=true,fast=false]'];
  assert.equal(cursorId(ids, 'grok-4.7'), undefined);
  const id = 'grok-4.7[context=256k,reasoning_effort=high,fast=false]';
  assert.equal(cursorId([...ids, id], 'grok-4.7'), id);
});

test('approve only named edit targets, reject mixed patches, links and shell commands', t => {
  const dir = mkdtempSync(resolve('subscription-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'edit.txt');
  const edit = (...paths) => ({
    kind: 'edit', locations: paths.map(path => ({ path })),
  });
  assert.equal(permit(edit(file), [file]), true);
  assert.equal(permit(edit(file), []), false);
  assert.equal(permit(edit(file, 'other'), [file]), false);
  assert.equal(permit(edit(), [file]), false);
  assert.equal(permit({ kind: 'execute' }, [file]), false);
  symlinkSync(join(dir, 'missing'), file);
  assert.equal(permit(edit(file), [file]), false);
});

test('missing executables cannot cause a delegation or a fail-open fallback', () => {
  function run(...args) {
    return spawnSync(process.execPath, [join(import.meta.dirname, 'subscription.mjs'), ...args], {
      env: { PATH: '', SUBSCRIPTION_RESERVE: '10' },
      input: 'bounded task',
      encoding: 'utf8',
    });
  }
  assert.equal(JSON.parse(run('status').stdout).reserve, 10);
  assert.equal(JSON.parse(run('status', '--reserve', '0').stdout).reserve, 0);
  assert.equal(run('run').status, 1);
  assert.equal(run('select', '--reserve', '-1').status, 2);
});

test('Schmear sends only after standard mode, model and fresh quota are confirmed', t => {
  const cwd = mkdtempSync(resolve('subscription-test-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  symlinkSync(join(import.meta.dirname, 'fixtures/grok.mjs'), join(cwd, 'grok'));
  for (const [scenario, status, events] of [
    ['reserve', 1, 'usage'],
    ['fast', 2, 'usage'],
    ['swap', 2, 'usage'],
    ['drop', 2, 'usage\nusage'],
    ['missing', 2, 'usage\nusage'],
    ['plus', 0, 'usage\nusage\ngrok-4.7 fixed 1\nallowed.txt allow_once\nother.txt reject_once'],
    ['success', 0, 'usage\nusage\ngrok-4.7 false 1\nallowed.txt allow_once\nother.txt reject_once'],
  ]) {
    rmSync(join(cwd, 'events'), { force: true });
    const result = spawnSync(process.execPath, [join(import.meta.dirname, 'subscription.mjs'), 'run', '--route', 'grok-build', '--write', 'allowed.txt'], {
      cwd, input: 'task', encoding: 'utf8', timeout: 10000,
      env: { HOME: cwd, PATH: cwd + ':' + dirname(process.execPath), scenario },
    });
    assert.equal(result.status, status, scenario + ' ' + result.stderr);
    assert.equal(readFileSync(join(cwd, 'events'), 'utf8').trim(), events);
    if (!status) assert.equal(JSON.parse(result.stdout).reply, 'done');
  }
});
