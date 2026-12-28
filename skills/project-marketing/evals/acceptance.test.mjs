import assert from 'node:assert/strict';
import test from 'node:test';
import { render } from '../../agent-setup/scripts/template.mjs';
import config from './acceptance/acp-evals.config.mjs';
import suite from './acceptance/marketing.acp-evals.mjs';
import { results } from './acceptance/results.mjs';
import original from './cases.acp-evals.mjs';
import paired from './seeded/example.acp-evals.mjs';

test('both studies use the same installed files as the ordinary suite', function resources() {
  assert.ok(original.resources?.length);
  assert.deepEqual(paired.resources, original.resources);
  assert.deepEqual(suite.resources, original.resources);
});

test('acceptance repeats the existing requests and scores on the ordinary project route', function samples() {
  const cases = [
    ...original.scenarios.filter(row => /^(?:example-|release-)/.test(row.options.id)),
    ...paired.scenarios
  ];
  const models = { luna: 0, astra: 0 };
  assert.equal(suite.scenarios.length, cases.length);
  for (const { options, prompt, agents } of suite.scenarios) {
    const next = cases.find(t => t.options.id === options.id);
    assert.equal(options.repeats, 10);
    assert.equal(prompt, next.prompt);
    assert.deepEqual(agents, next.agents);
    const { 'AGENTS.md': route, ...files } = options.fixtures;
    assert.deepEqual(files, next.options.fixtures);
    const name = 'project-marketing';
    assert.equal(
      route.text,
      render({
        vision: true,
        hostFile: null,
        catalog: [{ id: name, name, source: '.agents/skills/project-marketing/SKILL.md' }]
      }).generated
    );
    for (const writer of agents) {
      models[writer.id] += options.repeats;
      assert.match(config.agents[writer.id].command, /omit_skill_descriptions":true/);
    }
  }
  assert.deepEqual(models, { luna: 120, astra: 120 });
});

test('one recording is one sample and every planned repeat stays in the denominator', function threshold() {
  const trials = [];
  for (const row of suite.scenarios)
    for (const agent of row.agents) {
      const model = config.agents[agent.id].model;
      for (let n = 1; n <= 10; n++) {
        const id = row.options.id + ':' + agent.id + ':' + n;
        const used = agent.rules[0].id === 'skillUsed:true';
        trials.push({
          id,
          scenario: { id: row.options.id, prompt: row.prompt },
          agent: { id: agent.id, model, confirmedModel: model },
          condition: 'discovery',
          source: 'live',
          status: used ? 'passed' : 'unverified',
          recordingId: id,
          repeat: n,
          activation: used ? 'observed' : 'unknown',
          scores: agent.rules.map(r => ({
            id: r.id,
            status:
              !used && (r.id.startsWith('skillUsed:') || r.id.startsWith('readReference:'))
                ? 'unverified'
                : 'passed'
          }))
        });
      }
    }
  const exact = results({ trials });
  assert.equal(exact.ready, true);
  assert.equal(exact.models.luna.tasks, 120);
  assert.equal(exact.models.astra.activation, 90);
  assert.equal(exact.models.luna.bypass, 0);
  assert.equal(exact.models.luna.unknownBypass, 30);
  assert.equal(exact.models.astra.strict, 90);
  const missingRoute = structuredClone(trials);
  const positive = missingRoute.find(t => t.agent.id === 'astra' && t.activation === 'observed');
  positive.scores = positive.scores.filter(result => result.id !== 'skillUsed:true');
  positive.status = 'unverified';
  const negative = missingRoute.find(t => t.agent.id === 'luna' && t.activation === 'unknown');
  negative.activation = 'ruled_out';
  const incomplete = results({ trials: missingRoute });
  assert.equal(incomplete.models.astra.activation, 89);
  assert.equal(incomplete.models.luna.bypass, 0);
  assert.equal(incomplete.models.luna.unknownBypass, 30);
  assert.equal(incomplete.models.astra.tasks, 120);
  const individual = trials.filter(
    t => t.agent.id === 'luna' && !t.scenario.id.startsWith('example-followup-')
  );
  for (const t of individual.slice(0, 12)) {
    t.status = 'failed';
    for (const s of t.scores.slice(1)) s.status = 'failed';
  }
  assert.equal(results({ trials }).ready, true);
  const missed = individual[12];
  const input = { trials: trials.filter(t => t !== missed) };
  const result = results(input);
  assert.equal(result.models.luna.tasks, 107);
  assert.equal(result.models.astra.tasks, 120);
  assert.equal(result.ready, false);
  assert.equal(results({ trials }, { [missed.id]: 'The command used a checkout.' }).ready, false);
  assert.throws(() => results({ trials: [...trials, trials[0]] }), /Duplicate/);
  const first = trials.find(t => t.scenario.id.endsWith('followup-1'));
  const second = trials.find(t => t.scenario.id.endsWith('followup-2') && t.repeat === 2);
  const weak = results({ trials: trials.filter(t => ![first, second].includes(t)) });
  assert.equal(weak.pairs, 8);
  assert.equal(weak.ready, false);
  missed.scores[1].status = 'unverified';
  assert.equal(results({ trials }).ready, false);
  missed.scores[1].status = 'passed';
  missed.agent.confirmedModel = 'unknown';
  assert.equal(results({ trials }).ready, false);
});
