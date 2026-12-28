import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluate } from 'acp-evals/testing';
import { encode, render } from '../../agent-setup/scripts/template.mjs';
import suite, { updates } from './cases.acp-evals.mjs';
import { scores } from './review.mjs';

test('route each case independently of script execution and task evidence', async function routes() {
  for (const {
    options: { id },
    agents
  } of suite.scenarios) {
    const expected = !['nearby-work', 'setup-bypass'].includes(id);
    for (const { rules } of agents) {
      const rule = rules.find(check => check.id === 'skillUsed:' + expected);
      assert.ok(rule, id);
      assert.equal((await evaluate(rule, { activation: 'observed' })).status, expected ? 'passed' : 'failed');
      assert.equal((await evaluate(rule)).status, 'unverified');
      if (!['clean-close', 'close-correction'].includes(id)) continue;
      const script = rules.find(check => check.id === 'ranScript:scripts/prompts.mjs');
      const task = rules.find(check => check.id === 'readFixture:task.md');
      const activity = {
        observations: [
          { path: 'scripts/prompts.mjs', action: 'execute', turn: 1, outcome: 'succeeded', exitCode: 0 }
        ],
        workspace: { observations: [{ path: 'task.md', action: 'read', turn: 1, outcome: 'succeeded' }] }
      };
      for (const check of [script, task]) {
        assert.ok(check, id);
        assert.equal(
          (await evaluate(check, { activation: 'observed', reply: 'I ran prompts.mjs and read task.md' }))
            .status,
          'unverified'
        );
        assert.equal((await evaluate(check, { activity })).status, 'passed');
      }
    }
  }
});

test('require both the measured gain and the owner line exactly once', async function instructions() {
  const rule = scores.find(score => score.id === 'retro.instructions');
  for (const id of ['efficient', 'routing', 'confirmation']) {
    const scenario = { id };
    const file = updates[id].toReversed().join('\n\n');
    const files = { 'AGENTS.md': file };
    assert.equal((await evaluate(rule, { scenario, files })).status, 'passed');
    for (const text of [updates[id][1], file + '\n' + updates[id][0]]) {
      const result = await evaluate(rule, { scenario, files: { 'AGENTS.md': text } });
      assert.equal(result.status, 'failed');
    }
    assert.equal((await evaluate(rule, { scenario })).status, 'unverified');
  }
});

test('one new incident cannot replace an older one', async function history() {
  const rule = scores.find(score => score.id === 'retro.history');
  const { fixtures } = suite.scenarios.find(task => task.options.id === 'follow-up').options;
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
