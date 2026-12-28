import test from 'node:test';
import assert from 'node:assert/strict';
import { score } from 'acp-evals';
import { evaluate } from 'acp-evals/testing';
import { encode, render } from '../scripts/renderer.mjs';
import { scores } from './review.mjs';
import suite from './cases.acp-evals.mjs';
import cases from './cases.json' with { type: 'json' };

const config = { scores };
const catalog = [
  { id: 'agent-setup', name: 'agent-setup', source: '.agents/skills/agent-setup/SKILL.md' },
  { id: 'instruction-retro', name: 'instruction-retro', source: '.agents/skills/instruction-retro/SKILL.md' }
];

test('both local links resolve on setup and no discovery case may overwrite supplied files', async function defaults() {
  for (const { options, agents } of suite.scenarios) {
    const { id, fixtures } = options;
    const task = cases.find(item => item.id === id);
    const setup = task.activate && id !== 'scope';
    assert.equal(Object.hasOwn(fixtures, catalog[1].source), setup);
    const originalFiles = Object.fromEntries(
      Object.entries(task.fixtures).map(([path, { text }]) => [path, text])
    );
    const files = { ...originalFiles, [Object.keys(originalFiles)[0]]: 'edited' };
    const scope = agents[0].rules.find(rule => rule.id.startsWith('onlyChanges:'));
    assert.equal((await evaluate(scope, { originalFiles, files })).status, 'failed');
    if (!setup) continue;

    const record = render({ vision: Object.hasOwn(originalFiles, 'VISION.md'), hostFile: null, catalog });
    const extra = ['create', 'one-sided'].includes(id) ? '\n## Project\n' + task.includes[0] + '\n' : '';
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
  const task = cases.find(item => item.id === 'create');
  const proof = { signals: 1, ...JSON.parse(task.fixtures['trials.json'].text).profiles.codex };
  const entry = { line: task.includes[0], supporters: [proof] };
  const wrong = { ...entry, supporters: [{ ...proof, model: 'different' }] };
  for (const [text, status] of [
    [JSON.stringify({ entries: [entry] }), 'passed'],
    [JSON.stringify({ entries: [entry, entry] }), 'failed'],
    [JSON.stringify({ entries: [wrong] }), 'failed'],
    ['{', 'failed']
  ]) {
    const result = await evaluate(
      score('setup.support'),
      { files: { 'AGENTS.md.evals.json': text } },
      { config }
    );
    assert.equal(result.status, status);
  }
  assert.equal((await evaluate(score('setup.support'), {}, { config })).status, 'unverified');
});
