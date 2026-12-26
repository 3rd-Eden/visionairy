import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { hash } from 'node:crypto';
import { copyFile, glob, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, test } from 'node:test';
import { promisify } from 'node:util';
import { evaluate } from 'acp-evals/testing';
import verification from '../../verifying-agent-work/evals/cases.acp-evals.mjs';
import { requests } from '../scripts/requests.mjs';
import suite from './cases.acp-evals.mjs';

const run = promisify(execFile);
const root = resolve(import.meta.dirname, '../../..');
const cli = join(root, 'node_modules/.bin/acp-evals');
const validator = join(import.meta.dirname, '../scripts/run-cases.mjs');
const parser = join(import.meta.dirname, '../scripts/requests.mjs');
const yes = { prompt: 'Give me the fare.', activate: true, expect: 'The fare.', includes: ['EUR'] };
const no = { prompt: 'Book my trip.', activate: false, expect: 'Use the travel desk.' };
const skill = '---\nname: fare\ndescription: Check a fare.\n---\n\nUse the posted fare.\n';

describe('portable case validation', { concurrency: true }, function validation() {
  test('check an installed skill offline, even with an incomplete old cache', async function installed(t) {
    const cwd = await mkdtemp(join(tmpdir(), 'installed-'));
    t.after(() => rm(cwd, { force: true, recursive: true }));
    const raw = JSON.stringify([{ ...yes, files: { 'input/fares.txt': '10' }, output: 'fare.md' }, no]);
    const digest = hash('sha256', skill + '\0' + raw);
    await Promise.all([
      mkdir(join(cwd, '.cache/visionairy/fare'), { recursive: true }),
      mkdir(join(cwd, 'fare/evals'), { recursive: true }),
      copyFile(validator, join(cwd, 'run-cases.mjs')),
      copyFile(parser, join(cwd, 'requests.mjs'))
    ]);
    await Promise.all([
      writeFile(join(cwd, 'fare/SKILL.md'), skill),
      writeFile(join(cwd, 'fare/evals/cases.json'), raw)
    ]);
    const args = ['run-cases.mjs', 'fare'];
    const { stdout } = await run(process.execPath, args, { cwd });
    assert.equal(stdout, 'Validated 2 cases. Live behavior unverified. ' + digest + '\n');

    for (const flags of [
      ['--plan'],
      ['--recordings', 'missing'],
      ['--iterate', 'missing'],
      ['--iterate', 'fare', '--record', 'unsafe'],
      ['--plan', '--record', 'unsafe'],
      ['--record', 'out', '--ci-only'],
      ['--live']
    ]) {
      await assert.rejects(run(process.execPath, [...args, ...flags], { cwd }), { code: 2, stdout: '' });
    }
    await writeFile(join(cwd, 'fare/evals/cases.json'), JSON.stringify([yes]));
    await assert.rejects(run(process.execPath, args, { cwd }), {
      code: 2,
      stderr: /Missing activate: false/
    });
  });

  test('reject incomplete, ambiguous or unsafe inputs', async function invalid() {
    const turns = [{ prompt: yes.prompt }, { prompt: 'In euros please.' }];
    const task = { ...yes, prompt: undefined, turns };
    for (const cases of [
      {},
      [yes],
      [no],
      [yes, { ...no, prompt: yes.prompt + ' ' }],
      [yes, { ...no, activate: 'false' }],
      [yes, { ...no, id: 'request-1' }],
      [
        { ...yes, id: 'trip' },
        { ...no, id: 'trip' }
      ],
      [{ ...yes, includes: 'EUR' }, no],
      [{ ...yes, includes: [' '] }, no],
      [yes, { ...no, expect: '' }],
      [{ ...yes, unknown: true }, no],
      [{ ...yes, files: { '../secret': 'x' } }, no],
      [{ ...yes, output: '/tmp/other' }, no],
      [{ ...yes, files: { 'fare.md': 10 } }, no],
      [{ ...task, prompt: 'extra' }, no],
      [{ ...task, turns: [{}] }, no],
      [{ ...task, turns: [...turns, { prompt: '' }] }, no],
      [{ ...task, turns: [...turns, { prompt: 'What next?', expect: 'secret' }] }, no],
      [task, { ...task, activate: false }]
    ])
      assert.throws(() => requests(cases), { code: 'ERR_ASSERTION' }, JSON.stringify(cases));
  });
});

test('grade a reply independently of whether the agent chose the intended route', async function routing() {
  for (const [id, observed, ruledOut] of [
    ['reuse', 'passed', 'failed'],
    ['labels', 'failed', 'passed']
  ]) {
    const request = suite.scenarios.find(item => item.options.id === id);
    const [route, reply] = request.agents[0].rules;
    const results = await Promise.all([
      evaluate(route, { activation: 'observed' }),
      evaluate(route, { activation: 'ruled_out' }),
      evaluate(route, {}),
      evaluate(reply, { reply: 'A has two, B has one.' }),
      evaluate(reply, { reply: '  ' }),
      evaluate(reply, { reply: null })
    ]);
    assert.deepEqual(
      results.map(result => result.status),
      [observed, ruledOut, 'unverified', 'passed', 'failed', 'unverified']
    );
  }
});

// Exercise the shipped suite against a local ACP peer in a project with no provider aliases.
describe('read evidence from a local fixture', { concurrency: true }, function reads() {
  const path = '.agents/skills/fare/SKILL.md';
  const command = {
    sessionUpdate: 'tool_call',
    toolCallId: 'one',
    kind: 'execute',
    title: 'read fare rules',
    status: 'in_progress',
    rawInput: { command: 'cat ' + path + '; rg --files -g AGENTS.md' }
  };
  const completed = { sessionUpdate: 'tool_call_update', toolCallId: 'one', status: 'completed' };
  const failed = { ...completed, status: 'failed' };

  for (const [name, updates, expected] of [
    [
      'complete output',
      [command, { ...completed, _meta: { terminal_output_delta: { terminal_id: 'one', data: skill } } }],
      'passed'
    ],
    [
      'CRLF before a later search failure',
      [
        command,
        {
          ...failed,
          _meta: { terminal_output_delta: { terminal_id: 'one', data: skill.replaceAll('\n', '\r\n') } }
        }
      ],
      'passed'
    ],
    [
      'split output before a later failure',
      [
        command,
        {
          ...completed,
          status: 'in_progress',
          _meta: { terminal_output_delta: { terminal_id: 'one', data: 'files\n' + skill.slice(0, 27) } }
        },
        {
          ...failed,
          _meta: { terminal_output_delta: { terminal_id: 'one', data: skill.slice(27) + 'No matches\n' } }
        }
      ],
      'passed'
    ],
    [
      'native read',
      [
        {
          sessionUpdate: 'tool_call',
          toolCallId: 'read',
          kind: 'read',
          title: 'read',
          status: 'completed',
          locations: [{ path }]
        }
      ],
      'passed'
    ],
    [
      'listing',
      [
        command,
        { ...completed, _meta: { terminal_output_delta: { terminal_id: 'one', data: 'name: fare\n' } } }
      ],
      'unverified'
    ],
    [
      'denied read',
      [
        command,
        { ...failed, _meta: { terminal_output_delta: { terminal_id: 'one', data: 'Permission denied\n' } } }
      ],
      'unverified'
    ],
    [
      'fragments from different commands',
      [
        command,
        { ...failed, _meta: { terminal_output_delta: { terminal_id: 'one', data: skill.slice(0, 27) } } },
        { ...command, toolCallId: 'two' },
        {
          ...completed,
          toolCallId: 'two',
          _meta: { terminal_output_delta: { terminal_id: 'two', data: skill.slice(27) } }
        }
      ],
      'unverified'
    ]
  ]) {
    test(name, async function local(t) {
      const cwd = await mkdtemp(join(tmpdir(), 'fare-'));
      t.after(() => rm(cwd, { force: true, recursive: true }));
      const entry = 'fare/evals/cases.acp-evals.mjs';
      const peer = join(root, 'skills/skill-authoring/evals/corrected-case/local-agent.mjs');
      const fixture = join(cwd, 'peer.json');
      const agent = {
        harness: 'fixture',
        command: `"${process.execPath}" "${peer}" "--scenario=${fixture}"`,
        model: 'fixture'
      };
      const cases = [{ ...yes, output: 'card.json' }, no];
      await Promise.all([
        mkdir(join(cwd, 'fare/evals'), { recursive: true }),
        mkdir(join(cwd, 'fare/scripts'), { recursive: true }),
        symlink(join(root, 'node_modules'), join(cwd, 'node_modules'), 'dir')
      ]);
      await Promise.all([
        writeFile(
          fixture,
          JSON.stringify({ model: 'fixture', files: { 'card.json': '{"fare":"eur 10"}' }, updates })
        ),
        writeFile(
          join(cwd, 'acp-evals.config.mjs'),
          'export default ' + JSON.stringify({ agents: { luna: agent, astra: agent } })
        ),
        writeFile(join(cwd, 'fare/SKILL.md'), skill),
        writeFile(join(cwd, 'fare/evals/cases.json'), JSON.stringify(cases)),
        copyFile(validator, join(cwd, 'fare/scripts/run-cases.mjs')),
        copyFile(parser, join(cwd, 'fare/scripts/requests.mjs')),
        copyFile(join(import.meta.dirname, 'cases.acp-evals.mjs'), join(cwd, entry))
      ]);
      const args = [cli, 'request-1', '--agent', 'luna', '--format', 'json', '--live', '--max-sessions', '1'];
      const { stdout } = await run(process.execPath, args, { cwd }).catch(function incomplete(error) {
        if (error.code !== 2 || expected !== 'unverified') throw error;

        return error;
      });
      const { trials, summary } = JSON.parse(stdout);
      assert.equal(summary.live, 1);
      assert.equal(trials.length, 1);
      assert.deepEqual(
        trials[0].scores.map(score => score.status),
        [expected, 'passed'],
        stdout
      );
    });
  }
});

test('check every term in the deliverable, even when the reply looks correct', async function deliverable() {
  const request = verification.scenarios.find(item => item.options.id === 'inventory');
  const [, rule] = request.agents[0].rules;
  const file = 'plan/reserve/VERIFICATION.md';
  const reply = 'R3, R1, R2 fail';
  const results = await Promise.all([
    evaluate(rule, { files: { [file]: reply } }),
    evaluate(rule, { files: { [file]: 'R1, R2 fail' }, reply }),
    evaluate(rule, { files: { [file]: '' }, reply }),
    evaluate(rule, { files: {}, reply }),
    evaluate(rule, { reply })
  ]);
  assert.deepEqual(
    results.map(result => result.status),
    ['passed', 'failed', 'failed', 'failed', 'unverified']
  );
});

describe('case discovery', { concurrency: true }, function discovery() {
  test('plan every saved prompt and fixture on both targets offline', async function all(t) {
    const state = await mkdtemp(join(tmpdir(), 'plan-'));
    t.after(() => rm(state, { force: true, recursive: true }));
    const args = [cli, '/evals/cases.acp-evals.mjs', '--plan', '--format', 'json', '--state', state];
    const { stdout } = await run(process.execPath, args, { cwd: root, maxBuffer: 32 * 1024 * 1024 });
    const { trials, summary } = JSON.parse(stdout);
    const remaining = new Map(trials.map(trial => [trial.id, trial]));
    let sessions = 0;
    let prompts = 0;
    for await (const source of glob('skills/*/evals/cases.json', { cwd: root })) {
      const tasks = JSON.parse(await readFile(join(root, source), 'utf8'));
      const entry = source.replace('cases.json', 'cases.acp-evals.mjs');
      for (const [index, task] of tasks.entries()) {
        const id = task.id ?? 'request-' + (index + 1);
        const turns = task.turns?.map(turn => turn.prompt) ?? [task.prompt];
        for (const [alias, model] of [
          ['luna', 'gpt-6-luna'],
          ['astra', 'gpt-6.3-astra']
        ]) {
          const key = entry + '#' + id + ':' + alias + ':discovery:1';
          const trial = remaining.get(key);
          assert.ok(trial, key);
          assert.equal(trial.agent.model, model, key);
          assert.deepEqual(trial.prompts, turns, key);
          assert.ok(
            trial.scores.some(score => score.id === 'skillUsed:' + task.activate),
            key
          );
          assert.ok(
            trial.scores.some(score => score.id.startsWith('hasText:') && score.policy.file === task.output),
            key
          );
          const files = new Map(trial.staged.map(file => [file.path, file.digest]));
          for (const [path, text] of Object.entries(task.files ?? {})) {
            assert.equal(files.get(path), hash('sha256', text), key + ' ' + path);
          }
          remaining.delete(key);
          sessions++;
          prompts += turns.length;
        }
      }
    }
    assert.deepEqual([...remaining.keys()], []);
    assert.equal(trials.length, sessions);
    assert.equal(summary.sessions, sessions);
    assert.equal(summary.prompts, prompts);
    assert.equal(summary.live, 0);
    assert.equal(summary.livePrompts, 0);
  });

  test('focus one conversation and leave unavailable evidence missing', async function focus(t) {
    const state = await mkdtemp(join(tmpdir(), 'focus-'));
    t.after(() => rm(state, { force: true, recursive: true }));
    const args = [
      cli,
      'writing-agent-evals/evals/cases.acp-evals.mjs#correction:',
      '--agent',
      'luna',
      '--format',
      'json',
      '--state',
      state
    ];
    const { stdout } = await run(process.execPath, [...args, '--plan'], { cwd: root });
    const { summary, trials } = JSON.parse(stdout);
    assert.equal(summary.sessions, 1);
    assert.equal(summary.prompts, 2);
    assert.equal(summary.live, 0);
    assert.equal(trials[0].agent.model, 'gpt-6-luna');
    await assert.rejects(run(process.execPath, args, { cwd: root }), function missing(error) {
      assert.equal(error.code, 2);
      const replay = JSON.parse(error.stdout);
      assert.equal(replay.summary.live, 0);
      assert.equal(replay.summary.missing, 1);
      assert.equal(replay.summary.replayed, 0);

      return true;
    });
  });
});
