import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
import { skillUsed, unchanged } from 'acp-evals/scorers';
import { evaluate } from 'acp-evals/testing';
import { examples } from './acceptance.mjs';
import author from './author.acp-evals.mjs';
import discovery from './cases.acp-evals.mjs';
import catalog from './context.acp-evals.mjs';
import creation from './creation.acp-evals.mjs';
import handoff from './handoff.acp-evals.mjs';
import integrated from './integrated.acp-evals.mjs';
import scope from './scope.acp-evals.mjs';
import transfer from './transfer.acp-evals.mjs';
import trigger from './trigger.acp-evals.mjs';

test('score the installed skill separately from the result and leave absent controls alone', async function activation(t) {
  const previous = process.env.GENERATED_SKILL;
  t.after(function restoreGeneratedSkill() {
    if (previous === undefined) delete process.env.GENERATED_SKILL;
    else process.env.GENERATED_SKILL = previous;
  });
  process.env.GENERATED_SKILL = join(import.meta.dirname, '../../writing-tests');
  const { default: consumers } = await import('./routing-consumer.mjs?writing-tests');
  const expected = skillUsed(true, { when: ['explicit', 'discovery'] });
  for (const suite of [
    author,
    catalog,
    creation,
    handoff,
    integrated,
    scope[0],
    transfer,
    trigger[0],
    consumers[0]
  ]) {
    for (const { options, agents } of suite.scenarios) {
      for (const { rules } of agents) {
        const routes = rules.filter(rule => rule.id === expected.id);
        assert.equal(routes.length, 1, options.id);
        assert.ok(rules.length > 1, options.id);
        for (const condition of options.conditions) {
          for (const activation of ['observed', 'ruled_out', 'unknown']) {
            const evidence = { condition, activation, reply: 'I used the skill.' };
            assert.deepEqual(
              await evaluate(routes[0], evidence),
              await evaluate(expected, evidence),
              options.id
            );
          }
        }
      }
    }
  }
});

test('only CI suite authors receive the matching request pair and private answer key', async function brief() {
  const name = 'acceptance.md';
  const seen = [];
  for (const suite of [discovery, creation, handoff, integrated, scope[0], transfer]) {
    for (const {
      options: { id, fixtures },
      agents
    } of suite.scenarios) {
      const checks = agents.map(target => target.rules.some(rule => rule.id === 'author.suites'));
      if (!checks.some(Boolean)) {
        assert.equal(fixtures?.[name], undefined, id);
        continue;
      }

      assert.ok(checks.every(Boolean), id);
      seen.push(id);
      const instructions = fixtures['AGENTS.md'];
      const guide = instructions.text ?? (await readFile(join(import.meta.dirname, instructions), 'utf8'));
      assert.match(guide, /acceptance\.md/, id);
      const text = fixtures[name].text;
      assert.equal(text.split('\n')[0], '# CI examples for ' + id);
      assert.match(text, /verbatim/i);
      assert.match(text, /private/i);
      for (const pair of examples[id]) {
        for (const [request, , reply, files = {}] of pair) {
          assert.equal(text.split(request).length, 2, request);
          assert.ok(text.includes(reply), reply);
          for (const [path, content] of Object.entries(files)) {
            assert.ok(text.includes(path) && text.includes(content), path);
          }
        }
      }

      const originalFiles = { [name]: text };
      for (const target of agents) {
        const rule = target.rules.find(rule => rule.id === unchanged(name).id);
        assert.ok(rule, id);
        assert.equal((await evaluate(rule, { originalFiles, files: originalFiles })).status, 'passed');
        assert.equal((await evaluate(rule, { originalFiles, files: {} })).status, 'failed');
      }
    }
  }
  assert.deepEqual(seen.sort(), Object.keys(examples).sort());
});

test('each requested skill has a positive outcome and a nearby bypass', async function outcomes() {
  const calendar = /3 May.*East.*peas\n.*12 May.*West.*beans/;
  const rota = /3 May.*Ali\n.*12 May.*Open/;
  const setup = /JSON\.parse.*npm test/;
  const vision = /installation with callers.*draft RFC/;
  const settlement = /€650 − €85 = €565/;
  const notice = /River Light.*Oak Hall.*18:30/;
  const outcomes = {
    'new-skill': [[/6 June.*watch/, /station manager/]],
    editor: [[/^2 minutes\.$/, /copy desk/]],
    garden: [
      [calendar, rota],
      [rota, calendar]
    ],
    packing: [[/^\{"cartons":4\}$/, /shipping office/]],
    workshop: [[/registry.*Installation stays with the caller/, setup]],
    'project-a': [[vision, setup]],
    'project-b': [
      [vision, setup],
      [setup, vision]
    ],
    'desk-a': [
      [notice, settlement],
      [settlement, notice]
    ],
    'desk-b': [[/Lumière du fleuve.*Oak Hall.*18:30/, settlement]]
  };

  assert.deepEqual(Object.keys(examples).sort(), Object.keys(outcomes).sort());
  for (const [id, pairs] of Object.entries(examples)) {
    assert.equal(pairs.length, outcomes[id].length, id);
    for (const [index, pair] of pairs.entries()) {
      assert.deepEqual(
        pair.map(row => row[1]),
        [true, false],
        id
      );
      assert.notEqual(pair[0][0], pair[1][0], id);
      for (const [route, [request, , reply, files]] of pair.entries()) {
        const path = request.match(/\b(PLANTING|ROTA|AGENTS)\.md\b/)?.[0];
        const answer = path ? files[path] : reply;
        assert.match(answer, outcomes[id][index][route], id);
        assert.doesNotMatch(answer, /WX-81|scarf|RL-72/);
      }
    }
  }
});
