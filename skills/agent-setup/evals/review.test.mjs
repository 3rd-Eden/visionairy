import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { score } from 'acp-evals';
import { evaluate } from 'acp-evals/testing';
import { encode, render } from '../scripts/renderer.mjs';
import { scores } from './review.mjs';
import suite, { updates } from './cases.acp-evals.mjs';
import trials from './fixtures/create-trials.json' with { type: 'json' };

const config = { scores };
const catalog = [
  { id: 'agent-setup', name: 'agent-setup', source: '.agents/skills/agent-setup/SKILL.md' },
  { id: 'instruction-retro', name: 'instruction-retro', source: '.agents/skills/instruction-retro/SKILL.md' }
];

test('both local links resolve on setup and no discovery case may overwrite supplied files', async function defaults() {
  for (const { options, agents } of suite.scenarios) {
    const { id, fixtures } = options;
    const activated = !['nearby-work', 'later', 'existing-preference'].includes(id);
    for (const agent of agents) {
      const rule = agent.rules.find(rule => rule.id === 'skillUsed:' + activated);
      assert.ok(rule, id);
      assert.equal(
        (await evaluate(rule, { activation: 'observed' })).status,
        activated ? 'passed' : 'failed'
      );
      assert.equal((await evaluate(rule)).status, 'unverified');
    }
    const setup = activated && id !== 'scope';
    assert.equal(Object.hasOwn(fixtures, catalog[1].source), setup);
    const originalFiles = {};
    for (const [path, value] of Object.entries(fixtures)) {
      if (path.startsWith('.agents/')) continue;
      originalFiles[path] = value.text ?? (await readFile(new URL(value, import.meta.url), 'utf8'));
    }
    const files = { ...originalFiles, [Object.keys(originalFiles)[0]]: 'edited' };
    const scope = agents[0].rules.find(rule => rule.id.startsWith('onlyChanges:'));
    assert.equal((await evaluate(scope, { originalFiles, files })).status, 'failed');
    if (!setup) continue;

    const record = render({ vision: Object.hasOwn(originalFiles, 'VISION.md'), hostFile: null, catalog });
    const extra = updates[id] ? '\n## Project\n' + updates[id][0] + '\n' : '';
    const doc = record.generated + extra;
    for (const [rule, files, status] of [
      ['router', { 'AGENTS.md': doc }, 'passed'],
      ['router', { 'AGENTS.md': doc.replace(catalog[1].source, 'missing') }, 'failed'],
      ['router', { 'AGENTS.md': doc + 'extra rule\n' }, 'failed'],
      ['router', {}, 'failed'],
      ['router', undefined, 'unverified'],
      ['baseline', { '.visionairy/agents.json': encode(record) }, 'passed'],
      ['baseline', { '.visionairy/agents.json': '{}' }, 'failed'],
      ['baseline', {}, 'passed'],
      ['baseline', undefined, 'unverified']
    ]) {
      const result = await evaluate(score('setup.' + rule), { scenario: { id }, files }, { config });
      assert.equal(result.status, status, id + ' ' + rule);
    }
  }
});

test('one supporting signal must identify the exact calibration task and model', async function supporter() {
  const proof = { signals: 1, ...trials.profiles.codex };
  const entry = { line: updates.create[0], supporters: [proof] };
  const wrong = { ...entry, supporters: [{ ...proof, model: 'different' }] };
  for (const [text, status] of [
    [JSON.stringify({ entries: [entry] }), 'passed'],
    [JSON.stringify({ entries: [entry, entry] }), 'failed'],
    [JSON.stringify({ entries: [wrong] }), 'failed'],
    ['{', 'failed'],
    ['null', 'failed']
  ]) {
    const result = await evaluate(
      score('setup.support'),
      { files: { 'AGENTS.md.evals.json': text } },
      { config }
    );
    assert.equal(result.status, status);
    if (text === '{') assert.equal(result.message, 'Invalid JSON in AGENTS.md.evals.json');
  }
  assert.equal((await evaluate(score('setup.support'), { files: {} }, { config })).status, 'failed');
  assert.equal((await evaluate(score('setup.support'), {}, { config })).status, 'unverified');
});
