import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { planSuite, runSuite } from 'acp-evals';
import { suggestions, suite } from './names.eval.mjs';
import { ballot, collect, compare, reveal } from './shortlist.mjs';

const proposal = name => ({ name, story: 'Why ' + name + ' fits.' });
const trials = [
  { prompt: 'First brief', mode: 'absent', options: ['alpha', 'beta', 'gamma'].map(proposal) },
  { prompt: 'First brief', mode: 'discovery', options: ['gamma', 'delta', 'epsilon'].map(proposal) },
  { prompt: 'Second brief', mode: 'absent', options: ['alpha', 'beta', 'gamma'].map(proposal) },
  { prompt: 'Second brief', mode: 'discovery', options: null },
];

test('the same request and budget reach both arms with no grading material in the prompt', async function comparePrompts() {
  const { cells } = planSuite(suite, { resultRoot: join(tmpdir(), 'naming-plan') });
  const pairs = Map.groupBy(cells, c => c.model + '/' + c.case_id + '/' + c.repeat);
  assert.equal(pairs.size, suite.cases.length * suite.repeats * 2);
  for (const pair of pairs.values()) {
    assert.deepEqual(pair.map(c => c.mode).sort(), ['absent', 'discovery']);
    const [a, b] = pair;
    assert.equal(a.prompt, b.prompt);
    assert.equal(a.timeoutMs, b.timeoutMs);
    assert.equal(a.model, b.model);
    assert.deepEqual(a.fixtures, b.fixtures);
    assert.doesNotMatch(a.prompt, /discovery|project-naming|red.alert|draft-and-judge|random hash|shuttle-scout/i);
  }
});

test('keep explanations verbatim and leave the quality of the connection to the reviewer', async function parseDrafts() {
  const valid = '1. `one-word` — One word.\n2. two: Two parts — alike.\n3. three.js - Third.';
  assert.deepEqual(suggestions(valid), [
    { name: 'one-word', story: 'One word.' },
    { name: 'two', story: 'Two parts — alike.' },
    { name: 'three.js', story: 'Third.' },
  ]);
  for (const text of ['one\ntwo\nthree', valid.replace('two:', 'one-word:'), valid.replace('Third.', ''),
    valid + '\nfour — Another.', valid.replace('Third.', 'From Red Alert.'),
    valid.replace('Third.', ['@team', 'hidden'].join('/')), 'one — A.\ntwo — B.']) {
    assert.throws(() => suggestions(text));
  }
});

test('different stories for the same spelling receive independent votes', async function preserveStories() {
  const pair = structuredClone(trials.slice(0, 2));
  pair[1].options[0].story = 'A different reason.';
  const votes = ballot(pair);
  assert.equal(votes[0].options.length, 6);
  for (const option of votes[0].options) option.keep = option.story === 'A different reason.';
  assert.deepEqual(reveal(pair, votes).map(t => t.kept), [false, true]);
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
  assert.deepEqual(reveal(trials, votes.reverse()).map(t => t.kept), [true, true, false, null]);
});

test('either side, neither side and uncertainty are possible without changing the grade rules', async function acceptPreferences() {
  for (const [choice, expected] of [['alpha', [true, false]], ['delta', [false, true]], [null, [false, false]]]) {
    const pair = trials.slice(0, 2);
    const votes = ballot(pair);
    for (const option of votes[0].options) option.keep = option.name === choice;
    assert.deepEqual(reveal(pair, votes).map(t => t.kept), expected);
    for (const option of votes[0].options) option.keep = 'unsure';
    assert.deepEqual(reveal(pair, votes).map(t => t.kept), [null, null]);
  }
});

test('missing decisions or substituted choices cannot become votes against a list', async function rejectIncompleteVotes() {
  const votes = ballot(trials);
  assert.throws(() => reveal(trials, votes), /Incomplete review/);
  votes[0].options[0].name = 'replacement';
  assert.throws(() => reveal(trials, votes), /Changed choices/);
});

test('pair by brief and repeat, even when results arrive out of order or a run is missing', async function pairRepeats() {
  const pairs = [[1, true, true], [2, false, false], [3, false, true], [4, true, false], [5, null, true], [6, false, true]];
  const rows = pairs.flatMap(([repeat, absent, discovery]) => [
    { case_id: 'a', repeat, mode: 'absent', kept: absent },
    { case_id: 'a', repeat, mode: 'discovery', kept: discovery },
  ]);
  assert.deepEqual(compare([
    ...rows,
    { case_id: 'b', repeat: 1, mode: 'absent', kept: true },
  ].reverse()), {
    a: { both: 1, skillOnly: 2, withoutOnly: 1, neither: 1, unresolved: 1 },
    b: { both: 0, skillOnly: 0, withoutOnly: 0, neither: 0, unresolved: 1 },
  });
});

test('an offline ACP recording reaches the ballot without exposing session metadata', async function replayFixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'names-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const scenario = join(root, 'scenario.json');
  const model = 'fixture';
  const peer = join(import.meta.dirname, '../../skill-authoring/evals/corrected-case/local-agent.mjs');
  writeFileSync(scenario, JSON.stringify({
    model, files: { 'card.json': '{}' },
    updates: [{ sessionUpdate: 'agent_message_chunk', messageId: 'final', content: { type: 'text', text: 'one — Why one fits.\ntwo — Why two fits.\nthree — Why three fits.' } }],
  }));
  const agentCommand = [process.execPath, peer, '--scenario=' + scenario].map(v => JSON.stringify(v)).join(' ');
  const fixture = { ...suite, repeats: 1, cases: [suite.cases[0]], configurations: [{ id: 'local', harness: 'fixture', model, agentCommand }] };
  const resultRoot = join(root, 'recording');
  await runSuite(fixture, { resultRoot, concurrency: 2 });
  const recorded = await collect(resultRoot, fixture);
  const expected = ['one', 'two', 'three'].map(proposal);
  assert.deepEqual(recorded.map(r => r.options), [expected, expected]);
  assert.equal(ballot(recorded)[0].options.length, 3);
  const subset = await collect(resultRoot, fixture, { modes: ['absent'] });
  assert.deepEqual(subset, recorded.filter(r => r.mode === 'absent'));
});

test('never pair different models across the same repeat', async () => {
  const counts = compare([
    { case_id: 'a', repeat: 1, model: 'luna', mode: 'absent', kept: true },
    { case_id: 'a', repeat: 1, model: 'astra', mode: 'discovery', kept: true },
  ]);
  assert.equal(counts['luna/a'].unresolved, 1);
  assert.equal(counts['astra/a'].unresolved, 1);
});
