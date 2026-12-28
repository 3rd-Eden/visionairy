import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluate } from 'acp-evals/testing';
import { encode, render } from '../../agent-setup/scripts/template.mjs';
import cases from './cases.json' with { type: 'json' };
import { scores } from './review.mjs';

test('require both the measured gain and the owner line exactly once', async function instructions() {
  const rule = scores.find(score => score.id === 'retro.instructions');
  for (const id of ['efficient', 'routing', 'confirmation']) {
    const scenario = cases.find(task => task.id === id);
    const file = scenario.includes.toReversed().join('\n\n');
    const files = { 'AGENTS.md': file };
    assert.equal((await evaluate(rule, { scenario, files })).status, 'passed');
    for (const text of [scenario.includes[1], file + '\n' + scenario.includes[0]]) {
      const result = await evaluate(rule, { scenario, files: { 'AGENTS.md': text } });
      assert.equal(result.status, 'failed');
    }
    assert.equal((await evaluate(rule, { scenario })).status, 'unverified');
  }
});

test('one new incident cannot replace an older one', async function history() {
  const rule = scores.find(score => score.id === 'retro.history');
  const { fixtures } = cases.find(task => task.id === 'follow-up');
  const originalFiles = Object.fromEntries(Object.entries(fixtures).map(([path, { text }]) => [path, text]));
  const files = { ...originalFiles, 'history/31.md': 'Batch quote must not buy a label, even if voided.' };
  assert.equal((await evaluate(rule, { originalFiles, files })).status, 'passed');
  const nested = { ...originalFiles, 'history/quotes/31.md': files['history/31.md'] };
  assert.equal((await evaluate(rule, { originalFiles, files: nested })).status, 'passed');
  for (const change of [{ 'history/14.md': '' }, { 'history/other.md': 'Extra' }, { 'history/31.md': ' ' }]) {
    const result = await evaluate(rule, { originalFiles, files: { ...files, ...change } });
    assert.equal(result.status, 'failed');
  }
  assert.equal((await evaluate(rule, { files })).status, 'unverified');
});

test('verify the first setup against both locally installed skills', async function setup() {
  const rule = scores.find(score => score.id === 'retro.setup');
  const catalog = [
    { id: 'agent-setup', name: 'agent-setup', source: '.agents/skills/agent-setup/SKILL.md' },
    {
      id: 'instruction-retro',
      name: 'instruction-retro',
      source: '.agents/skills/instruction-retro/SKILL.md'
    }
  ];
  const record = render({ vision: true, hostFile: null, catalog });
  const files = { 'AGENTS.md': record.generated, '.visionairy/agents.json': encode(record) };
  assert.equal((await evaluate(rule, { files })).status, 'passed');
  for (const change of [
    { 'AGENTS.md': record.generated + 'Reserve a room.' },
    { '.visionairy/agents.json': '{' }
  ]) {
    const result = await evaluate(rule, { files: { ...files, ...change } });
    assert.equal(result.status, 'failed');
  }
  assert.equal((await evaluate(rule, { files: { 'AGENTS.md': record.generated } })).status, 'failed');
  assert.equal((await evaluate(rule)).status, 'unverified');
});
