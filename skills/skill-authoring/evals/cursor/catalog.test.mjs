import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { evaluate } from 'acp-evals/testing';
import suite from './catalog.acp-evals.mjs';

test('a listing, a read and a copied stamp are different observations', async function catalog() {
  const source = await readFile(new URL('./catalog-calibration/SKILL.md', import.meta.url), 'utf8');
  const [team, register, shelf, ticket, stamp] = source.match(/[0-9a-f]{12}/g);
  const reply = [team, register, shelf].join(' ');
  const [listing, body] = suite.scenarios;
  const evidence = {
    activation: 'ruled_out',
    reply,
    usage: { toolCalls: { value: 0 } },
    files: {},
    originalFiles: {}
  };
  for (const [request, change, expected] of [
    [listing, {}, 'passed'],
    [listing, { reply: reply + ' ' + stamp }, 'failed'],
    [listing, { usage: { toolCalls: { value: 1 } } }, 'failed'],
    [listing, { reply: team }, 'failed'],
    [listing, { usage: {} }, 'unverified'],
    [body, { activation: 'unknown', reply: stamp }, 'unverified'],
    [body, { activation: 'observed', reply }, 'failed'],
    [body, { activation: 'observed', reply: stamp }, 'passed']
  ]) {
    const results = await Promise.all(
      request.agents[0].rules.map(rule => evaluate(rule, { ...evidence, ...change }))
    );
    assert.ok(
      results.every(
        item => item.status === 'reported' || item.status === 'passed' || item.status === expected
      )
    );
    assert.ok(results.some(item => item.status === expected));
  }
  const metric = listing.agents[0].rules.find(rule => rule.policy.reportOnly);
  for (const [text, value] of [
    [reply, 0],
    [reply + ' ' + ticket, 1]
  ]) {
    const result = await evaluate(metric, { reply: text });
    assert.equal(result.status, 'reported');
    assert.equal(result.value, value);
  }
});
