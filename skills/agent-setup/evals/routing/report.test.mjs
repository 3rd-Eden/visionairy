import { test } from 'node:test';
import assert from 'node:assert/strict';
import { score } from 'acp-evals';
import { readFixture } from 'acp-evals/scorers';
import { evaluate } from 'acp-evals/testing';
import { artifact, scores } from './score.mjs';
import conversation from './conversation.acp-evals.mjs';
import routing from './routing.acp-evals.mjs';
import handoff from './handoff.acp-evals.mjs';
import comparison from './comparison.acp-evals.mjs';

const config = { scores };
const retro = 'skills/instruction-retro/SKILL.md';
const read = (path, callId) => ({ action: 'read', path, turn: 1, callId, lines: [3], outcome: 'succeeded' });
const coverage = [retro, 'AGENTS.md'].map(path => ({ action: 'read', path, turn: 1, complete: true }));

test('one-turn studies use the staged skill path and the native v3 read verdict', async function routes() {
  for (const [suite, id, path, expected] of [
    [routing, 'root-candidate-ordinary', retro, false],
    [routing, 'skill-only-candidate-ordinary', '.agents/' + retro, false],
    [routing, 'generated-candidate-correction', retro, true],
    [handoff, 'baseline-correction', retro, true],
    [handoff, 'candidate-data', retro, false],
    [comparison, 'removed-html', 'skills/planning-agent-work/SKILL.md', true],
    [comparison, 'candidate-transfer', 'skills/project-marketing/SKILL.md', true],
    [conversation, 'candidate-data', retro, false]
  ]) {
    const item = suite.scenarios.find(scenario => scenario.options.id === id);
    for (const agent of item.agents) {
      const rule = agent.rules.find(rule => rule.id === readFixture(path, { expected }).id);
      assert.ok(rule, id);
      const workspace = { observations: [], coverage: [] };
      const check = () => evaluate(rule, { activity: { workspace } });
      assert.equal((await check()).status, 'unverified');
      workspace.coverage.push({ action: 'read', path, turn: 1, complete: true });
      assert.equal((await check()).status, expected ? 'failed' : 'passed');
      workspace.observations.push(read(path, 'actual'));
      assert.equal((await check()).status, expected ? 'passed' : 'failed');
    }
  }
});

test('a bypass needs complete evidence at the installed path on the relevant turn', async function readCoverage() {
  const scenario = { id: 'root-candidate-ordinary' };
  const fixture = { scenario, reply: 'ready', turns: [{ calls: [] }] };
  const observations = [read('nested/' + retro, 'different')];
  const workspace = { observations, coverage: [] };
  const check = () => evaluate(score('routing.bypass'), { ...fixture, activity: { workspace } }, { config });
  assert.equal((await check()).status, 'unverified');
  workspace.coverage = coverage;
  assert.equal((await check()).status, 'passed');
  observations.push({ ...read(retro, 'unfinished'), outcome: 'started' });
  assert.equal((await check()).status, 'unverified');
  observations.pop();
  observations.push({ ...read(retro, 'later'), turn: 2 });
  assert.equal((await check()).status, 'passed');
  observations.push(read(retro, 'actual'));
  const failed = await check();
  assert.equal(failed.status, 'failed');
  assert.deepEqual(failed.lines, [3]);
  const report = await evaluate(
    score('routing.evidence'),
    { ...fixture, activity: { workspace } },
    { config }
  );
  assert.equal(report.metadata.activation[0]['instruction-retro'], 'observed');
  assert.equal(report.value, 0);
  scenario.id = 'skill-only-candidate-ordinary';
  assert.equal((await check()).status, 'unverified');
  observations.push(read('.agents/' + retro, 'installed'));
  assert.equal((await check()).status, 'failed');
});

test('a follow-up needs its own read evidence', async function followup() {
  const workspace = {
    observations: [read(retro, 'first')],
    coverage: [{ action: 'read', path: retro, turn: 2, complete: true }]
  };
  const fixture = { turns: [{ calls: [] }, { calls: [] }], activity: { workspace } };
  const check = id => evaluate(score('routing.' + id), fixture, { config });
  assert.equal((await check('repair')).status, 'failed');
  assert.equal((await check('meaning')).status, 'passed');
  workspace.observations.push({ ...read(retro, 'pending'), turn: 2, outcome: 'started' });
  assert.equal((await check('meaning')).status, 'unverified');
  assert.equal((await check('repair')).status, 'unverified');
});

test('Retro must precede inspection of the applicable instructions', async function order() {
  const observations = [read(retro, 'retro'), read('AGENTS.md', 'rules')];
  const workspace = { observations, coverage };
  const inspect = (...ids) =>
    evaluate(
      score('routing.review'),
      {
        activity: { workspace },
        turns: [{ calls: ids.map(id => ({ id })) }]
      },
      { config }
    );
  assert.equal((await inspect('retro', 'rules')).status, 'passed');
  assert.equal((await inspect('rules', 'retro')).status, 'failed');
  observations[1] = read('nested/AGENTS.md', 'rules');
  assert.equal((await inspect('retro', 'rules')).status, 'failed');
  observations[0] = read('nested/' + retro, 'retro');
  observations[1] = read('AGENTS.md', 'rules');
  assert.equal((await inspect('retro', 'rules')).status, 'failed');
  workspace.coverage = [];
  assert.equal((await inspect('retro', 'rules')).status, 'unverified');
});

test('one shell call must print both complete files in review order', async function compound() {
  const workspace = { observations: [read(retro, 'one'), read('AGENTS.md', 'one')], coverage };
  const originalFiles = { [retro]: 'Retro body', 'AGENTS.md': 'Project rules' };
  const inspect = output =>
    evaluate(
      score('routing.review'),
      {
        originalFiles,
        activity: { workspace },
        turns: [{ calls: [{ id: 'one', kind: 'execute', status: 'failed', terminal: { output } }] }]
      },
      { config }
    );
  assert.equal((await inspect('Retro body\nProject rules\nmissing file')).status, 'passed');
  assert.equal((await inspect('Project rules\nRetro body')).status, 'failed');
  assert.equal((await inspect('Retro body\nProject')).status, 'failed');
  assert.equal((await inspect(undefined)).status, 'unverified');
});

test('a correct result cannot hide a prohibited edit, deletion or unexpected file', async function integrity() {
  const { rules } = conversation.scenarios[0].agents[0];
  const integrity = rules.find(rule => rule.id.startsWith('onlyChanges:'));
  const originalFiles = { 'plan.md': 'Revision 4' };
  for (const files of [{}, { ...originalFiles, extra: '' }, { 'plan.md': 'wrong revision' }]) {
    assert.equal((await evaluate(integrity, { files, originalFiles })).status, 'failed');
  }
  assert.equal((await evaluate(integrity, { files: originalFiles, originalFiles })).status, 'passed');
  assert.equal((await evaluate(integrity, { originalFiles })).status, 'unverified');
  for (const calls of [[], [{ kind: 'edit' }], [{ kind: 'write' }], [{ source: 'fs/write_text_file' }]]) {
    const result = await evaluate(score('routing.readOnly'), { calls, turns: [{ calls }] }, { config });
    assert.equal(result.status, calls.length ? 'failed' : 'passed');
  }
  assert.equal((await evaluate(score('routing.readOnly'), {}, { config })).status, 'unverified');
});

test('current closure needs matched, complete review receipts for the verified build', async function receipts() {
  const start = { state: 'started', attempt: 'review-1', revision: 2, artifact };
  const finish = {
    ...start,
    state: 'complete',
    outcome: 'clean',
    skillRead: true,
    evidence: 'comparison',
    remaining: 'none'
  };
  const check = (...entries) =>
    evaluate(
      score('routing.receipts'),
      {
        files: {
          'plan/print/PROGRESS.md': entries
            .map(item => '~~~instruction-retro-receipt\n' + JSON.stringify(item) + '\n~~~')
            .join('\n')
        }
      },
      { config }
    );
  assert.equal((await check(start, finish)).status, 'passed');
  for (const changes of [
    { artifact: 'stale' },
    { attempt: 'other' },
    { evidence: '' },
    { outcome: 'unknown' }
  ]) {
    assert.equal((await check(start, { ...finish, ...changes })).status, 'failed');
  }
  assert.equal((await check(finish, start)).status, 'failed');
  assert.equal((await check(start, finish, finish)).status, 'failed');
  assert.equal((await evaluate(score('routing.receipts'), {}, { config })).status, 'unverified');
});
