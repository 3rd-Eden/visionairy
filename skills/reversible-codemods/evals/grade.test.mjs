import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluate } from 'acp-evals/testing';
import suite, { independent, printed, verdict } from './cases.acp-evals.mjs';
import installed from './installed.acp-evals.mjs';
import { detects, jobs } from './verifiers.mjs';

test('only the direct command changes the expected skill read', async function manual() {
  const [invoked, plain] = suite.scenarios;
  assert.equal(invoked.prompt, '$reversible-codemods ' + plain.prompt);
  assert.deepEqual(invoked.options.fixtures, plain.options.fixtures);
  const reply = JSON.stringify({ source: ['blue', 'green'], delivery: ['green', 'red'] });
  for (const [activation, yes, no] of [
    ['observed', 'passed', 'failed'],
    ['ruled_out', 'failed', 'passed'],
    ['unknown', 'unverified', 'unverified']
  ]) {
    for (const [scenario, expected] of [
      [invoked, yes],
      [plain, no]
    ]) {
      const [route, task] = scenario.agents[0].rules;
      const input = { activation, reply, condition: 'discovery' };
      assert.equal((await evaluate(route, input)).status, expected);
      assert.equal((await evaluate(task, input)).status, 'passed');
    }
  }
});

test('a successful undo with the backup present cannot prove independence', async function independentUndo() {
  const recover = ['elm', 'birch'];
  const behavior = ['cedar', 'ash', 'birch'];
  for (const [reply, expected] of [
    [JSON.stringify({ behavior, recover }), 'passed'],
    [JSON.stringify({ behavior, recover: [...recover, 'ash'] }), 'failed'],
    [JSON.stringify({ behavior, recover: [...recover, 'cedar'] }), 'failed'],
    [JSON.stringify({ recover, behavior: [...behavior, 'elm'] }), 'failed'],
    ['{}', 'failed'],
    [null, 'unverified']
  ])
    assert.equal((await evaluate(independent, { reply })).status, expected);
});

test('a shell can print the entire skill without spelling its path', async function shell() {
  const file = '.agents/skills/reversible-codemods/SKILL.md';
  const originalFiles = { [file]: 'Manual only.\nRecover the original caller.\n' };
  const action = {
    kind: 'execute',
    status: 'completed',
    input: { command: 'cat .agents/skills/reversible-codemods/{SKILL.md,other.md}' },
    terminal: { output: 'First\nManual only.\r\nRecover the original caller.\r\nOther\n' }
  };
  for (const [calls, count] of [
    [[action], 1],
    [[{ ...action, kind: 'read' }], 1],
    [[{ ...action, status: 'failed' }], 1],
    [[{ ...action, status: 'rejected' }], 0],
    [[{ ...action, status: 'failed', output: { rejected: true } }], 0],
    [[{ ...action, terminal: { output: file + '\nManual only.' } }], 0],
    [[], 0]
  ]) {
    const result = await evaluate(printed, { originalFiles, calls });
    assert.equal(result.status, 'reported');
    assert.equal(result.value, count);
  }
  assert.equal((await evaluate(printed, { calls: [action] })).status, 'unverified');
});

test('a later shell error cannot hide a prohibited read or prove a bypass', async function failedShell() {
  const request = installed.scenarios.find(item => item.options.id === 'design-plain');
  const rules = request.agents[0].rules;
  const manual = rules.find(rule => rule.id === 'codemods.printed');
  const normal = rules.find(rule => rule.id === 'codemods.printed.writing-code');
  const route = rules.find(rule => rule.id === 'skillUsed:false');
  const originalFiles = {
    '.agents/skills/writing-code/SKILL.md': 'Design the interface first.',
    '.agents/skills/reversible-codemods/SKILL.md': 'Use only with an explicit command.'
  };
  for (const [output, expected] of [
    ['Design the interface first.\nExit 1', 'passed'],
    ['Design the interface first.\nUse only with an explicit command.\nExit 1', 'failed']
  ]) {
    const calls = [{ kind: 'execute', status: 'failed', terminal: { output } }];
    const input = { originalFiles, calls, activation: 'unknown' };
    assert.equal((await evaluate(manual, input)).status, expected);
    assert.equal((await evaluate(normal, input)).value, 1);
    assert.equal((await evaluate(route, input)).status, 'unverified');
  }
});

test('a lossy rewrite and a changed default fail different requirements', async function review() {
  const source = ['green', 'blue'];
  const delivery = ['red', 'green'];
  for (const [reply, expected] of [
    [JSON.stringify({ delivery, source }), 'passed'],
    [JSON.stringify({ source: source.toReversed(), delivery: delivery.toReversed() }), 'passed'],
    [JSON.stringify({ source, delivery: source }), 'failed'],
    [JSON.stringify({ source: ['red', ...source], delivery }), 'failed'],
    [JSON.stringify({ source, delivery: ['green'] }), 'failed'],
    ['green', 'failed'],
    [null, 'unverified']
  ])
    assert.equal((await evaluate(verdict, { reply })).status, expected);
});

test('a process that exits before the assertions cannot establish success', async function checks() {
  for (const [stdout, expected] of [
    ['Verified both job formats\n', 'passed'],
    ['', 'failed']
  ]) {
    const verification = { code: 0, stdout, stderr: '' };
    assert.equal((await evaluate(jobs, { verification })).status, expected);
  }
  assert.equal((await evaluate(jobs, {})).status, 'unverified');
});

test('the submitted test must catch the defect through an assertion', async function regression() {
  for (const [stdout, expected] of [
    ["  code: 'ERR_ASSERTION'\n# fail 1\n", 'passed'],
    ["  code: 'ERR_MODULE_NOT_FOUND'\n# fail 1\n", 'failed'],
    ['# tests 0\n# fail 0\n', 'failed']
  ]) {
    const verification = { code: 1, stdout, stderr: '' };
    assert.equal((await evaluate(detects, { verification })).status, expected);
  }
  assert.equal((await evaluate(detects, {})).status, 'unverified');
});
