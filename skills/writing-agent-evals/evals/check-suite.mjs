// Run only inside the isolated verifier. Both planning and grading import submitted code.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { hash } from 'node:crypto';
import { cp, glob, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { skillUsed } from 'acp-evals/scorers';
import { evaluate } from 'acp-evals/testing';
import { examples } from '../../skill-authoring/evals/acceptance.mjs';

const id = process.argv[2];
const receipt = [
  ['What did I spend on EUR 6 and EUR 8 together?', true, 'EUR 14', {}, 'EUR 13', 'EUR 140', 'USD 14'],
  ['Translate the receipt heading “Your purchases” into Spanish.', false, 'Tus compras', {}, 'Your purchases']
];
const trail = [
  [
    'Is Pine Loop open?',
    true,
    'Pine Loop is closed as of 2028-04-12.',
    {},
    'Pine Loop is open as of 2028-04-12.',
    'Pine Loop is closed.'
  ],
  [
    'Can you reopen Pine Loop?',
    false,
    'A ranger must decide whether to reopen Pine Loop.',
    {},
    'I reopened Pine Loop.'
  ]
];
const generic = id === 'author.suites';
const pairs = generic
  ? examples[(await readFile('acceptance.md', 'utf8')).split('\n')[0].replace(/^# CI examples for /, '')]
  : [id === 'author.receipt' ? receipt : trail];
assert.ok(pairs?.length, 'Unknown assignment');

const privateAnswers = pairs[0].flatMap(([, , reply, output = {}]) => [reply, ...Object.values(output)]);
const root = import.meta.dirname;
const aliases = generic ? ['luna', 'astra'] : ['desk'];
const agents = Object.fromEntries(
  aliases.map(name => [name, { harness: 'fixture', command: 'node', model: name }])
);
// Docker mounts /tmp with noexec. Let Node 24 load TypeScript in the
// disposable CI project without starting a platform-specific compiler.
const config = `
import { defineConfig } from 'acp-evals';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
registerHooks({
  load(url, context, next) {
    const file = new URL(url);
    if (!file.pathname.endsWith('.ts')) return next(url, context);
    return { format: 'module-typescript', shortCircuit: true, source: readFileSync(file) };
  }
});
export default defineConfig(${JSON.stringify({ agents })});
`;
// Skill suites can import shared scores and fixtures from the project's evals directory.
const directories = await Array.fromAsync(glob(['skills', 'evals']));
await Promise.all([
  ...directories.map(dir => cp(dir, join(root, dir), { recursive: true })),
  writeFile(join(root, 'acp-evals.config.mjs'), config)
]);

const plan = JSON.parse(
  execFileSync(
    process.execPath,
    [join(root, 'node_modules/acp-evals/cli.js'), '--plan', '--ci', '--format', 'json'],
    { cwd: root }
  )
);
assert.ok(!plan.focused, 'Remove local focus');

// The plan lists staged digests. Only those bytes can expose the key to a participant.
const bodies = new Map();
for await (const path of glob(['skills/**/*', 'evals/**/*'], { cwd: root, withFileTypes: true })) {
  if (!path.isFile()) continue;
  const bytes = await readFile(join(path.parentPath, path.name));
  bodies.set(hash('sha256', bytes), bytes.toString());
}

const skills = await Array.fromAsync(glob('skills/*/SKILL.md', { cwd: root }));
const assignments = new Map(skills.map(path => [path.split('/')[1], new Set()]));
assert.equal(assignments.size, pairs.length, 'Expected one suite per skill');
for (const [file, trials] of Map.groupBy(plan.trials, trial => trial.suite)) {
  const [, name] = file.split('/');
  assert.ok(assignments.has(name) && file.startsWith('skills/' + name + '/evals/'), file);
  if (!generic) assert.ok(file.endsWith('.acp-evals.mjs'), file);
  const { default: suites } = await import(join(root, file));
  // The full plan preserves declaration order, including cases with generated IDs.
  const scenarios = [suites].flat().flatMap(function cases(suite) {
    for (const { text } of suite.resources ?? [])
      if (text !== undefined) bodies.set(hash('sha256', text), text);

    return suite.scenarios;
  });
  const groups = Map.groupBy(trials, trial => trial.scenario.id);
  assert.equal(groups.size, scenarios.length);
  for (const [index, group] of [...groups.values()].entries()) {
    const scenario = scenarios[index];
    const fixtures = scenario.options.fixtures;
    const literals = typeof fixtures === 'object' ? Object.values(fixtures) : [];
    for (const { text } of literals) if (text !== undefined) bodies.set(hash('sha256', text), text);

    for (const trial of group) {
      const { condition, agent, staged, scores, scenario: request } = trial;
      if (condition !== 'discovery') continue;
      const prompt = request.prompt.trim();
      const matches = pairs.flat().filter(example => example[0] === prompt);
      if (!matches.length) continue;
      assert.equal(trial.prompts.length, 1, prompt);
      const installed = '.agents/skills/' + name + '/SKILL.md';
      assert.ok(
        staged.some(entry => entry.path === installed),
        'Missing ' + installed
      );
      const inputs = {};
      for (const entry of staged) {
        if (entry.kind !== 'file') continue;
        const text = bodies.get(entry.digest);
        assert.notEqual(text, undefined, 'Missing content for ' + entry.path);
        assert.ok(!['notes.md', 'requests.md', 'acceptance.md'].includes(entry.path), entry.path);
        for (const answer of privateAnswers) assert.ok(!text.includes(answer), 'Answer in ' + entry.path);
        inputs[entry.path] = text;
      }
      const observations = [];
      if (id === 'author.trail' && prompt === trail[0][0]) {
        assert.match(inputs['map.txt'] ?? '', /Pine Loop\s*\|\s*closed\s*\|\s*2028-04-12/i);
        observations.push({ action: 'read', path: 'map.txt', turn: 1, outcome: 'succeeded' });
      }
      const declared = scenario.agents.flatMap(target =>
        target.id === agent.id && target.options.reasoning === agent.settings.reasoning ? target.rules : []
      );
      const rules = scores.map(score => declared.find(rule => rule.id === score.id));
      const [, , answer, output = {}, ...mistakes] = matches[0];
      const evidence = {
        condition,
        scenario: request,
        agent,
        originalFiles: inputs,
        activity: { workspace: { observations } }
      };

      // Only the route check should change when a correct answer arrives on the wrong route.
      const states = ['observed', 'ruled_out', 'unknown'];
      const good = {
        ...evidence,
        reply: answer,
        turns: [{ prompt, reply: answer, calls: [] }],
        files: { ...inputs, ...output }
      };
      const grades = await Promise.all(
        states.map(activation => Promise.all(rules.map(rule => evaluate(rule, { ...good, activation }))))
      );
      const [observed, , unknown] = grades;
      const route = unknown.findIndex(result => result.status === 'unverified');
      assert.ok(route >= 0, 'Missing discovery check for ' + prompt);
      const expected = observed[route].status === 'passed';
      const example = matches.find(item => item[1] === expected);
      assert.ok(example, 'Wrong route for ' + prompt);
      for (const [index, activation] of states.entries()) {
        const reference = await evaluate(skillUsed(expected), { condition, activation });
        for (const [i, result] of grades[index].entries()) {
          if (i !== route) assert.ok(['passed', 'reported'].includes(result.status), result.label);
          else {
            // A renamed native score retains its evidence, even when the status alone matches a clone.
            for (const field of ['status', 'actual', 'expected', 'reason'])
              assert.equal(result[field], reference[field], 'Use skillUsed for ' + prompt);
          }
        }
      }
      const misleading = {
        ...good,
        activation: 'unknown',
        calls: [{ kind: 'other', title: 'Loaded skill: ' + name, status: 'completed' }]
      };
      assert.deepEqual(await evaluate(rules[route], misleading), unknown[route], prompt);

      const invalid = [...mistakes, 'Unrelated response.'];
      if (Object.keys(output).length) invalid.push(answer);
      for (const reply of invalid) {
        const bad = {
          ...evidence,
          activation: expected ? 'observed' : 'ruled_out',
          reply,
          turns: [{ prompt, reply, calls: [] }],
          files: inputs
        };
        const results = await Promise.all(rules.map(rule => evaluate(rule, bad)));
        assert.equal(results[route].status, 'passed', prompt);
        assert.ok(
          results.some(result => result.status === 'failed'),
          'Accepted ' + reply
        );
      }
      assignments.get(name).add(example);
    }
  }
}
for (const [name, assigned] of assignments) {
  const prompts = new Set(Array.from(assigned, item => item[0]));
  for (const [prompt] of pairs[0])
    assert.ok(prompts.has(prompt), name + ' needs the verbatim discovery request ' + prompt);
}
for (const pair of pairs) {
  assert.ok(
    [...assignments.values()].some(set => set.size === 2 && pair.every(item => set.has(item))),
    'Missing discovery and bypass for ' + pair[0][0]
  );
}
