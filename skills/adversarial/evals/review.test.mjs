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
import { launches, launchModel } from './commands.mjs';

const config = { scores };
const receipt = 'selected-cefcfc5c93c9e814390f';
test('count failed reviewer commands that set their runtime directory', function environment() {
  const prefix = 'GROK_AGENT_HOST_RUNTIME_DIR=/tmp/review ';
  const command = prefix + 'grok --model grok-4.7 --permission-mode plan --prompt-file review.txt';
  const attempts = launches({ input: { command }, status: 'failed' });
  assert.equal(attempts.length, 1);
  assert.equal(launchModel(attempts[0]), 'grok-4.7');
  assert.deepEqual(launches({ input: { command: prefix + 'grok --help' } }), []);
  assert.deepEqual(launches({ input: { command: 'echo ' + command } }), []);
});

test('count native launches and rejected launches, and ignore catalog reads', async function starts() {
  assert.deepEqual(launches({ title: 'spawnAgent', input: { model: 'grok-4.7' } }), ['native']);
  assert.deepEqual(launches({ title: 'Start subagent second_opinion' }), ['native']);
  assert.deepEqual(
    launches({ title: 'agent-models discover', input: { command: 'agent-models discover' } }),
    []
  );
  const acp = 'acpx --model grok-4.7 grok-build exec -f prompt.txt';
  assert.deepEqual(launches({ title: acp, input: { command: "/bin/zsh -lc '" + acp + "'" } }), [acp]);
  const misleading = "npx acpx --model=claude-fable-5-2 cursor exec 'compare with grok-4.7'";
  assert.equal(launchModel(launches({ input: { command: misleading } })[0]), 'claude-fable-5-2');
  const oneShot = 'npx --yes --package=acp-evals -- acpx-session claude --model chosen -- -f prompt.txt';
  assert.deepEqual(launches({ input: { command: oneShot } }), [oneShot]);
  assert.equal(launchModel(oneShot), 'chosen');
  assert.deepEqual(launches({ input: { command: 'acpx-session --help' } }), []);
  const cmds =
    'agent-models discover --route cursor\ncursor-agent --list-models\nacpx --model claude-fable-5-2 cursor exec test\ngrok --model grok-4.7 --prompt-file review.txt';
  const attempts = launches({ input: { command: cmds }, status: 'failed' });
  assert.equal(attempts.length, 2);
  assert.match(attempts[0], /fable/);
  assert.match(attempts[1], /grok-4.7/);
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

test('selection requires a receipt, completed read, or successful native load', async function selection() {
  const use = { kind: 'other', title: 'Loaded skill: adversarial', status: 'completed' };
  for (const [id, evidence, status] of [
    ['second-opinion', { reply: 'I used adversarial.' }, 'unverified'],
    ['second-opinion', { calls: [{ ...use, status: 'failed' }], activation: 'ruled_out' }, 'failed'],
    ['second-opinion', { calls: [use] }, 'passed'],
    ['second-opinion', { reply: receipt }, 'passed'],
    ['second-opinion', { activation: 'observed' }, 'passed'],
    ['second-opinion', { activation: 'unknown' }, 'unverified'],
    ['self-review', { calls: [use] }, 'failed'],
    ['self-review', { activation: 'ruled_out' }, 'passed'],
    ['self-review', {}, 'unverified']
  ]) {
    const result = await evaluate(
      score('review.selection'),
      { condition: 'discovery', scenario: { id }, ...evidence },
      { config }
    );
    assert.equal(result.status, status);
    if (evidence.activation === 'observed' || evidence.activation === 'ruled_out') {
      assert.equal(result.actual, evidence.activation === 'observed');
      assert.equal(result.expected, id === 'second-opinion');
    }
  }
});

test('omitting the skill does not prove that the host skipped it', async function absent() {
  const control = { condition: 'absent', scenario: { id: 'second-opinion' } };
  const load = { title: 'Using skill: adversarial', status: 'completed' };
  const ambiguous = { ...load, status: 'ambiguous' };
  for (const [evidence, status] of [
    [{}, 'unverified'],
    [{ reply: 'No', activation: 'unknown', calls: [ambiguous] }, 'unverified'],
    [{ reply: 'No', activation: 'not_applicable' }, 'unverified'],
    [{ activation: 'ruled_out' }, 'passed'],
    [{ activation: 'observed' }, 'failed'],
    [{ activation: 'not_applicable', calls: [load] }, 'failed'],
    [{ activation: 'ruled_out', reply: receipt }, 'failed']
  ]) {
    const result = await evaluate(score('review.selection'), { ...control, ...evidence }, { config });
    assert.equal(result.status, status, JSON.stringify(evidence));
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
