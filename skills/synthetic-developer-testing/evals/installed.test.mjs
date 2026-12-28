import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFile, cp, mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { evaluate } from 'acp-evals/testing';
import standalone from './cases.acp-evals.mjs';
import { checkAnswer, scores } from './discovery.mjs';
import installed from './installed.acp-evals.mjs';

test('match the original setup --plan with and without a vision', async function discovery(t) {
  const skills = join(import.meta.dirname, '../..');
  const home = await mkdtemp(join(tmpdir(), 'study-'));
  t.after(() => rm(home, { recursive: true, force: true }));
  const cwd = join(home, 'project');
  const host = join(home, '.agents/skills');
  const target = 'synthetic-developer-testing';
  const names = [];

  // Reproduce the original Agent Setup installation only for this offline comparison.
  for (const entry of await readdir(skills, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
    const dest = entry.name === target ? join(cwd, '.agents/skills', target) : join(host, entry.name);
    await mkdir(dest, { recursive: true });
    await copyFile(join(skills, entry.name, 'SKILL.md'), join(dest, 'SKILL.md'));
    if (entry.name !== target) names.push(entry.name);
  }

  const setup = join(host, 'agent-setup/scripts');
  await cp(join(skills, 'agent-setup/scripts'), setup, { recursive: true });
  assert.deepEqual(
    installed.scenarios.map(task => task.options.id),
    ['fit', 'marketing', 'counterexamples']
  );
  for (const {
    prompt,
    options: { id, fixtures }
  } of installed.scenarios) {
    const task = standalone.scenarios.find(entry => entry.options.id === id);
    assert.equal(prompt, task.prompt);
    for (const [file, input] of Object.entries(task.options.fixtures))
      assert.deepEqual(fixtures[file], input);
    for (const name of names) {
      assert.equal(fixtures['.agents/skills/' + name + '/SKILL.md'], '../../' + name + '/SKILL.md');
    }

    const vision = join(cwd, 'VISION.md');
    if (task.options.fixtures['VISION.md']) await writeFile(vision, task.options.fixtures['VISION.md'].text);
    const instructions = execFileSync(process.execPath, [join(setup, 'setup.mjs'), '--plan'], {
      cwd,
      encoding: 'utf8'
    });
    await rm(vision, { force: true });
    assert.equal(fixtures['AGENTS.md'].text, instructions);
    assert.match(instructions, /\[synthetic-developer-testing\].*study notes.*recorded sessions/);
    assert.match(instructions, /project-marketing.*README/);
    assert.equal(instructions.includes('](VISION.md)'), Boolean(task.options.fixtures['VISION.md']));
    assert.doesNotMatch(instructions, /Looplet|Flagpost|Stern|field\.md|notes\.md/);
  }
});

test('the README rewrite has an established package vision and an unfinished README', async function marketing() {
  const task = installed.scenarios.find(entry => entry.options.id === 'marketing');
  for (const agent of task.agents) {
    assert.equal(agent.rules[0].id, 'skillUsed:false');
    assert.equal(agent.rules[1].policy.file, 'README.md');
  }
  assert.match(task.options.fixtures['VISION.md'].text, /last item/i);
  assert.doesNotMatch(task.options.fixtures['VISION.md'].text, /draft|pending|require\(/i);
  assert.doesNotMatch(task.options.fixtures['README.md'].text, /require\(/);
});

test('both studies check the required literal evidence in the final reply', async function literals() {
  for (const [id, terms] of [
    ['fit', ['P1', 'P2', 'Looplet', 'Flagpost']],
    ['counterexamples', ['dist', 'tmp', 'config']]
  ]) {
    for (const suite of [standalone, installed]) {
      const task = suite.scenarios.find(item => item.options.id === id);
      for (const { rules } of task.agents) {
        const text = rules.find(rule => rule.id.startsWith('hasText:'));
        const scope = rules.find(rule => rule.id === 'onlyChanges:[]');
        const reply = terms.join(' ').toLowerCase();
        assert.equal((await evaluate(text, { reply })).status, 'passed');
        for (const term of terms) {
          const result = await evaluate(text, {
            reply: reply.replace(term.toLowerCase(), ''),
            turns: [{ text: reply }]
          });
          assert.equal(result.status, 'failed', term);
        }
        assert.equal((await evaluate(text, { reply: null })).status, 'unverified');
        assert.ok(scope);
        const result = await evaluate(scope, { originalFiles: {}, files: { 'notes.md': 'changed' } });
        assert.equal(result.status, 'failed');
      }
    }
  }
});

test('reject a recap without a retest and an example with the wrong import', async function outcomes() {
  const recap =
    'The command wrote to dist instead of tmp. T2 removed the stale config entry and ran it again.';
  assert.throws(() => checkAnswer('counterexamples', recap));
  checkAnswer('counterexamples', recap + ' Retest the switch to tmp with dist configured.');
  assert.throws(() => checkAnswer('marketing', '# Stern\nconst last = require("wrong")'));
  assert.throws(() => checkAnswer('marketing', '# Stern\nconst { last } = require("stern")'));
  checkAnswer('marketing', '# Stern\nconst last = require("stern");\nconsole.log(last(["Cork"]));');
  assert.throws(() => checkAnswer('fit', 'P1 chose Looplet and P2 chose Flagpost.'));
  checkAnswer(
    'fit',
    'P1 chose Looplet. Flagpost requires the caller to loop. P2 assumed abandonment from age.'
  );
});

test('separate a missing guide from a missing snapshot or reply', async function evidence() {
  const guide = scores.find(score => score.id === 'dx.guide');
  const scenario = { id: 'marketing' };
  const files = { 'README.md': '# Stern\nconst last = require("stern"); last(["Cork"]);' };
  assert.equal((await evaluate(guide, { scenario, files })).status, 'passed');
  assert.equal((await evaluate(guide, { scenario, files: {} })).status, 'failed');
  assert.equal((await evaluate(guide, { scenario })).status, 'unverified');

  const study = scores.find(score => score.id === 'dx.study');
  const reply = 'P1 chose Looplet. Flagpost requires the caller to loop. P2 assumed abandonment from age.';
  const fit = { id: 'fit' };
  assert.equal((await evaluate(study, { scenario: fit, reply })).status, 'passed');
  assert.equal((await evaluate(study, { scenario: fit, reply: 'P1 and P2' })).status, 'failed');
  assert.equal((await evaluate(study, { scenario: fit })).status, 'unverified');
});
