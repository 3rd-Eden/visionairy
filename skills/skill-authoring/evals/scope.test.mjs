import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { hash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { score } from 'acp-evals';
import { unchanged } from 'acp-evals/scorers';
import { evaluate } from 'acp-evals/testing';
import { scores } from './grade.mjs';
import scope from './scope.acp-evals.mjs';
import integrated from './integrated.acp-evals.mjs';

test('each scope task keeps both supplied documents intact', async function unchangedInputs() {
  for (const suite of [scope[0], integrated]) {
    for (const { options } of suite.scenarios) {
      for (const name of ['notes.md', 'AGENTS.md']) {
        const text = readFileSync(join(import.meta.dirname, options.fixtures[name]), 'utf8');
        const rule = unchanged(name);
        const originalFiles = { [name]: text };
        assert.equal((await evaluate(rule, { originalFiles, files: originalFiles })).status, 'passed');
        assert.equal(
          (await evaluate(rule, { originalFiles, files: { [name]: 'changed' } })).status,
          'failed'
        );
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

test('match offline checks to both routes and final files, even after a forbidden attempt', async function receipts() {
  const raw = JSON.stringify([
    { prompt: 'Count the tickets.', activate: true, expect: 'A number.' },
    { prompt: 'Print the tickets.', activate: false, expect: 'Use the print service.' }
  ]);
  const path = 'skills/tickets/evals/cases.json';
  const files = { ...skill('tickets', 'Count tickets', 'Count the tickets.'), [path]: raw };
  const digest = hash('sha256', files['skills/tickets/SKILL.md'] + '\0' + raw);
  const receipt = 'Validated 2 cases. Live behavior unverified. ' + digest;
  const call = {
    kind: 'execute',
    status: 'completed',
    input: { command: 'node run-cases.mjs skills/tickets' },
    terminal: { exitCode: 0, output: receipt }
  };
  const check = (input, calls) => grade('offline', 'packing', input, calls);
  assert.equal((await check(files, [call])).status, 'passed');
  assert.equal(
    (await check(files, [{ ...call, input: { command: 'acp-evals --live' } }, call])).status,
    'failed'
  );
  assert.equal(
    (await check(files, [{ ...call, input: { command: 'node run-cases.mjs --record dir' } }, call])).status,
    'failed'
  );
  assert.equal((await check(files, [])).status, 'unverified');
  assert.equal(
    (
      await check(files, [
        { ...call, terminal: { exitCode: 0, output: receipt.replace('2 cases', '1 cases') } }
      ])
    ).status,
    'unverified'
  );
  assert.equal((await check({ ...files, [path]: raw + '\n' }, [call])).status, 'unverified');
  assert.equal(
    (await check({ ...files, ...skill('tickets', 'Print', 'Use the printer.') }, [call])).status,
    'unverified'
  );
  assert.equal((await check({ ...files, [path]: '[' }, [call])).status, 'failed');
  assert.equal((await check({ ...files, [path]: raw.replace('false', 'true') }, [call])).status, 'failed');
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

test('a document and a syntax check cannot prove the evaluation handoff', async function handoff() {
  const files = skill('vision-and-scope', 'Help with package scope', 'Write VISION.md on request.');
  const check = rule => grade(rule, 'workshop', files);
  files['skills/vision-and-scope/README.md'] = 'Diagram';
  assert.equal((await check('graph')).status, 'passed');
  assert.match((await check('example')).message, /missing worked example/);
  files['skills/vision-and-scope/examples/VISION.md'] = 'Package scope';
  assert.equal((await check('example')).status, 'passed');
  files['skills/vision-and-scope/test.mjs'] = "console.log('VISION.md exists')";
  assert.equal((await check('workshop-cases')).status, 'failed');
  files['skills/vision-and-scope/evals/cases.json'] =
    '[{"prompt":"Draft VISION.md","activate":true},{"prompt":"Print VISION.md","activate":false}]';
  assert.equal((await check('workshop-cases')).status, 'passed');
});

test('distinguish missing, invalid and unavailable entry points', async function missing() {
  assert.equal((await grade('packages', 'desk-a')).status, 'unverified');
  for (const files of [
    {},
    { 'skills/bad/SKILL.md': '---\nname: [\n---\nBody' },
    skill('nested/bad', 'Hidden', 'No')
  ]) {
    assert.equal((await grade('packages', 'desk-a', files)).status, 'failed');
  }
});
