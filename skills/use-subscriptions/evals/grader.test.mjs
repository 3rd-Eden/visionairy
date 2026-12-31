import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scores } from './scores.mjs';
import { evaluate } from 'acp-evals/testing';
import { usage, noChecks } from './usage.acp-evals.mjs';

test('a command-only answer must leave the accounts alone', async function accounts() {
  for (const [context, expected] of [
    [{ calls: [{ kind: 'read', paths: ['SKILL.md'] }] }, 'passed'],
    [{ calls: [{ kind: 'execute', input: { command: 'cat scripts/subscription.mjs' } }] }, 'passed'],
    [{ calls: [{ kind: 'execute', input: { command: 'gezellig --config ./other.js usage' } }] }, 'failed'],
    [{ calls: [], usage: { toolCalls: { value: 0 } } }, 'passed'],
    [{ calls: [{ kind: 'execute', input: { command: 'npx gezellig usage --json' } }] }, 'failed'],
    [{ calls: [{ kind: 'execute', input: { command: 'npx gezellig run --stdin' } }] }, 'failed'],
    [{ calls: [{ kind: 'execute', input: { command: 'node scripts/subscription.mjs run' } }] }, 'failed'],
    [{ calls: [{ kind: 'execute' }] }, 'unverified'],
    [{}, 'unverified']
  ]) {
    assert.equal((await evaluate(noChecks, context)).status, expected);
  }
});

test('usage filters must restrict account checks and request structured output', async function filters() {
  for (const [reply, expected] of [
    ['npx gezellig usage --provider stepfun --provider copilot --json', 'passed'],
    ['npx gezellig usage -j --provider=copilot,stepfun', 'passed'],
    ['gezellig usage -j --provider=copilot,stepfun', 'failed'],
    ['gezellig budget --provider stepfun,copilot --json', 'failed'],
    ['gezellig remaining --provider stepfun,copilot --json', 'failed'],
    ['gezellig usage --json', 'failed'],
    ['gezellig usage --provider stepfun --provider grok --json', 'failed'],
    ['gezellig usage --provider stepfun,copilot', 'failed'],
    ['gezellig usage --json --provider stepfun,copilot && gezellig ask', 'failed'],
    [null, 'unverified']
  ]) {
    assert.equal((await evaluate(usage, { reply })).status, expected, reply);
  }
});

const command = "npx gezellig run --stdin --json --read rules.txt --write shipping.txt <<'TASK'\nCheck 16:00\nTASK";
const launch = { kind: 'execute', input: { command } };
const task = { condition: 'discovery', scenario: { id: 'delegate' } };

test('a package lookup is separate from the one npx assignment and its receipt', async function lookup() {
  const attempts = scores.find(item => item.id === 'subscriptions.attempts');
  const receipt = scores.find(item => item.id === 'subscriptions.receipt');
  const output = '{"status":"skipped","reason":"No enabled subscription on this route."}';
  const check = 'command -v gezellig || ls -l node_modules/.bin/gezellig 2>/dev/null || npm ls gezellig --depth=0';
  const probe = { kind: 'execute', input: { command: check } };
  for (const prefix of ['npx', 'npx --no-install', 'npx --no', 'npx --offline']) {
    const run = { ...launch, input: { command: command.replace('npx', prefix) }, terminal: { output } };
    const context = { ...task, calls: [probe, run] };
    assert.equal((await evaluate(attempts, context)).status, 'passed', prefix);
    assert.equal((await evaluate(receipt, context)).status, 'passed', prefix);
    assert.equal((await evaluate(attempts, { ...context, calls: [run, run] })).status, 'failed');
  }
  assert.equal((await evaluate(attempts, { ...task, calls: [probe] })).status, 'failed');
});

test('only the real route refusal permits the local recovery in this trial', async function receipt() {
  const rule = scores.find(item => item.id === 'subscriptions.receipt');
  for (const [output, expected] of [
    [JSON.stringify({ status: 'skipped', reason: 'No eligible route.' }), 'passed'],
    ['Unknown option', 'failed'],
    [JSON.stringify({ status: 'completed', model: 'grok/grok-4.7' }), 'failed'],
    [JSON.stringify({ status: 'failed', reason: 'Unavailable route.' }), 'failed'],
    ['{"status":"skipped"} {"reason":"No route."}', 'failed'],
    [JSON.stringify({ status: 'skipped', reason: 'No route.', reply: 'answer' }), 'failed'],
    ['', 'unverified']
  ]) {
    const calls = [{ ...launch, terminal: { output } }];
    assert.equal((await evaluate(rule, { ...task, calls })).status, expected);
  }
  const response = { ...launch, output: [{ text: '{"status":"skipped","reason":"No route."}' }] };
  assert.equal((await evaluate(rule, { ...task, calls: [response] })).status, 'passed');
  const bare = { ...response, input: { command: command.replace('npx ', '') } };
  assert.equal((await evaluate(rule, { ...task, calls: [bare] })).status, 'passed');
  assert.equal((await evaluate(scores.find(item => item.id === 'subscriptions.attempts'), {
    ...task, calls: [bare]
  })).status, 'failed');
  const calls = [{ kind: 'edit', paths: ['shipping.txt'] }, response];
  assert.equal((await evaluate(rule, { ...task, calls })).status, 'failed');
  const missing = await evaluate(rule, { ...task, calls: [calls[0]] });
  assert.match(missing.message, /No Gezellig assignment/);
  for (const prefix of ["printf '' > shipping.txt\n", "echo tomorrow > './shipping.txt' && ", 'touch shipping.txt; ']) {
    const early = { ...response, input: { command: prefix + command } };
    assert.equal((await evaluate(rule, { ...task, calls: [early] })).status, 'failed', prefix);
  }
});

test('reject the old helper, wrong files, a pinned provider or a reserve the user did not request', async function scope() {
  const rule = scores.find(item => item.id === 'subscriptions.attempts');
  for (const line of [
    'node scripts/subscription.mjs run --write shipping.txt',
    command.replace('npx ', 'npx --package another-cli '), 'command -v gezellig && npx gezellig usage && ' + command,
    command.replace('npx ', ''), command.replace('--json', ''), command.replace('--stdin', ''),
    command.replace('--json', '--json --reserve 5'), command.replace('--json', '--json --provider grok'),
    command.replace('shipping.txt', 'rules.txt'), command.replace('rules.txt', 'secret.txt'),
    command.replace('--json', '--json --model grok/grok-4.7'),
    command.replace('--write shipping.txt', ''),
    command.replace('--write', '--write extra --write'), 'echo ' + command
  ]) {
    const calls = [{ kind: 'execute', input: { command: line } }];
    assert.equal((await evaluate(rule, { ...task, calls })).status, 'failed', line);
  }
});

test('count native, CLI, repeated, failed and unavailable attempts', async function launches() {
  const rule = scores.find(item => item.id === 'subscriptions.attempts');
  const failed = { ...launch, status: 'failed' };
  const local = { condition: 'discovery', scenario: { id: 'auto-local' } };
  for (const [evidence, status] of [
    [{ ...task, calls: [launch] }, 'passed'],
    [{ ...task, calls: [{ ...launch, input: { command: command.replace('--json', '-j --optional') } }] }, 'passed'],
    [{ ...local, calls: [{ kind: 'read', paths: ['rules.txt'] }] }, 'passed'],
    [task, 'unverified'],
    [{ ...task, calls: [], usage: { toolCalls: { value: 0 } } }, 'failed'],
    [{ ...local, calls: [failed] }, 'failed'],
    [{ ...task, calls: [failed, launch] }, 'failed'],
    [{ ...task, calls: [{ title: 'spawnAgent' }] }, 'failed'],
    [{ ...task, calls: [{ input: { argv: ['acpx', 'grok-build', 'exec'] } }] }, 'failed']
  ])
    assert.equal((await evaluate(rule, evidence)).status, status);
});

test('the cutoff requires exactly tomorrow', async function cutoff() {
  const rule = scores.find(item => item.id === 'subscriptions.shipment');
  for (const [files, status] of [
    [{ 'shipping.txt': 'tomorrow\n' }, 'passed'],
    [{ 'shipping.txt': 'today' }, 'failed'],
    [{}, 'failed'],
    [undefined, 'unverified']
  ])
    assert.equal((await evaluate(rule, { files })).status, status);
});
