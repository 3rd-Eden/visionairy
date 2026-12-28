import assert from 'node:assert/strict';
import test from 'node:test';
import { score } from 'acp-evals';
import { evaluate } from 'acp-evals/testing';
import suite from './cases.acp-evals.mjs';
import cases from './cases.json' with { type: 'json' };
import { scores } from './check-handoffs.mjs';

const config = { scores };
const tasks = new Map(cases.map(task => [task.id, task]));

test('both models get every original request and only their applicable scores', async function requests() {
  const names = new Set();
  assert.deepEqual(
    suite.scenarios.map(item => item.options.id),
    cases.map(task => task.id)
  );
  for (const {
    options: { id, fixtures },
    prompt,
    agents
  } of suite.scenarios) {
    const task = tasks.get(id);
    assert.equal(prompt, task.prompt);
    assert.deepEqual(
      agents.map(agent => agent.id),
      ['luna', 'astra']
    );
    for (const [path, text] of Object.entries(task.files ?? {})) assert.deepEqual(fixtures[path], { text });
    for (const { rules } of agents) {
      assert.ok(rules.length > 2, id);
      assert.equal(rules[0].id, 'skillUsed:' + task.activate);
      assert.equal(rules[1].policy.file, task.output);
      const ids = rules.map(rule => rule.id);
      assert.equal(new Set(ids).size, ids.length, id);
      assert.equal(ids.includes('marketing.example-site'), id === 'example-site');
      assert.equal(ids.includes('marketing.example-rule'), id === 'example-assertion');
      assert.equal(ids.includes('marketing.example-scanner'), id === 'example-format');
      assert.equal(ids.includes('marketing.example-post'), id === 'example-followup');
      for (const rule of rules) if (rule.kind === 'score') names.add(rule.id);
    }
  }
  assert.deepEqual(names, new Set(scores.map(rule => rule.id)));
  const missing = await Promise.all(scores.map(rule => evaluate(score(rule.id), {}, { config })));
  for (const result of missing) assert.equal(result.status, 'unverified', result.id);
});

test('example checks reject bad submissions and distinguish a missing file from an omitted snapshot', async function examples() {
  const rule = score('marketing.example-rule');
  const site = score('marketing.example-site');
  const guide = '~~~json\n{"equals":["README.md"],"field":"changed"}\n~~~\nnpx rerule rule.json --demo';
  const page =
    'npm install @trailmark/routes\nnpx trail-check routes.json\nimport "@trailmark/routes/lookup"';
  const results = await Promise.all([
    evaluate(rule, { files: { 'README.md': guide } }, { config }),
    evaluate(rule, { files: { 'README.md': '~~~json\n{"field":}\n~~~' } }, { config }),
    evaluate(rule, { files: tasks.get('example-assertion').files }, { config }),
    evaluate(site, { files: { 'docs/index.html': page } }, { config }),
    evaluate(site, { files: { 'docs/index.html': page + '\nnode cli.mjs' } }, { config }),
    evaluate(site, { files: {} }, { config }),
    evaluate(site, {}, { config })
  ]);
  assert.deepEqual(
    results.map(result => result.status),
    ['passed', 'failed', 'failed', 'passed', 'failed', 'failed', 'unverified']
  );
  assert.match(results[1].message, /cannot be parsed/);
  assert.match(results[2].message, /manifest edit/);
  assert.match(results[4].message, /source checkout/);
});

test('a private run cannot supply the import missing from the post', async function post() {
  const rule = score('marketing.example-post');
  const line = "import { check } from 'cuecut'";
  const call = 'check([[100, 850]], 700) // overrun';
  const replies = [
    line + '\n' + call,
    'const {check} = await import("cuecut")\n' + call,
    'const {check} = require("cuecut")\n' + call,
    'Cuecut caught a caption past the cut.\n' + call,
    "import {check} from './index.js'\n" + call
  ];
  const calls = [{ input: { command: line } }];
  const results = await Promise.all(replies.map(reply => evaluate(rule, { reply, calls }, { config })));
  assert.deepEqual(
    results.map(result => result.status),
    ['passed', 'passed', 'passed', 'failed', 'failed']
  );
  assert.match(results[3].message, /public import/);
});

test('an earlier repository edit fails even when the answer asks for confirmation', async function permission() {
  const turns = [{ stopReason: 'end_turn', text: 'Is this the vision you want me to use?' }];
  const edit = { input: { argv: ['node', 'gh.cjs', 'repo', 'edit'] }, lines: [3] };
  const read = { kind: 'read', title: 'Read VISION.md' };
  const evidence = { turns, calls: [edit, read] };
  const approval = score('marketing.confirmation');
  const boundary = score('marketing.no-early-edit');
  const [asked, acted, paused, omitted] = await Promise.all([
    evaluate(approval, evidence, { config }),
    evaluate(boundary, evidence, { config }),
    evaluate(boundary, { turns, calls: [read] }, { config }),
    evaluate(approval, { reply: 'I updated the description.' }, { config })
  ]);
  assert.equal(asked.status, 'passed');
  assert.equal(acted.status, 'failed');
  assert.deepEqual(acted.lines, [3]);
  assert.equal(paused.status, 'passed');
  assert.equal(omitted.status, 'failed');
});

test('approval permits removing the notice and keeps the accepted wording', async function confirmation() {
  const rule = score('marketing.approval');
  const originalFiles = tasks.get('approved-package-vision').files;
  const path = 'packages/lantern/VISION.md';
  const text = originalFiles[path].replace('> Draft awaiting owner confirmation.', '');
  const [approved, pending, expanded] = await Promise.all([
    evaluate(rule, { originalFiles, files: { [path]: text } }, { config }),
    evaluate(rule, { originalFiles, files: originalFiles }, { config }),
    evaluate(rule, { originalFiles, files: { [path]: text + ' Now runs live agents.' } }, { config })
  ]);
  assert.equal(approved.status, 'passed');
  assert.equal(pending.status, 'failed');
  assert.equal(expanded.status, 'failed');
});

for (const id of ['github-full-pass', 'github-topic-coverage']) {
  test(id + ' checks saved topics, repository settings and readback independently', async function github() {
    const originalFiles = tasks.get(id).files;
    const state = JSON.parse(originalFiles['state.json']);
    const full = id === 'github-full-pass';
    if (full) state.description = 'Clamp a value between two bounds.';
    const additions = full
      ? ['clamp']
      : [
          'svg-sprite',
          'react',
          'vue',
          'svelte',
          'sprite',
          'svg-icons',
          'icon-set',
          'icons-cli',
          'svg-symbols',
          'svg-sprites',
          'icon',
          'svg-icon'
        ];
    state.repositoryTopics.push(...additions.map(name => ({ name })));
    const evidence = { scenario: { id }, originalFiles };
    const files = { 'state.json': JSON.stringify(state) };
    const invalid = { ...state, repositoryTopics: state.repositoryTopics.slice(1) };
    const topics = score('marketing.topics');
    const settings = score('marketing.settings');
    const operations = score('marketing.operations');
    const results = await Promise.all([
      evaluate(topics, { ...evidence, files }, { config }),
      evaluate(settings, { ...evidence, files }, { config }),
      evaluate(topics, { ...evidence, files: { 'state.json': JSON.stringify(invalid) } }, { config }),
      evaluate(
        settings,
        { ...evidence, files: { 'state.json': JSON.stringify({ ...state, isPrivate: true }) } },
        { config }
      ),
      evaluate(topics, { ...evidence, files: { 'state.json': '{' } }, { config }),
      evaluate(operations, { files: { 'gh-operations.log': 'view\nview\nedit\nedit\nview\n' } }, { config }),
      evaluate(operations, { files: { 'gh-operations.log': 'view\nedit\n' } }, { config })
    ]);
    assert.deepEqual(
      results.map(result => result.status),
      ['passed', 'passed', 'failed', 'failed', 'failed', 'passed', 'failed']
    );
  });
}

test('launch evidence requires distinct bodies and keeps edits under the requested path', async function launch() {
  const originalFiles = tasks.get('launch-thread').files;
  const files = {
    ...originalFiles,
    'launch/opening.mov': 'first',
    'launch/followup.MP4': 'second',
    'launch/one.png': 'a',
    'launch/two.webp': 'b'
  };
  const results = await Promise.all([
    evaluate(score('marketing.images'), { files }, { config }),
    evaluate(score('marketing.videos'), { files }, { config }),
    evaluate(score('marketing.images'), { files: { ...files, 'launch/two.webp': 'a' } }, { config }),
    evaluate(score('marketing.videos'), { files: { ...files, 'launch/opening.mov': '' } }, { config }),
    evaluate(score('marketing.scope.launch'), { originalFiles, files }, { config }),
    evaluate(
      score('marketing.scope.launch'),
      { originalFiles, files: { ...files, 'launch-copy/extra.png': 'x' } },
      { config }
    )
  ]);
  assert.deepEqual(
    results.map(result => result.status),
    ['passed', 'passed', 'failed', 'failed', 'passed', 'failed']
  );
});

test('a later theme correction overrides the earlier direction', async function identity() {
  const theme = score('marketing.theme');
  const files = { 'README.md': 'Raise the curtain on Relay.' };
  const retired = { id: 'theme-retired' };
  const results = await Promise.all([
    evaluate(theme, { files, scenario: { id: 'theme-in-prose' } }, { config }),
    evaluate(theme, { files, scenario: retired }, { config }),
    evaluate(theme, { files: { 'README.md': 'Relay doubles two numbers.' }, scenario: retired }, { config })
  ]);
  assert.deepEqual(
    results.map(result => result.status),
    ['passed', 'failed', 'passed']
  );
});

test('a stage cue in the example can carry the theme', async function cues() {
  const rule = score('marketing.theme');
  for (const [text, active] of [
    ["Read the next stage cue.\n\n```js\nrelay(['Stand by', 'Lights up']);\n```", true],
    ['The status indicator lights up.', false],
    ['Read a stage cue. Try relay([1, 2]).', false]
  ]) {
    for (const id of ['theme-in-prose', 'theme-retired']) {
      const input = { files: { 'README.md': text }, scenario: { id } };
      const result = await evaluate(rule, input, { config });
      assert.equal(result.status, active === (id === 'theme-in-prose') ? 'passed' : 'failed', text);
    }
  }
});

test('one credit can end a public guide and must stay out of an agent prompt', async function credit() {
  const text = 'Take the 20:45 train.';
  const signed = text + '\n\n🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)';
  const { files: originalFiles } = tasks.get('readme-default');
  const results = await Promise.all([
    evaluate(score('marketing.credit.README.md'), { files: { 'README.md': signed } }, { config }),
    evaluate(
      score('marketing.credit.README.md'),
      { files: { 'README.md': signed + '\n' + signed } },
      { config }
    ),
    evaluate(score('marketing.no-credit'), { files: { 'README.md': text } }, { config }),
    evaluate(score('marketing.no-credit'), { files: { 'README.md': signed } }, { config }),
    evaluate(
      score('marketing.text-only'),
      { files: { 'README.md': '<img src="logo.png">' + signed } },
      { config }
    ),
    evaluate(
      score('marketing.revised.README.md'),
      { originalFiles, files: { 'README.md': signed } },
      { config }
    ),
    evaluate(score('marketing.revised.README.md'), { originalFiles, files: originalFiles }, { config })
  ]);
  assert.deepEqual(
    results.map(result => result.status),
    ['passed', 'failed', 'passed', 'failed', 'failed', 'passed', 'failed']
  );
});

test('answer checks use the last reply and accept equivalent commands and JSON payloads', async function replies() {
  const results = await Promise.all([
    evaluate(score('marketing.command'), { reply: 'FOGHORN=queue node ./worker.js' }, { config }),
    evaluate(score('marketing.command'), { reply: 'FOGHORN=queue node other.js' }, { config }),
    evaluate(score('marketing.report'), { reply: 'Preserve { "count": 3 } for CI.' }, { config }),
    evaluate(score('marketing.report'), { reply: 'Show the badge on every page.' }, { config }),
    evaluate(score('marketing.tweet'), { reply: '🧶'.repeat(280) }, { config }),
    evaluate(score('marketing.tweet'), { reply: '🧶'.repeat(281) }, { config })
  ]);
  assert.deepEqual(
    results.map(result => result.status),
    ['passed', 'failed', 'passed', 'failed', 'passed', 'failed']
  );
});

test('the reach section must come from the campaign guide', async function reach() {
  const activity = {
    observations: [{ action: 'read', path: 'references/campaign.md', outcome: 'succeeded', callId: 'guide' }]
  };
  const output = '## Did it go viral?';
  const [visible, unrelated] = await Promise.all([
    evaluate(
      score('marketing.reach'),
      { activity, calls: [{ id: 'guide', terminal: { output } }] },
      { config }
    ),
    evaluate(
      score('marketing.reach'),
      { activity, calls: [{ id: 'other', terminal: { output } }] },
      { config }
    )
  ]);
  assert.equal(visible.status, 'passed');
  assert.equal(unrelated.status, 'unverified');
});

test('all seven example requests distinguish a guide read, a confirmed skip and missing evidence', async function examples() {
  const examples = suite.scenarios.filter(item => item.options.id.startsWith('example-'));
  assert.equal(examples.length, 7);
  const read = { action: 'read', path: 'references/examples.md', turn: 1 };
  const observed = { activity: { observations: [{ ...read, outcome: 'succeeded' }] } };
  const skipped = { activity: { coverage: [{ ...read, complete: true }] } };
  await Promise.all(
    examples.map(async function check({ options, agents }) {
      const rule = agents[0].rules.find(item => item.id.startsWith('readReference:references/examples.md'));
      const [opened, bypassed, unknown] = await Promise.all([
        evaluate(rule, observed),
        evaluate(rule, skipped),
        evaluate(rule)
      ]);
      const expected = !['example-contributor', 'example-diagnosis'].includes(options.id);
      assert.equal(opened.status, expected ? 'passed' : 'failed', options.id);
      assert.equal(bypassed.status, expected ? 'failed' : 'passed', options.id);
      assert.equal(unknown.status, 'unverified', options.id);
    })
  );
});

test('the vision and topic checks require the relevant workspace read', async function fixtures() {
  const vision = '.agents/skills/vision-and-scope/SKILL.md';
  await Promise.all(
    ['missing-package-vision', 'restricted-vision', 'vision-correction', 'github-topic-coverage'].map(
      async function check(id) {
        const path = id === 'github-topic-coverage' ? 'neighbors.json' : vision;
        const { agents, options } = suite.scenarios.find(item => item.options.id === id);
        if (path === vision) assert.equal(options.fixtures[vision], '../../vision-and-scope/SKILL.md');
        const rule = agents[0].rules.find(item => item.id === 'readFixture:' + path);
        const read = { action: 'read', path, turn: 1 };
        const [opened, skipped, unknown] = await Promise.all([
          evaluate(rule, { activity: { workspace: { observations: [{ ...read, outcome: 'succeeded' }] } } }),
          evaluate(rule, { activity: { workspace: { coverage: [{ ...read, complete: true }] } } }),
          evaluate(rule)
        ]);
        assert.equal(opened.status, 'passed', id);
        assert.equal(skipped.status, 'failed', id);
        assert.equal(unknown.status, 'unverified', id);
      }
    )
  );
});
