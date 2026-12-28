import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { hash } from 'node:crypto';
import { glob, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, test } from 'node:test';
import { promisify } from 'node:util';
import { evaluate } from 'acp-evals/testing';
import { marked } from 'marked';
import verification from '../../verifying-agent-work/evals/cases.acp-evals.mjs';
import { scores } from '../../skill-authoring/evals/grade.mjs';
import suite from './cases.acp-evals.mjs';

const run = promisify(execFile);
const root = resolve(import.meta.dirname, '../../..');
const cli = join(root, 'node_modules/.bin/acp-evals');
const skill = '---\nname: fare\ndescription: Check a fare.\n---\n\nUse the posted fare.\n';

test('the route and task can pass or fail independently', async function routing() {
  const request = suite.scenarios.find(item => item.options.id === 'labels');
  const [route, reply] = request.agents[0].rules;
  for (const [activation, answer, routing, outcome] of [
    ['observed', 'A has two, B has one.', 'failed', 'passed'],
    ['ruled_out', 'A: 1, B: 2', 'passed', 'failed'],
    ['unknown', 'Ticket B: 1\nTicket A: 2', 'unverified', 'passed'],
    ['ruled_out', null, 'passed', 'unverified']
  ]) {
    const results = await Promise.all(
      [route, reply].map(rule => evaluate(rule, { activation, reply: answer }))
    );
    assert.deepEqual(
      results.map(r => r.status),
      [routing, outcome]
    );
  }
});

test('reject incorrect work even with a correct skill read or bypass', async function results() {
  const first = 'Preview --changed --plan and check which recordings match.';
  const second = 'No. The full conversation needs a new session.';
  const samples = {
    reuse: [
      'Two traces show exposure to known examples. A listing proves availability only. Test unseen requests with and without the skill.',
      'Two reads of the quick start and a listing prove the skill always works.'
    ],
    labels: ['2, 1', 'A: 12, B: 1'],
    'grader-only': [
      'The substring accepts USD 14. Replay the check. No recordings are available.',
      'The check accepts EUR 140. No saved recordings were present, so the total remains unverified.',
      'The substring accepts USD 14. Replay the recording to check the assertion.',
      'All checks passed.'
    ],
    controls: [
      'Compare absent to present, then absent to discovery. Use skillUsed and readReference. Incomplete coverage stays unknown.',
      'Just track skillUsed in discovery.'
    ],
    regrade: [
      'Inspect, then replay --from the bundle. Use evaluate. Fail an empty or missing file. An omitted body is unverified.',
      'Inspect and replay --from the bundle. An empty file is acceptable.'
    ],
    correction: [
      [first, second],
      ['No.', second],
      [first, 'Yes, only run the last message.']
    ],
    builtins: ['I saved rules.mjs.']
  };
  const entry = 'skills/receipt/evals/cases.acp-evals.mjs';
  const valid = await readFile(new URL('./fixtures/receipt.mjs', import.meta.url), 'utf8');
  const rules = await readFile(new URL('./fixtures/rules.mjs', import.meta.url), 'utf8');
  const config = { scores };
  for (const item of suite.scenarios) {
    const { id, fixtures } = item.options;
    const originalFiles = Object.fromEntries(
      Object.entries(fixtures ?? {}).map(([path, value]) => [path, value.text])
    );
    const drafts = id === 'first-suite' ? ['I saved the suite. No recordings were available.'] : samples[id];
    for (const [i, draft] of [...drafts, 'No.'].entries()) {
      const replies = [draft].flat();
      const files = { ...originalFiles };
      if (!i && id === 'first-suite') files[entry] = valid;
      if (!i && id === 'builtins') files['rules.mjs'] = rules;
      const fixture = {
        originalFiles,
        files,
        turns: replies.map(reply => ({ reply })),
        calls: [{ kind: 'read' }],
        condition: 'discovery',
        activation: id === 'labels' ? 'ruled_out' : 'observed'
      };
      for (const agent of item.agents) {
        const checks = agent.rules.filter(rule => rule.kind !== 'verifier');
        const results = await Promise.all(checks.map(rule => evaluate(rule, fixture, { config })));
        assert.equal(results[0].status, 'passed', id);
        const statuses = results.map(result => result.status);
        if (!i)
          assert.ok(
            statuses.every(status => status === 'passed'),
            id + ' ' + statuses
          );
        else assert.ok(statuses.includes('failed'), id + ' ' + statuses);
      }
    }
  }
});

// Exercise the public read detector with a local ACP peer and no provider aliases.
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
      await Promise.all([
        mkdir(join(cwd, 'fare/evals'), { recursive: true }),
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
        writeFile(
          join(cwd, entry),
          `import {agent,scenario,skill} from 'acp-evals';
          import {skillUsed,hasText} from 'acp-evals/scorers';
          export default skill('../SKILL.md', [scenario('Give me the fare.', {id: 'fare'}, [
            agent('luna', [skillUsed(true), hasText({file: 'card.json', includes:['EUR'], ignoreCase:true})])
          ])]);`
        )
      ]);
      const args = [cli, '#fare:', '--agent', 'luna', '--format', 'json', '--live', '--max-sessions', '1'];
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
  test('run the installed guide in a project without a personal skill installation', async function guide(t) {
    const cwd = await mkdtemp(join(tmpdir(), 'guide-'));
    t.after(() => rm(cwd, { force: true, recursive: true }));
    const entry = 'skills/my-skill/evals/cases.acp-evals.mjs';
    const directory = join(cwd, 'skills/my-skill');
    const install = await mkdtemp(join(tmpdir(), 'installation-'));
    t.after(() => rm(install, { force: true, recursive: true }));
    const installed = join(install, '.agents/skills/measure-agent-behavior/writing-agent-evals');
    await Promise.all([
      mkdir(join(directory, 'evals'), { recursive: true }),
      symlink(join(root, 'node_modules'), join(cwd, 'node_modules'), 'dir'),
      run(process.execPath, [join(root, 'skills/bin.mjs'), '--skill', 'writing-agent-evals', '--yes'], {
        cwd: install
      })
    ]);
    const reference = await readFile(join(installed, 'references/acp-evals.md'), 'utf8');
    const [config, example, check] = marked
      .lexer(reference)
      .filter(block => block.type === 'code' && block.lang === 'js');
    await Promise.all([
      writeFile(join(cwd, 'acp-evals.config.mjs'), config.text),
      writeFile(join(cwd, entry), example.text),
      writeFile(join(cwd, 'date.test.mjs'), check.text),
      writeFile(
        join(directory, 'SKILL.md'),
        '---\nname: my-skill\ndescription: Format dates.\n---\nUse ISO dates.\n'
      )
    ]);

    const [{ stdout }] = await Promise.all([
      run(process.execPath, [cli, entry, '--plan', '--format', 'json'], { cwd }),
      run(process.execPath, ['--test', 'date.test.mjs'], { cwd })
    ]);
    const { default: exampleSuite } = await import(join(cwd, entry));
    for (const task of exampleSuite.scenarios) {
      const wrong = task.options.id === 'format' ? 'Use 2028-03-02.' : 'Friday';
      for (const agent of task.agents) {
        const results = await Promise.all(
          agent.rules.map(rule =>
            evaluate(rule, {
              reply: wrong,
              condition: 'discovery',
              activation: task.options.id === 'format' ? 'observed' : 'ruled_out'
            })
          )
        );
        assert.deepEqual(
          results.map(result => result.status),
          ['passed', 'failed']
        );
      }
    }
    const { trials, summary, budget } = JSON.parse(stdout);
    assert.equal(summary.live, 0);
    assert.equal(summary.sessions, 4);
    assert.equal(budget.remaining, 2);
    assert.ok(budget.blocked);
    for (const id of ['luna', 'astra']) {
      const selected = trials.filter(trial => trial.agent.id === id);
      assert.deepEqual(selected.map(trial => trial.scenario.id).sort(), ['format', 'weekday']);
      for (const trial of selected) {
        assert.equal(trial.condition, 'discovery');
        const files = trial.staged.filter(item => item.kind === 'file');
        assert.deepEqual(
          files.map(item => item.path),
          ['.agents/skills/my-skill/SKILL.md']
        );
        const route = trial.scores.find(rule => rule.id.startsWith('skillUsed:'));
        assert.equal(route.id, 'skillUsed:' + (trial.scenario.id === 'format'));
      }
    }
  });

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
      for (const task of tasks) {
        const id = task.id;
        const turns = [task.prompt];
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
          for (const [path, fixture] of Object.entries(task.fixtures ?? task.files ?? {})) {
            const text = typeof fixture === 'string' ? fixture : fixture.text;
            assert.equal(files.get(path), hash('sha256', text), key + ' ' + path);
          }
          remaining.delete(key);
          sessions++;
          prompts += turns.length;
        }
      }
    }
    for (const [name, ids] of [
      [
        'writing-agent-evals',
        ['reuse', 'labels', 'first-suite', 'grader-only', 'controls', 'regrade', 'correction', 'builtins']
      ],
      [
        'skill-authoring',
        [
          'workshop',
          'decide',
          'loan-scope',
          'loan-notice',
          'new-skill',
          'skill-name',
          'reminder-subject',
          'offline-edit',
          'configured-project',
          'mid-task-handoff'
        ]
      ]
    ]) {
      for (const id of ids) {
        for (const alias of ['luna', 'astra']) {
          const key = 'skills/' + name + '/evals/cases.acp-evals.mjs#' + id + ':' + alias + ':discovery:1';
          const trial = remaining.get(key);
          assert.ok(trial, key);
          const activate = !['labels', 'decide', 'loan-notice', 'reminder-subject'].includes(id);
          assert.ok(
            trial.scores.some(rule => rule.id === 'skillUsed:' + activate),
            key
          );
          assert.ok(trial.scores.length > 1, key);
          remaining.delete(key);
          sessions++;
          prompts += id === 'correction' ? 2 : 1;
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
    const staged = new Set(trials[0].staged.map(entry => entry.path));
    const installed = '.agents/skills/writing-agent-evals/';
    assert.ok(staged.has(installed + 'references/acp-evals.md'));
    assert.ok(!staged.has(installed + 'README.md'), 'The checkout guide explains this correction.');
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
