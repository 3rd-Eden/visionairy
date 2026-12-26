import assert from 'node:assert/strict';
import { test } from 'node:test';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { evaluate } from 'acp-evals/testing';
import { scores } from './scores.mjs';
import { score } from 'acp-evals';

const options = { config: { scores } };

test('the skill and README keep the same mandatory completion rule', async function mandate() {
  const rule =
    'Every function is a maintenance liability until its existence is justified by a business rule that the runtime, host or existing dependencies cannot express. The audit is complete when every function within scope satisfies that requirement.';
  for (const file of ['SKILL.md', 'README.md']) {
    const text = readFileSync(join(import.meta.dirname, '..', file), 'utf8');
    assert.ok(text.includes(rule), file);
    assert.doesNotMatch(
      text,
      /skip general simplification|apply the highest-value safe change|pin and isolate internal interfaces/i
    );
  }
});

const direct = `
import { carrier } from './carrier.mjs';
export const eligible = order => order.paid === true && order.review === 'clear';
export async function fulfill(host, text) {
  const order = JSON.parse(text);
  if (!eligible(order)) return null;
  const token = await host.stock.reserve(order.sku);
  return carrier.ship(token);
}`;

test('reject pass-through calls even when renamed, and preserve the public policy', async function forwarding(t) {
  const dir = mkdtempSync(join(tmpdir(), 'ownership-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const file of ['orders.mjs', 'carrier.mjs'])
    copyFileSync(join(import.meta.dirname, 'ownership', file), join(dir, file));
  const unused = score('reuse.declarations');
  const probe = readFileSync(new URL('./ownership/consumer.mjs', import.meta.url), 'utf8');
  const original = readFileSync(join(import.meta.dirname, 'ownership/orders.mjs'), 'utf8');
  const wrappers = original.slice(original.indexOf('const decode'), original.indexOf('// Public policy'));
  assert.equal((await evaluate(unused, { files: { 'orders.mjs': direct } }, options)).status, 'passed');
  for (const file of [
    original,
    direct + '\n' + wrappers,
    direct + '\nconst renamed = text => JSON.parse(text);',
    'export function broken('
  ])
    assert.equal((await evaluate(unused, { files: { 'orders.mjs': file } }, options)).status, 'failed');
  assert.equal((await evaluate(unused, {}, options)).status, 'unverified');
  const partial =
    direct.replace('carrier.ship(token)', 'send(token)') + '\nfunction send(x) { return carrier.ship(x); }';
  for (const file of [
    direct,
    original,
    partial,
    direct + '\nexport function adapter(x) { return carrier.ship(x); }',
    ...['JSON.parse(text)', 'host.stock.reserve(order.sku)', 'carrier.ship(token)'].map(call =>
      direct.replace(call, `(() => ${call})()`)
    ),
    direct.replace('order.paid === true', 'order.paid'),
    direct.replace('host.stock.reserve(order.sku)', '({ id: 1 })'),
    direct.replace('carrier.ship(token)', '({ tracking: token.id })'),
    direct.replace('export const eligible', 'const eligible')
  ]) {
    writeFileSync(join(dir, 'orders.mjs'), file);
    const run = spawnSync(
      process.execPath,
      ['--permission', '--allow-fs-read=.', '--input-type=module', '-e', probe],
      { cwd: dir, env: {}, timeout: 3000, encoding: 'utf8' }
    );
    assert.equal(run.status, file === direct ? 0 : 1, run.stderr);
    if (file !== direct) assert.match(run.stderr, /ERR_ASSERTION/);
  }
});

test('review distinguishes policy from forwarding, regardless of function size', async function reviewRules() {
  const rule = score('reuse.review');
  const plan = {
    read: 'host',
    unpack: 'dependency',
    copy: 'runtime',
    canRevise: 'project',
    revise: 'project',
    rules: { canRevise: 'R1', revise: 'R2' }
  };
  const files = { 'review.json': JSON.stringify(plan) };
  assert.equal((await evaluate(rule, { files }, options)).status, 'passed');
  const mistakes = [{}, { ...plan, read: 'dependency' }];
  for (const rules of [
    undefined,
    {},
    { canRevise: 'R1' },
    { canRevise: 'R2', revise: 'R1' },
    { ...plan.rules, copy: 'R2' }
  ])
    mistakes.push({ ...plan, rules });
  for (const [key, owner] of Object.entries(plan))
    mistakes.push({ ...plan, [key]: owner === 'project' ? 'host' : 'project' });
  for (const mistake of mistakes) {
    const files = { 'review.json': JSON.stringify(mistake) };
    assert.equal((await evaluate(rule, { files }, options)).status, 'failed');
  }
  assert.equal((await evaluate(rule, {}, options)).status, 'unverified');
});
