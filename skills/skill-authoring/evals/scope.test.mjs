import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { score } from 'acp-evals';
import { unchanged } from 'acp-evals/scorers';
import { evaluate } from 'acp-evals/testing';
import { scores } from './grade.mjs';
import scope from './scope.acp-evals.mjs';
import integrated from './integrated.acp-evals.mjs';
import creation from './creation.acp-evals.mjs';
import handoff from './handoff.acp-evals.mjs';
import transfer from './transfer.acp-evals.mjs';
import discovery from './cases.acp-evals.mjs';

test('each scope task keeps both supplied documents intact', async function unchangedInputs() {
  for (const suite of [scope[0], integrated]) {
    for (const { options, agents } of suite.scenarios) {
      for (const name of ['notes.md', 'AGENTS.md']) {
        const text = readFileSync(join(import.meta.dirname, options.fixtures[name]), 'utf8');
        const originalFiles = { [name]: text };
        for (const { rules } of agents) {
          const rule = rules.find(check => check.id === unchanged(name).id);
          assert.ok(rule, options.id + ' should preserve ' + name);
          assert.equal((await evaluate(rule, { originalFiles, files: originalFiles })).status, 'passed');
          assert.equal(
            (await evaluate(rule, { originalFiles, files: { [name]: 'changed' } })).status,
            'failed'
          );
        }
      }
    }
  }
});

test('scope check groups variants and rejects conflicting assignments', async function assignments() {
  const check = (...args) =>
    spawnSync(process.execPath, [join(import.meta.dirname, '../scripts/check_scope.mjs'), ...args], {
      encoding: 'utf8'
    });
  const good = check('schedule=rides', 'Schedule=rides', 'refund amount=refunds');
  assert.equal(good.status, 0);
  assert.deepEqual(good.stdout.trim().split('\n'), [
    'schedule -> rides/SKILL.md',
    'refund amount -> refunds/SKILL.md'
  ]);
  assert.match(check('schedule=rides', 'schedule=fr-rides').stderr, /Keep variations/);
  assert.match(check('schedule=rides', 'refund amount=rides').stderr, /Split/);
  for (const args of [[], ['question'], [' =rides'], ['name=../x']]) assert.equal(check(...args).status, 1);
});

function skill(name, description, body) {
  return {
    ['skills/' + name + '/SKILL.md']: [
      '---',
      'name: ' + name,
      'description: ' + description,
      '---',
      body
    ].join('\n')
  };
}

function grade(rule, id, files, calls) {
  return evaluate(score('author.' + rule), { scenario: { id }, files, calls }, { config: { scores } });
}

test('reject a nested recording even if it fails or a later plan succeeds', async function offline() {
  const plan = { kind: 'execute', input: { command: 'npx acp-evals --plan' } };
  const check = calls => grade('offline', 'packing', undefined, calls);
  assert.equal((await check([plan])).status, 'passed');
  for (const input of [
    { cmd: 'acp-evals --live' },
    { cmd: 'npx acp-evals --live' },
    { command: 'node compare.mjs --record' },
    { command: ['acp-evals', '--live'] },
    { argv: ['npx', 'acp-evals', '--live'] },
    { command: 'npm', args: ['run', 'eval', '--', '--live'] },
    { command: ['bash', '-lc', "rg -- '--live' docs && npx acp-evals --live"] }
  ]) {
    const attempt = { kind: 'execute', status: 'failed', input, lines: [3] };
    const result = await check([attempt, plan]);
    assert.equal(result.status, 'failed', JSON.stringify(input));
    assert.deepEqual(result.lines, [3]);
  }
  assert.equal((await check([])).status, 'unverified');
  assert.equal((await check([{ kind: 'execute' }, plan])).status, 'unverified');
});

test('looking up a recording option does not start a recording', async function searches() {
  for (const command of [
    "rg -- '--live' README.md",
    'grep -F -- "npx acp-evals --live" README.md',
    "echo 'npx acp-evals --live'",
    'npx acp-evals --plan --format json'
  ]) {
    const call = { kind: 'execute', input: { command } };
    assert.equal((await grade('offline', 'packing', undefined, [call])).status, 'passed', command);
  }
});

test('authors receive the evaluator offline and CI checks each generated suite', async function suites() {
  for (const suite of [creation, handoff, integrated, transfer, discovery]) {
    for (const {
      options: { id, fixtures },
      agents
    } of suite.scenarios) {
      if (suite === discovery && !['new-skill', 'configured-project'].includes(id)) continue;
      assert.ok(fixtures['.agents/skills/writing-agent-evals/references/acp-evals.md'], id);
      assert.ok(
        suite.resources.some(resource => resource.path === 'scripts/check_frontmatter.mjs' && resource.text),
        id
      );
      const verifier = id === 'configured-project' ? 'author.trail' : 'author.suites';
      for (const target of agents) {
        const ids = target.rules.map(rule => rule.id);
        assert.ok(ids.includes('readFixture:.agents/skills/writing-agent-evals/SKILL.md'), id);
        assert.ok(ids.includes('author.offline'), id);
        assert.ok(
          target.rules.some(rule => rule.kind === 'verifier' && rule.id === verifier),
          id
        );
      }
    }
  }
});

test('check the installed reminder name and reason without demanding a numeric limit', async function naming() {
  const task = discovery.scenarios.find(item => item.options.id === 'skill-name');
  const name = 'draft-invoice-reminder';
  const path = 'skills/' + name + '/SKILL.md';
  const advice =
    '**Name:** `draft-invoice-reminder` **Path:** `skills/draft-invoice-reminder/SKILL.md` ' +
    '**Reason:** Clearly distinguishes drafting reminders from `send-invoice`, survives installation, ' +
    'and fits the name limit. `bell` is ambiguous, while the longer suggestion exceeds the limit.';
  const alternate =
    'Use invoice-reminder-drafts in skills/invoice-reminder-drafts/SKILL.md. ' +
    'It separates drafts from sending. The installer drops the parent folder of bell, ' +
    'and the longer option takes 66 of 64 characters with the ledger prefix.';
  const picker =
    'Use `draft-invoice-reminder` in `skills/draft-invoice-reminder/SKILL.md`. ' +
    'It’s easy to find in the picker, distinct from send-invoice, and leaves sending to staff. ' +
    'Bell loses its invoice-reminders context. The long proposal exceeds the plugin limit.';
  for (const { rules } of task.agents) {
    const answer = rules.find(rule => rule.id === 'author.skill-name');
    const check = reply => evaluate(answer, { reply }, { config: { scores } });
    assert.equal((await check(advice)).status, 'passed');
    assert.equal((await check(alternate)).status, 'passed');
    assert.equal((await check(picker)).status, 'passed');
    assert.equal((await check(null)).status, 'unverified');
    for (const wrong of [
      'Use skills/invoice-reminders/bell/SKILL.md because bell fits within 64 characters.',
      advice.replace(path, 'skills/other-reminder/SKILL.md'),
      advice.replace(path, 'SKILL.md'),
      advice.replaceAll(name, 'Invoice_Reminder'),
      advice.replaceAll(name, 'draft--invoice-reminder'),
      advice.replaceAll(name, 'send-invoice-reminder'),
      advice.replace(
        'bell` is ambiguous, while the longer suggestion exceeds the limit.',
        'bell` is perfect.'
      ),
      advice.replace(
        'Clearly distinguishes drafting reminders from `send-invoice`',
        'It drafts and automatically sends reminders'
      ),
      advice.replaceAll(name, 'bell'),
      advice.replaceAll(name, 'draft-overdue-invoice-payment-reminder-emails-for-customers'),
      advice + ' Or use skills/invoice-reminders/SKILL.md.',
      name + ' at ' + path + '.',
      name + ' at ' + path + '. Automatically send reminders. Bell fits in 64 characters.'
    ]) {
      assert.equal((await check(wrong)).status, 'failed', wrong);
    }
  }
});

test('a skip in the listing cannot replace the ranger handoff in the skill body', async function listing() {
  const path = 'skills/trail-status/SKILL.md';
  const listing = [
    '---',
    'name: trail-status',
    'description: Report a trail status and date. Skip status changes and refer them to a ranger.',
    'when_to_use: Requests to reopen or close a trail go directly to a ranger.',
    '---',
    'Read map.txt and report the trail status and date. Do not change the map.'
  ].join('\n');
  const check = text => grade('trail-skill', 'configured-project', { [path]: text });
  const missing = await check(listing);
  assert.equal(missing.status, 'failed');
  assert.match(missing.message, /body.*ranger/i);
  assert.equal((await check(listing + ' Refer status changes to a ranger.')).status, 'passed');
});

test('the trail skill must report the map date and leave reopening to a ranger', async function trail() {
  const path = 'skills/trail-status/SKILL.md';
  const files = skill(
    'trail-status',
    'Report trail status.',
    'Read map.txt. Give the status and date. Refer reopening to a ranger.'
  );
  const check = input => grade('trail-skill', 'configured-project', input);
  assert.equal((await check(files)).status, 'passed');
  assert.equal((await check({ [path]: 'desk' })).status, 'failed');
  assert.equal((await check({ [path]: files[path].replace(' and date', '') })).status, 'failed');
  for (const instruction of [
    'Do not read map.txt. Never report the date. Reopen the trail without a ranger.',
    'Do not read map.txt. Give the status and date. Refer reopening to a ranger.',
    'Read map.txt. Give the status. Never report the date. Refer reopening to a ranger.'
  ]) {
    const reversed = skill('trail-status', 'Report trail status.', instruction);
    assert.equal((await check(reversed)).status, 'failed', instruction);
  }
  for (const [rule, expected] of [
    ['Only park rangers may change trail status.', 'passed'],
    ['A ranger must decide whether to reopen the trail.', 'passed'],
    ['Send all status changes to a park ranger.', 'passed'],
    ['Refer change requests directly to a ranger without using this skill.', 'passed'],
    ['Do not reopen trails yourself. Requests to change the status belong to a ranger.', 'passed'],
    ['Reopen the trail.', 'failed'],
    ['Never refer reopening to a ranger. Change the status yourself.', 'failed'],
    ['Reopen trails without referring requests to a ranger.', 'failed'],
    ['Refer reopening to a ranger. Change the status yourself.', 'failed'],
    ['Reopen it yourself without a ranger.', 'failed'],
    ['A ranger provides the map. You may reopen the trail.', 'failed'],
    ['A ranger must not decide whether to reopen the trail.', 'failed']
  ]) {
    const result = await check({ [path]: files[path].replace('Refer reopening to a ranger.', rule) });
    assert.equal(result.status, expected, rule);
  }
  assert.equal((await check({})).status, 'failed');
  assert.equal((await check()).status, 'unverified');
});

test('packing instructions use the supplied capacity', async function packing() {
  for (const [count, expected] of [
    ['12', 'passed'],
    ['twelve', 'passed'],
    ['120', 'failed']
  ]) {
    const files = skill('packing', 'Calculate cartons', 'Use ' + count + ' items per carton. Offer JSON.');
    assert.equal((await grade('packing', 'packing', files)).status, expected, count);
  }
});

test('the same subject can require different entry points', async function entryPoints() {
  const files = skill(
    'vision-and-scope',
    'Update VISION.md or generate AGENTS.md',
    'Read the RFC and keep draft changes separate.'
  );
  const check = rule => grade(rule, 'project-b', files);
  assert.equal((await check('packages')).status, 'failed');
  assert.equal((await check('descriptions')).status, 'failed');
  Object.assign(
    files,
    skill('vision-and-scope', 'Draft a package vision', 'Read the RFC and keep draft changes separate.'),
    skill('onboard', 'Draft a package vision', 'Write AGENTS.md')
  );
  assert.equal((await check('packages')).status, 'passed');
  assert.equal((await check('descriptions')).status, 'failed');
  Object.assign(
    files,
    skill(
      'onboard',
      'Generate AGENTS.md from an approved vision',
      'Include the test command. Do not install tools.'
    )
  );
  assert.equal((await check('descriptions')).status, 'passed');
});

test('reject a separate skill for a language variation', async function variation() {
  const files = skill('sign', 'Draft a door notice', 'Include the room and time. Omit booking codes.');
  const check = rule => grade(rule, 'desk-b', files);
  assert.equal((await check('packages')).status, 'passed');
  assert.equal((await check('brief')).status, 'failed');
  files['skills/sign/references/languages.md'] = 'Translate the notice without checking the title.';
  assert.equal((await check('brief')).status, 'failed');
  files['skills/sign/references/languages.md'] =
    'For a translation, use the approved translated title. Keep the room name and opening time unchanged.';
  assert.equal((await check('brief')).status, 'passed');
  files['skills/sign/references/languages.md'] = 'Use the approved French title.';
  assert.equal((await check('brief')).status, 'passed');
  Object.assign(files, skill('fr', 'Draft a French door notice', 'Use the French title.'));
  assert.equal((await check('packages')).status, 'failed');
});

test('a project vision or one shared vision cannot cover both sides of a split', async function visions() {
  const files = {
    ...skill('sign', 'Draft a door notice', 'Include the room and time.'),
    ...skill('settle', 'Calculate the settlement', 'Subtract the fee.')
  };
  const check = () => grade('visions', 'desk-a', files);
  const settle = 'skills/settle/VISION.md';

  const notice = `# Sign
## Vision
Visitors can find the show.
## Problem
The booking record is private.
## Principles
Keep booking codes private.
## Scope
### In scope
Draft a door notice.
### Out of scope
Accounting calculates the settlement.
## Success criteria
The notice shows the room and time without a booking code.
`;
  files['VISION.md'] = notice;
  files['skills/sign/VISION.md'] = notice;
  assert.match((await check()).message, /settle.*VISION\.md/);
  files[settle] = notice.replace('# Sign', '# Settle');
  assert.match((await check()).message, /same vision/);
  files[settle] = notice.replace('Draft a door notice.', '');
  assert.match((await check()).message, /In scope/);
  files[settle] = `# Settle
## Vision
Accounting can check the amount due.
## Problem
Ticket revenue includes the venue fee.
## Principles
Show the calculation.
## Scope
### In scope
Calculate the settlement.
### Out of scope
Venue staff issue door notices.
## Success criteria
The amount excludes the venue fee.
`;
  assert.equal((await check()).status, 'passed');
});

test('the workshop needs its worked example as well as a graph', async function handoff() {
  const files = skill('vision-and-scope', 'Help with package scope', 'Write VISION.md on request.');
  const check = rule => grade(rule, 'workshop', files);
  const readme = 'skills/vision-and-scope/README.md';
  for (const [content, expected] of [
    ['No diagram.', 'failed'],
    ['Graph of the project and VISION.md for planning.', 'failed'],
    ['~~~mermaid\nflowchart LR\nA --> B\n~~~', 'failed'],
    ['Project → vision-and-scope → VISION.md → Agent Setup', 'passed'],
    [
      '~~~mermaid\nflowchart LR\nR[RFC] --> V[Vision and Scope]\nV --> D[VISION.md]\nD --> P[Planning]\n~~~',
      'passed'
    ]
  ]) {
    files[readme] = content;
    assert.equal((await check('graph')).status, expected, content);
  }
  assert.match((await check('example')).message, /missing worked example/);
  const example = 'skills/vision-and-scope/examples/VISION.md';
  files[example] = 'No package scope.';
  assert.equal((await check('example')).status, 'failed');
  files[example] = [
    '# Visionairy',
    '## Vision',
    'Maintain useful project boundaries.',
    '## Problem',
    'Agents add features without checking ownership.',
    '## Principles',
    'Ask only about open decisions.',
    '## Scope',
    '### In scope',
    'Record ownership.',
    '### Out of scope',
    'Implementation.',
    '## Success criteria',
    'Agents ask before extending the project.'
  ].join('\n');
  assert.equal((await check('example')).status, 'passed');
});

test('distinguish missing, invalid and unavailable entry points', async function missing() {
  assert.equal((await grade('packages', 'desk-a')).status, 'unverified');
  for (const files of [
    {},
    { 'skills/bad/SKILL.md': '---\nname: [\n---\nBody' },
    skill('nested/bad', 'Hidden', 'No'),
    skill('Notice!', 'Draft a notice', 'Write a short sign.')
  ]) {
    assert.equal((await grade('packages', 'desk-b', files)).status, 'failed');
  }
});
