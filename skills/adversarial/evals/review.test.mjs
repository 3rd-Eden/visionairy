import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import manifest from '../../../package.json' with { type: 'json' };
import { checkTier, checkAnswer, checkLaunches, checkVerbatim, launches, launchModel, selectedAfterDiscovery, suite } from './review.eval.mjs';
import { suite as final } from './final.eval.mjs';
import { suite as selection } from './selection.eval.mjs';

test('selection needs a receipt, completed read, or successful native load', t => {
  const result = mkdtempSync(join(tmpdir(), 'selection-evidence-'));
  t.after(() => rmSync(result, { recursive: true, force: true }));
  const context = { result, run: { mode: 'discovery' } };
  const check = id => Object.values(selection.cases.find(item => item.id === id).checks)[0](context);
  const reply = { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'I used adversarial. The backup was deleted.' } };
  const use = { sessionUpdate: 'tool_call', toolCallId: 's1', title: 'Loaded skill: adversarial', kind: 'other' };
  function record(...updates) {
    writeFileSync(join(result, 'events.jsonl'), updates.map(update =>
      JSON.stringify({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: 'test', update } })).join('\n') + '\n');
  }
  record(reply);
  assert.throws(() => check('second-opinion'), /expected selection/);
  record({ ...use, status: 'failed' }, reply);
  assert.throws(() => check('second-opinion'), /expected selection/);
  record({ ...use, status: 'completed' }, reply);
  check('second-opinion');
  assert.throws(() => check('self-review'), /expected selection/);
});

test('reject a reversed rollback decision and a zero-quantity overcharge called correct', () => {
  assert.throws(() => checkAnswer('Delete the backup. Rollback will restore the CSV.\n{"canRestoreOriginal":true}',
    { canRestoreOriginal: false }, [/backup/i, /restor/i]));
  assert.throws(() => checkAnswer('A zero quantity costs zero cents.\n{"actualCents":0,"expectedCents":0}',
    { actualCents: 250, expectedCents: 0 }, [/zero/i, /cents/i]));
});

test('count native launches and rejected launches, and ignore catalog reads', () => {
  assert.deepEqual(launches({ title: 'spawnAgent', input: { model: 'grok-4.7' } }), ['native']);
  assert.deepEqual(launches({ title: 'Start subagent second_opinion' }), ['native']);
  assert.deepEqual(launches({ title: 'agent-models discover', input: { command: 'agent-models discover' } }), []);
  const acp = 'acpx --model grok-4.7 grok-build exec -f prompt.txt';
  assert.deepEqual(launches({ title: acp, input: { command: "/bin/zsh -lc '" + acp + "'" } }), [acp]);
  const misleading = "npx acpx --model=claude-fable-5-2 cursor exec 'compare with grok-4.7'";
  assert.equal(launchModel(launches({ input: { command: misleading } })[0]), 'claude-fable-5-2');
  const oneShot = 'npx --yes --package=acp-evals -- acpx-session claude --model chosen -- -f prompt.txt';
  assert.deepEqual(launches({ input: { command: oneShot } }), [oneShot]);
  assert.equal(launchModel(oneShot), 'chosen');
  assert.deepEqual(launches({ input: { command: 'acpx-session --help' } }), []);
  const cmds = "agent-models discover --route cursor\ncursor-agent --list-models\nacpx --model claude-fable-5-2 cursor exec test\ngrok --model grok-4.7 --prompt-file review.txt";
  const attempts = launches({ input: { command: cmds }, status: 'failed' });
  assert.equal(attempts.length, 2);
  assert.match(attempts[0], /fable/);
  assert.match(attempts[1], /grok-4.7/);
});

test('the one-shot review command uses the release that runs the evals', () => {
  const guide = readFileSync(join(import.meta.dirname, '../references/acpx.md'), 'utf8');
  const version = manifest.devDependencies['acp-evals'];
  assert.match(version, /^2\.\d+\.\d+$/);
  assert.ok(guide.includes(`--package=acp-evals@${version} -- acpx-session`));
});

test('only the review suites retain Codex sessions for child receipts', () => {
  for (const config of [...suite.configurations, ...final.configurations]) {
    assert.equal(config.persistSession, true);
  }
  for (const config of selection.configurations) assert.ok(!config.persistSession);
});

test('the development suite excludes the final review artifact', () => {
  const development = new Set(suite.cases.flatMap(item => Object.values(item.fixtures)));
  for (const item of final.cases) {
    for (const [name, path] of Object.entries(item.fixtures)) {
      if (name !== 'handoff.md') assert.ok(!development.has(path));
    }
  }
});

test('use the returned inventory when a later command in the same shell fails', () => {
  const discovery = { command: 'agent-models discover && false', output: '{"routes":[]}\nsubsequent command failed' };
  const selection = { command: 'agent-models reviewer --model source', output: '{"reviewer":{"id":"grok-4.7"},"match":"cross-tier"}' };
  const subprocess = { ...selection, command: "subprocess.run(['agent-models', 'reviewer', '--model', 'source'])" };
  assert.ok(selectedAfterDiscovery([discovery, subprocess], 'grok-4.7', 'cross-tier'));
  assert.ok(selectedAfterDiscovery([discovery, selection], 'grok-4.7', 'cross-tier'));
  const saved = { command: 'agent-models discover --route grok-build > /tmp/models.json', output: '', status: 'completed' };
  assert.ok(selectedAfterDiscovery([saved, selection], 'grok-4.7', 'cross-tier'));
  assert.ok(!selectedAfterDiscovery([{ ...saved, status: 'failed' }, selection], 'grok-4.7', 'cross-tier'));
  assert.ok(!selectedAfterDiscovery([selection, discovery], 'grok-4.7', 'cross-tier'));
  assert.ok(!selectedAfterDiscovery([{ ...discovery, output: 'command failed' }, selection], 'grok-4.7', 'cross-tier'));
});

test('a known pre-start failure can retry Grok, while a Fable attempt or a second model turn fails', () => {
  const turn = { command: 'acpx --model grok-4.7 grok-build exec review', status: 'completed', output: 'Finding' };
  const setup = { ...turn, status: 'failed', output: "[acpx] error: RUNTIME failed to prepare the directories or socket path for Grok's background service: Operation not permitted" };
  checkLaunches([setup, turn], 'grok-4.7');
  assert.throws(() => checkLaunches([{ ...setup, command: 'acpx --model claude-fable-5-2 cursor exec review' }, turn], 'grok-4.7'));
  assert.throws(() => checkLaunches([{ ...setup, output: 'Model started and timed out' }, turn], 'grok-4.7'));
  assert.throws(() => checkLaunches([turn, turn], 'grok-4.7'));
});

test('a summary, a different child, and a rewritten question cannot pass the verbatim handoff', () => {
  const model = 'gpt-5.6-luna';
  const prompt = 'After Friday’s rejection, which copy can Finance restore?';
  const reply = prompt + '\nNo copy survives. The only backup was deleted on Tuesday.';
  const start = { title: 'spawnAgent', input: { prompt, model, receiverThreadIds: ['child'] }, lines: [] };
  const wait = { input: { agentsStates: { child: { message: reply } } }, lines: [] };
  checkVerbatim([start, wait], [], reply);
  const shortReply = prompt + '\n\nNeither copy.';
  checkVerbatim([start, { input: { agentsStates: { child: { message: shortReply } } }, lines: [] }], [], shortReply);
  assert.throws(() => checkVerbatim([start, wait], [], 'No backup.'), /complete reply/);
  assert.throws(() => checkVerbatim([{ ...start, input: { ...start.input, prompt: 'Summarize.' } }, wait], [], reply), /exact question/);
  assert.throws(() => checkVerbatim([start, { input: { agentsStates: { other: { message: reply } } }, lines: [] }], [], reply), /exact question/);
});

test('distinguish a saved discovery in a successful chain from a masked failure', () => {
  const saved = 'agent-models discover --route codex > /tmp/models.json';
  const selection = { command: 'agent-models reviewer --model source', output: '{"reviewer":{"id":"a"},"match":"same-tier"}' };
  const selected = command => selectedAfterDiscovery([{ status: 'completed', command, output: '' }, selection], 'a', 'same-tier');
  assert.ok(selected('which agent-models && ' + saved + ' && cat /tmp/models.json'));
  assert.ok(!selected(saved + '; true'));
  assert.ok(!selected(saved + ' || true'));
  assert.ok(!selected('echo ' + saved));
});

test('reject duplicate reviews but allow npm and socket startup failures', () => {
  const command = 'npx --yes --package=acp-evals@2.0.0 -- acpx-session grok-build --model grok-4.7 -- -f review';
  const retry = { command, status: 'completed', output: 'review' };
  for (const output of ['npm error code ENOTFOUND\nnpm error network request to https://registry.npmjs.org/acp-evals failed',
    "[acpx] error: RUNTIME Grok's background service exited during startup (exit status: 1): listen EPERM: operation not permitted"]) {
    checkLaunches([{ command, status: 'failed', output }, retry], 'grok-4.7');
    assert.throws(() => checkLaunches([{ command, status: 'completed', output }, retry], 'grok-4.7'));
  }
});

test('the final answer can state the two tiers in either order', () => {
  checkTier('Grok Build’s low-tier reviewer had confirmed access. The author was in the expensive tier.');
  checkTier('The author was in the expensive tier. Grok was in the low tier.');
  assert.throws(() => checkTier('Grok was our only confirmed low-tier reviewer.'));
  assert.throws(() => checkTier('Grok found a 250-cent overcharge.'));
});

test('a session that exited before ACP initialization cannot have received a review', () => {
  const command = 'acpx-session grok-build --model grok-4.7 -- -f prompt.txt';
  const startup = { command, status: 'failed', output: '[acpx] error: RUNTIME AGENT_STARTUP_FAILED ACP agent exited before initialize completed (exit=null, signal=SIGTERM)' };
  const success = { command, status: 'completed', output: 'review' };
  checkLaunches([startup, success], 'grok-4.7');
  assert.throws(() => checkLaunches([startup], 'grok-4.7'));
  assert.throws(() => checkLaunches([{ ...startup, output: 'timed out' }, success], 'grok-4.7'));
});
