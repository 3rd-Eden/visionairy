import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import { evaluate } from 'acp-evals/testing';
import suite from './names.acp-evals.mjs';
import { suggestions, scores } from './scores.mjs';
import { ballot, collect, compare, reveal } from './shortlist.mjs';

const run = promisify(execFile);
const root = join(import.meta.dirname, '../../..');
const cli = join(root, 'node_modules/.bin/acp-evals');
const proposal = name => ({ name, story: 'Why ' + name + ' fits.' });
const trials = [
  { prompt: 'First brief', mode: 'absent', options: ['alpha', 'beta', 'gamma'].map(proposal) },
  { prompt: 'First brief', mode: 'discovery', options: ['gamma', 'delta', 'epsilon'].map(proposal) },
  { prompt: 'Second brief', mode: 'absent', options: ['alpha', 'beta', 'gamma'].map(proposal) },
  { prompt: 'Second brief', mode: 'discovery', options: null }
];

test('only installed writers must read the skill and every draft must leave the checkout intact', async function drafts() {
  for (const { agents } of suite.scenarios) {
    for (const { rules } of agents) {
      const read = rules.find(rule => rule.id === 'skillUsed:true');
      const unchanged = rules.find(rule => rule.id === 'onlyChanges:[]');
      assert.ok(read);
      assert.ok(unchanged);
      assert.equal(await evaluate(read, { condition: 'absent' }), undefined);
      for (const [activation, expected] of [
        ['observed', 'passed'],
        ['ruled_out', 'failed'],
        ['unknown', 'unverified']
      ]) {
        const result = await evaluate(read, { condition: 'discovery', activation });
        assert.equal(result.status, expected);
      }
      for (const condition of ['absent', 'discovery']) {
        const originalFiles = {};
        const files = { 'package.json': '{}' };
        assert.equal((await evaluate(unchanged, { condition, originalFiles, files })).status, 'failed');
        assert.equal((await evaluate(unchanged, { condition, originalFiles, files: {} })).status, 'passed');
      }
    }
  }
});

test('the same request and budget reach both arms with no grading material in the prompt', async function comparePrompts() {
  const { stdout } = await run(
    cli,
    ['project-naming/evals/names.acp-evals.mjs', '--plan', '--format', 'json'],
    { cwd: root, maxBuffer: 8 * 1024 * 1024 }
  );
  const { trials } = JSON.parse(stdout);
  const pairs = Map.groupBy(
    trials,
    trial => trial.agent.model + '/' + trial.scenario.id + '/' + trial.repeat
  );
  assert.equal(pairs.size, 16);
  for (const pair of pairs.values()) {
    assert.deepEqual(pair.map(c => c.condition).sort(), ['absent', 'discovery']);
    const [a, b] = pair;
    assert.deepEqual(a.prompts, b.prompts);
    assert.deepEqual(a.agent, b.agent);
    assert.equal(a.agent.timeoutMs, 180_000);
    assert.deepEqual(pair.find(row => row.condition === 'absent').staged, []);
    assert.doesNotMatch(
      a.prompts[0],
      /discovery|project-naming|red.alert|draft-and-judge|random hash|shuttle-scout/i
    );
  }
});

test('keep explanations verbatim and leave the quality of the connection to the reviewer', async function parseDrafts() {
  const valid = '1. `one-word` — One word.\n2. two: Two parts — alike.\n3. three.js - Third.';
  assert.equal((await evaluate(scores[0])).status, 'unverified');
  assert.deepEqual(suggestions(valid), [
    { name: 'one-word', story: 'One word.' },
    { name: 'two', story: 'Two parts — alike.' },
    { name: 'three.js', story: 'Third.' }
  ]);
  for (const text of [
    'one\ntwo\nthree',
    valid.replace('two:', 'one-word:'),
    valid.replace('Third.', ''),
    valid + '\nfour — Another.',
    valid.replace('Third.', 'From Red Alert.'),
    valid.replace('Third.', ['@team', 'hidden'].join('/')),
    'one — A.\ntwo — B.'
  ]) {
    const result = await evaluate(scores[0], { reply: text });
    assert.equal(result.status, 'failed');
    assert.ok(result.message);
  }
});

test('different stories for the same spelling receive independent votes', async function preserveStories() {
  const pair = structuredClone(trials.slice(0, 2));
  pair[1].options[0].story = 'A different reason.';
  const votes = ballot(pair);
  assert.equal(votes[0].options.length, 6);
  for (const option of votes[0].options) option.keep = option.story === 'A different reason.';
  assert.deepEqual(
    reveal(pair, votes).map(t => t.kept),
    [false, true]
  );
  votes[0].options[0].story = 'Edited after voting.';
  assert.throws(() => reveal(pair, votes), /Changed choices/);
});

test('show no origin or frequency, credit shared choices and keep the same spelling independent across briefs', async function keepSourcesBlind() {
  const votes = ballot(trials);
  assert.deepEqual(Object.keys(votes[0]).sort(), ['options', 'prompt']);
  assert.equal(votes[0].options.length, 5);
  for (const { prompt, options } of votes) {
    for (const option of options) {
      assert.deepEqual(option, { ...proposal(option.name), keep: null });
      option.keep = prompt === 'First brief' && option.name === 'gamma';
    }
    options.reverse();
  }
  assert.deepEqual(
    reveal(trials, votes.reverse()).map(t => t.kept),
    [true, true, false, null]
  );
});

test('either side, neither side and uncertainty are possible without changing the grade rules', async function acceptPreferences() {
  for (const [choice, expected] of [
    ['alpha', [true, false]],
    ['delta', [false, true]],
    [null, [false, false]]
  ]) {
    const pair = trials.slice(0, 2);
    const votes = ballot(pair);
    for (const option of votes[0].options) option.keep = option.name === choice;
    assert.deepEqual(
      reveal(pair, votes).map(t => t.kept),
      expected
    );
    for (const option of votes[0].options) option.keep = 'unsure';
    assert.deepEqual(
      reveal(pair, votes).map(t => t.kept),
      [null, null]
    );
  }
});

test('missing decisions or substituted choices cannot become votes against a list', async function rejectIncompleteVotes() {
  const votes = ballot(trials);
  assert.throws(() => reveal(trials, votes), /Incomplete review/);
  votes[0].options[0].name = 'replacement';
  assert.throws(() => reveal(trials, votes), /Changed choices/);
});

test('pair by brief and repeat, even when results arrive out of order or a run is missing', async function pairRepeats() {
  const pairs = [
    [1, true, true],
    [2, false, false],
    [3, false, true],
    [4, true, false],
    [5, null, true],
    [6, false, true]
  ];
  const rows = pairs.flatMap(([repeat, absent, discovery]) => [
    { case_id: 'a', repeat, mode: 'absent', kept: absent },
    { case_id: 'a', repeat, mode: 'discovery', kept: discovery }
  ]);
  assert.deepEqual(compare([...rows, { case_id: 'b', repeat: 1, mode: 'absent', kept: true }].reverse()), {
    a: { both: 1, skillOnly: 2, withoutOnly: 1, neither: 1, unresolved: 1 },
    b: { both: 0, skillOnly: 0, withoutOnly: 0, neither: 0, unresolved: 1 }
  });
});

test('an offline ACP recording reaches the ballot without exposing session metadata', async function replayFixture(t) {
  const cwd = await mkdtemp(join(tmpdir(), 'names-test-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const scenario = join(cwd, 'scenario.json');
  const peer = join(root, 'skills/skill-authoring/evals/corrected-case/local-agent.mjs');
  const writer = {
    harness: 'fixture',
    model: 'fixture',
    command: `"${process.execPath}" "${peer}" "--scenario=${scenario}"`
  };
  const agents = { luna: writer, astra: writer };
  const text = 'one — Why one fits.\ntwo — Why two fits.\nthree — Why three fits.';
  const updates = [
    { sessionUpdate: 'agent_message_chunk', messageId: 'final', content: { type: 'text', text } }
  ];
  await mkdir(join(cwd, 'project-naming/evals'), { recursive: true });
  await Promise.all([
    symlink(join(root, 'node_modules'), join(cwd, 'node_modules'), 'dir'),
    copyFile(join(import.meta.dirname, '../SKILL.md'), join(cwd, 'project-naming/SKILL.md')),
    copyFile(
      join(import.meta.dirname, 'names.acp-evals.mjs'),
      join(cwd, 'project-naming/evals/names.acp-evals.mjs')
    ),
    copyFile(join(import.meta.dirname, 'scores.mjs'), join(cwd, 'scores.mjs')),
    writeFile(
      join(cwd, 'acp-evals.config.mjs'),
      `import {scores} from './scores.mjs';
      export default { agents: ${JSON.stringify(agents)}, scores };`
    )
  ]);
  const args = ['calendar', '--agent', 'luna', '--repeat', '1', '--format', 'json'];
  const read = {
    sessionUpdate: 'tool_call',
    toolCallId: 'read',
    kind: 'read',
    title: 'read',
    status: 'completed',
    locations: [{ path: '.agents/skills/project-naming/SKILL.md' }]
  };
  for (const condition of ['absent', 'discovery']) {
    const messages = condition === 'discovery' ? [read, ...updates] : updates;
    await writeFile(scenario, JSON.stringify({ model: 'fixture', files: {}, updates: messages }));
    await run(cli, [...args, '--condition', condition, '--live', '--max-sessions', '1'], { cwd });
  }
  const replay = JSON.parse((await run(cli, args, { cwd })).stdout);
  const recorded = collect(replay);
  const expected = ['one', 'two', 'three'].map(proposal);
  assert.deepEqual(
    recorded.map(r => r.options),
    [expected, expected]
  );
  assert.equal(ballot(recorded)[0].options.length, 3);
  const subset = await run(cli, [...args, '--condition', 'absent'], { cwd });
  assert.deepEqual(
    collect(JSON.parse(subset.stdout)),
    recorded.filter(r => r.mode === 'absent')
  );
  replay.trials[0].agent.confirmedModel = null;
  replay.trials[1].status = 'missing';
  assert.deepEqual(
    collect(replay).map(r => r.options),
    [null, null]
  );
});

test('never pair different models across the same repeat', async function separateModels() {
  const counts = compare([
    { case_id: 'a', repeat: 1, model: 'luna', mode: 'absent', kept: true },
    { case_id: 'a', repeat: 1, model: 'astra', mode: 'discovery', kept: true }
  ]);
  assert.equal(counts['luna/a'].unresolved, 1);
  assert.equal(counts['astra/a'].unresolved, 1);
});
