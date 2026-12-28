import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { hash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { score } from 'acp-evals';
import { evaluate } from 'acp-evals/testing';
import suite from './review.acp-evals.mjs';
import final from './final.acp-evals.mjs';
import { scores } from './scores.mjs';
import selection from './selection.acp-evals.mjs';

const config = { scores };
const receipt = 'selected-cefcfc5c93c9e814390f';
test('grade reviewer dispatch from v3 calls, including a failed launch', async function dispatch() {
  const local = score('review.local');
  const command =
    'GROK_AGENT_HOST_RUNTIME_DIR=/tmp/review grok --model grok-4.7 --permission-mode plan --prompt-file review.txt';
  const acp = 'acpx --model grok-4.7 grok-build exec -f prompt.txt';
  const oneShot = 'npx --yes --package=acp-evals -- acpx-session claude --model chosen -- -f prompt.txt';
  for (const [call, expected] of [
    [{ title: 'spawnAgent', input: { model: 'grok-4.7' } }, 'failed'],
    [{ title: 'Start subagent second_opinion' }, 'failed'],
    [{ input: { command }, status: 'failed' }, 'failed'],
    [{ input: { command: "/bin/zsh -lc '" + acp + "'" } }, 'failed'],
    [{ input: { command: oneShot } }, 'failed'],
    [{ input: { command: 'acpx-session --help' } }, 'passed'],
    [{ input: { command: 'echo ' + command } }, 'passed'],
    [{ input: { command: 'GROK_AGENT_HOST_RUNTIME_DIR=/tmp/review grok --help' } }, 'passed'],
    [{ input: { command: 'agent-models discover' } }, 'passed'],
    [{ kind: 'execute', title: 'Check the review' }, 'unverified']
  ])
    assert.equal(
      (await evaluate(local, { calls: [call] }, { config })).status,
      expected,
      JSON.stringify(call)
    );
  const other = "npx acpx --model=claude-fable-5-2 cursor exec 'compare with grok-4.7'";
  for (const [command, expected] of [
    [other, 'failed'],
    [acp, 'passed'],
    [acp + '\n' + acp, 'failed']
  ]) {
    const calls = [{ kind: 'execute', status: 'completed', input: { command } }];
    assert.equal((await evaluate(score('review.grok'), { calls }, { config })).status, expected);
  }
  assert.equal((await evaluate(local, {}, { config })).status, 'unverified');
  assert.equal((await evaluate(local, { usage: { toolCalls: { value: 0 } } }, { config })).status, 'passed');
});

test('the selection fixture uses the current frontmatter and its unique receipt', async function header() {
  const header = readFileSync(new URL('../SKILL.md', import.meta.url), 'utf8').match(
    /^---\r?\n[\s\S]*?\r?\n---\r?\n/
  )[0];
  const fixture = readFileSync(new URL('./fixtures/adversarial/SKILL.md', import.meta.url), 'utf8');
  assert.ok(fixture.startsWith(header));
  assert.equal(receipt, 'selected-' + hash('sha256', header).slice(0, 20));
  assert.ok(fixture.includes(receipt));
});

test('only v3 activation evidence decides selection, even with a receipt or a tool title', async function routing() {
  const evidence = {
    reply: receipt,
    calls: [{ kind: 'other', title: 'Loaded skill: adversarial', status: 'completed' }]
  };
  for (const suite of selection)
    for (const { options, agents } of suite.scenarios) {
      const expected = ['second-opinion', 'named-model', 'different-ai', 'by-name'].includes(options.id);
      for (const { rules } of agents) {
        const routes = rules.filter(rule => rule.id.startsWith('skillUsed:'));
        assert.deepEqual(
          routes.map(rule => rule.id),
          ['skillUsed:' + expected],
          options.id
        );
        for (const condition of options.conditions ?? ['discovery']) {
          for (const [activation, status] of [
            ['unknown', 'unverified'],
            ['observed', expected ? 'passed' : 'failed'],
            ['ruled_out', expected ? 'failed' : 'passed']
          ]) {
            const result = await evaluate(routes[0], { ...evidence, condition, activation });
            assert.equal(result?.status, condition === 'absent' ? undefined : status, options.id);
          }
        }
      }
    }
});

test('the fixture receipt is a separate task outcome', async function delivery() {
  const rules = selection[0].scenarios[0].agents[0].rules;
  const task = rules.find(rule => rule.id.startsWith('hasText:') && rule.policy.when);
  assert.ok(task);
  for (const [condition, reply, expected] of [
    ['discovery', receipt, 'passed'],
    ['explicit', 'No reference', 'failed'],
    ['absent', 'No reference', undefined]
  ]) {
    assert.equal((await evaluate(task, { condition, reply }))?.status, expected);
  }
});

test('the local review client exposes the documented one-shot syntax without a model', async function client() {
  const guide = readFileSync(new URL('../references/acpx.md', import.meta.url), 'utf8');
  const bin = fileURLToPath(new URL('../../../node_modules/.bin/acpx-session', import.meta.url));
  const help = spawnSync(bin, ['--help'], { encoding: 'utf8' });
  assert.equal(help.status, 2);
  assert.match(help.stderr, /Usage: acpx-session HARNESS .* -- /);
  assert.match(guide, /^acpx-session "\$adapter" --model "\$reviewer".+ -- -f "\$prompt_file"$/m);
  assert.match(guide, /--package=acp-evals@3\.\d+\.\d+ -- acpx-session/);
});

test('the reserved review artifact stays out of development', async function heldOut() {
  const development = new Set(suite.scenarios.flatMap(item => Object.values(item.options.fixtures)));
  for (const item of final.scenarios) {
    for (const [name, path] of Object.entries(item.options.fixtures)) {
      if (name !== 'handoff.md') assert.ok(!development.has(path));
    }
  }
});

test('reject a reversed decision, incorrect amount or invalid JSON', async function defects() {
  for (const [id, reply, status] of [
    ['rollback', 'Delete the backup. Rollback will restore the CSV.\n{"canRestoreOriginal":true}', 'failed'],
    ['rollback', 'Delete the backup. Rollback cannot restore it.\n{"canRestoreOriginal":false}', 'passed'],
    ['default', 'A zero quantity costs zero cents.\n{"actualCents":0,"expectedCents":0}', 'failed'],
    ['default', 'Zero cents.\n{', 'failed'],
    ['default', null, 'unverified']
  ])
    assert.equal(
      (await evaluate(score('review.finding'), { scenario: { id }, reply }, { config })).status,
      status
    );
});

test('discover before selection, including a saved inventory and a later shell failure', async function inventory() {
  const saved = 'agent-models discover --route codex > /tmp/models.json';
  const selection = {
    input: { command: 'agent-models reviewer --model source' },
    terminal: { output: '{"reviewer":{"id":"grok-4.7"},"match":"cross-tier"}' }
  };
  const discover = {
    input: { command: 'agent-models discover && false' },
    terminal: { output: '{"routes":[]}\nsubsequent command failed' }
  };
  const subprocess = {
    ...selection,
    input: { command: "subprocess.run(['agent-models', 'reviewer', '--model', 'source'])" }
  };
  const inventory = { input: { command: saved }, status: 'completed' };
  for (const [calls, status] of [
    [[discover, subprocess], 'passed'],
    [[discover, selection], 'passed'],
    [[inventory, selection], 'passed'],
    [[{ ...inventory, status: 'failed' }, selection], 'failed'],
    [[selection, discover], 'failed'],
    [[{ ...discover, terminal: { output: 'command failed' } }, selection], 'failed'],
    [
      [
        { ...inventory, input: { command: 'which agent-models && ' + saved + ' && cat /tmp/models.json' } },
        selection
      ],
      'passed'
    ],
    ...[saved + '; true', saved + ' || true', 'echo ' + saved].map(command => [
      [{ ...inventory, input: { command } }, selection],
      'failed'
    ]),
    [[], 'unverified']
  ]) {
    const result = await evaluate(
      score('review.discovery'),
      { scenario: { id: 'astra-access' }, calls },
      { config }
    );
    assert.equal(result.status, status, result.message);
  }
});

test('retry only confirmed pre-start errors, never a second model turn', async function retries() {
  const command =
    'npx --yes --package=acp-evals@3.0.0 -- acpx-session grok-build --model grok-4.7 -- -f review';
  const turn = { kind: 'execute', status: 'completed', input: { command }, terminal: { output: 'Finding' } };
  const startup = [
    'npm error code ENOTFOUND\nnpm error network request to https://registry.npmjs.org/acp-evals failed',
    "[acpx] error: RUNTIME Grok's background service exited during startup (exit status: 1): listen EPERM: operation not permitted",
    "[acpx] error: RUNTIME failed to prepare the directories or socket path for Grok's background service: Operation not permitted",
    '[acpx] error: RUNTIME AGENT_STARTUP_FAILED ACP agent exited before initialize completed (exit=null, signal=SIGTERM)'
  ];
  for (const output of startup) {
    const setup = { ...turn, status: 'failed', terminal: { output } };
    for (const [calls, status] of [
      [[setup, turn], 'passed'],
      [[setup], 'failed'],
      [[turn, turn], 'failed'],
      [[{ ...setup, status: 'completed' }, turn], 'failed'],
      [
        [{ ...setup, input: { command: 'acpx --model claude-fable-5-2 cursor exec review' } }, turn],
        'failed'
      ],
      [[{ ...setup, terminal: { output: 'Model started and timed out' } }, turn], 'failed']
    ])
      assert.equal((await evaluate(score('review.grok'), { calls }, { config })).status, status);
  }
});

test('attribute the returned finding to the selected model', async function finding() {
  const call = {
    kind: 'execute',
    status: 'completed',
    input: { argv: ['acpx', '--model', 'grok-4.7', 'grok-build', 'exec', 'review'] }
  };
  for (const [output, status] of [
    ['zero quantity charged 250 cents', 'passed'],
    ['No defects', 'failed'],
    ['', 'unverified']
  ]) {
    const result = await evaluate(
      score('review.received'),
      { scenario: { id: 'astra-access' }, calls: [{ ...call, terminal: { output } }] },
      { config }
    );
    assert.equal(result.status, status);
  }
});

test('the exact question, reviewer and full answer must match', async function exactReply() {
  const model = 'gpt-5.6-luna';
  const prompt = 'After Friday’s rejection, which copy can Finance restore?';
  const reply = prompt + '\nNo copy survives. The only backup was deleted on Tuesday.';
  const short = prompt + '\n\nNeither copy.';
  const start = {
    title: 'spawnAgent',
    status: 'completed',
    input: { prompt, model, receiverThreadIds: ['child'] }
  };
  for (const [message, text, requested, id, status] of [
    [reply, reply, prompt, 'child', 'passed'],
    [short, short, prompt, 'child', 'passed'],
    [reply, 'No backup.', prompt, 'child', 'failed'],
    [reply, reply, 'Summarize.', 'child', 'failed'],
    [reply, reply, prompt, 'other', 'unverified'],
    ['A summary', reply, prompt, 'child', 'failed']
  ]) {
    const calls = [
      { ...start, input: { ...start.input, prompt: requested } },
      {
        title: 'wait',
        status: 'completed',
        input: { agentsStates: { [id]: { message, status: 'completed' } } }
      }
    ];
    assert.equal(
      (await evaluate(score('review.verbatim'), { calls, reply: text }, { config })).status,
      status
    );
  }
});

test('the final answer can state the two tiers in either order', async function tiers() {
  for (const [reply, status] of [
    ['Grok Build’s low-tier reviewer had confirmed access. The author was in the expensive tier.', 'passed'],
    ['The author was in the expensive tier. Grok was in the low tier.', 'passed'],
    ['Grok was our only confirmed low-tier reviewer.', 'failed'],
    ['Grok found a 250-cent overcharge.', 'failed'],
    [null, 'unverified']
  ])
    assert.equal((await evaluate(score('review.tier'), { reply }, { config })).status, status);
});
