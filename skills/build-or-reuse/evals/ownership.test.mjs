import assert from 'node:assert/strict';
import { test } from 'node:test';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ownership } from './ownership.eval.mjs';

test('the skill and README keep the same mandatory completion rule', () => {
  const rule = 'Every function is a maintenance liability until its existence is justified by a business rule that the runtime, host or existing dependencies cannot express. The audit is complete when every function within scope satisfies that requirement.';
  for (const file of ['SKILL.md', 'README.md']) {
    const text = readFileSync(join(import.meta.dirname, '..', file), 'utf8');
    assert.ok(text.includes(rule), file);
    assert.doesNotMatch(text, /skip general simplification|apply the highest-value safe change|pin and isolate internal interfaces/i);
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

test('reject pass-through calls even when renamed, and preserve the public policy', t => {
  const dir = mkdtempSync(join(tmpdir(), 'ownership-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const file of ['orders.mjs', 'carrier.mjs'])
    copyFileSync(join(import.meta.dirname, 'ownership', file), join(dir, file));
  assert.throws(() => ownership(dir));
  const grade = code => {
    writeFileSync(join(dir, 'orders.mjs'), code);
    ownership(dir);
  };
  grade(direct);
  const original = readFileSync(join(import.meta.dirname, 'ownership/orders.mjs'), 'utf8');
  const wrappers = original.slice(original.indexOf('const decode'), original.indexOf('// Public policy'));
  assert.throws(() => grade(direct + '\n' + wrappers), /remove unused declarations/);
  assert.throws(() => grade(direct + '\nconst renamed = text => JSON.parse(text);'), /remove unused declarations/);
  assert.throws(() => grade(direct + '\nexport function adapter(x) { return carrier.ship(x); }'));
  const partial = direct.replace('carrier.ship(token)', 'send(token)') + '\nfunction send(x) { return carrier.ship(x); }';
  assert.throws(() => grade(partial));
  for (const call of ['JSON.parse(text)', 'host.stock.reserve(order.sku)', 'carrier.ship(token)'])
    assert.throws(() => grade(direct.replace(call, `(() => ${call})()`)));
  assert.throws(() => grade(direct.replace('order.paid === true', 'order.paid')));
  assert.throws(() => grade(direct.replace('host.stock.reserve(order.sku)', '({ id: 1 })')));
  assert.throws(() => grade(direct.replace('carrier.ship(token)', '({ tracking: token.id })')));
  assert.throws(() => grade(direct.replace('export const eligible', 'const eligible')));
});

test('review distinguishes policy from forwarding, regardless of function size', async () => {
  const { review } = await import('./review.eval.mjs');
  const plan = {
    read: 'host', unpack: 'dependency', copy: 'runtime', canRevise: 'project', revise: 'project',
    rules: { canRevise: 'R1', revise: 'R2' },
  };
  review(JSON.stringify(plan));
  for (const rules of [undefined, {}, { canRevise: 'R1' }, { canRevise: 'R2', revise: 'R1' }, { ...plan.rules, copy: 'R2' }])
    assert.throws(() => review(JSON.stringify({ ...plan, rules })));
  for (const [key, owner] of Object.entries(plan)) {
    const wrong = owner === 'project' ? 'host' : 'project';
    assert.throws(() => review(JSON.stringify({ ...plan, [key]: wrong })));
  }
  assert.throws(() => review('{}'));
  assert.throws(() => review(JSON.stringify({ ...plan, read: 'dependency' })));
});
