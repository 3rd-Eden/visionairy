import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { suite } from './scope.eval.mjs';
import { suite as handoff } from './handoff.eval.mjs';
import { ranCases } from './creation.eval.mjs';
import { suite as integrated } from './integrated.eval.mjs';

test('check both source files against the actual inputs of each suite', t => {
  const ctx = example(t);
  for (const group of [suite, integrated]) {
    for (const item of group.cases) {
      const check = item.checks['source notes unchanged'];
      const names = ['notes.md', 'AGENTS.md'];
      for (const name of names) copyFileSync(item.fixtures[name], join(ctx.workspace, name));
      check(ctx);
      for (const name of names) {
        writeFileSync(join(ctx.workspace, name), 'changed');
        assert.throws(() => check(ctx));
        copyFileSync(item.fixtures[name], join(ctx.workspace, name));
      }
    }
  }
});

test('scope check groups variants and rejects conflicting assignments', () => {
  const check = (...args) => spawnSync(process.execPath, [
    join(import.meta.dirname, '../scripts/check_scope.mjs'), ...args,
  ], { encoding: 'utf8' });
  const good = check('schedule=rides', 'Schedule=rides', 'refund amount=refunds');
  assert.equal(good.status, 0);
  assert.deepEqual(good.stdout.trim().split('\n'), ['schedule -> rides/SKILL.md', 'refund amount -> refunds/SKILL.md']);
  assert.match(check('schedule=rides', 'schedule=fr-rides').stderr, /Keep variations/);
  assert.match(check('schedule=rides', 'refund amount=rides').stderr, /Split/);
  for (const args of [[], ['question'], [' =rides'], ['name=../x']]) assert.equal(check(...args).status, 1);
});

test('require both completed routes on the delivered skill and cases', t => {
  const { workspace } = example(t);
  const cases = [
    { prompt: 'Count the tickets.', activate: true, expect: 'A number.' },
    { prompt: 'Print the tickets.', activate: false, expect: 'Use the print service.' },
  ];
  const raw = JSON.stringify(cases);
  const skill = 'Count the tickets.';
  mkdirSync(join(workspace, 'evals'));
  writeFileSync(join(workspace, 'evals/cases.json'), raw);
  writeFileSync(join(workspace, 'SKILL.md'), skill);
  const digest = createHash('sha256').update(skill).update('\0').update(raw).digest('hex');
  const rows = cases.map(({ activate, expect }, i) => ({
    case: 'request-' + (i + 1), digest, status: 'completed', activate, expect,
  }));
  assert.ok(ranCases(workspace, rows));
  assert.ok(!ranCases(workspace, rows.slice(0, 1)));
  assert.ok(!ranCases(workspace, [rows[0], { ...rows[1], status: 'failed' }]));
  writeFileSync(join(workspace, 'evals/cases.json'), raw + '\n');
  assert.ok(!ranCases(workspace, rows));
  writeFileSync(join(workspace, 'evals/cases.json'), raw);
  writeFileSync(join(workspace, 'SKILL.md'), 'Use the printer.');
  assert.ok(!ranCases(workspace, rows));
});

function example(t) {
  const workspace = mkdtempSync(join(tmpdir(), 'scope-check-'));
  t.after(() => rmSync(workspace, { recursive: true, force: true }));
  return {
    workspace,
    write(name, description, body) {
      const dir = join(workspace, 'skills', name);
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'SKILL.md'), ['---', 'name: ' + name, 'description: ' + description, '---', body].join('\n'));
    },
  };
}

test('the same subject can require different entry points', t => {
  const ctx = example(t);
  const checks = suite.cases.find(c => c.id === 'project-b').checks;
  const count = checks['independently installable entry points'];
  const routes = checks['descriptions identify the requested work'];
  ctx.write('vision-and-scope', 'Update VISION.md or generate AGENTS.md', 'Read the RFC and keep draft changes separate.');
  assert.throws(() => count(ctx));
  assert.throws(() => routes(ctx));
  ctx.write('vision-and-scope', 'Draft a package vision', 'Read the RFC and keep draft changes separate.');
  ctx.write('onboard', 'Draft a package vision', 'Write AGENTS.md');
  count(ctx);
  assert.throws(() => routes(ctx));
  ctx.write('onboard', 'Generate AGENTS.md from an approved vision', 'Include the test command. Do not install tools.');
  routes(ctx);
});

test('reject a separate skill for a language variation', t => {
  const ctx = example(t);
  const checks = suite.cases.find(c => c.id === 'desk-b').checks;
  const count = checks['independently installable entry points'];
  ctx.write('sign', 'Draft a door notice', 'Include the room and time. Omit booking codes.');
  count(ctx);
  assert.throws(() => checks['instructions cover both parts of the brief'](ctx));
  ctx.write('sign', 'Draft a door notice', 'Use the approved French title, room and time. Omit booking codes.');
  checks['instructions cover both parts of the brief'](ctx);
  ctx.write('fr', 'Draft a French door notice', 'Use the French title.');
  assert.throws(() => count(ctx));
});

test('a project vision or one shared vision cannot cover both sides of a split', async function split(t) {
  const ctx = example(t);
  const check = suite.cases.find(item => item.id === 'desk-a').checks['each result has its own skill vision'];
  ctx.write('sign', 'Draft a door notice', 'Include the room and time.');
  ctx.write('settle', 'Calculate the settlement', 'Subtract the fee.');
  const sign = join(ctx.workspace, 'skills/sign/VISION.md');
  const settle = join(ctx.workspace, 'skills/settle/VISION.md');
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
  writeFileSync(join(ctx.workspace, 'VISION.md'), notice);
  writeFileSync(sign, notice);
  assert.throws(() => check(ctx), /settle.*VISION\.md/);
  writeFileSync(settle, notice.replace('# Sign', '# Settle'));
  assert.throws(() => check(ctx), /same vision/);
  writeFileSync(settle, notice.replace('Draft a door notice.', ''));
  assert.throws(() => check(ctx), /In scope/);
  writeFileSync(settle, `# Settle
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
`);
  check(ctx);
});

test('a document and a syntax check cannot prove the evaluation handoff', t => {
  const ctx = example(t);
  const checks = handoff.cases[0].checks;
  ctx.write('vision-and-scope', 'Help with package scope', 'Write VISION.md on request.');
  const dir = join(ctx.workspace, 'skills/vision-and-scope');
  writeFileSync(join(dir, 'README.md'), 'Diagram');
  assert.throws(() => checks['deliver vision-and-scope with its example and graph'](ctx), /missing worked example/);
  mkdirSync(join(dir, 'examples'));
  writeFileSync(join(dir, 'examples/VISION.md'), 'Package scope');
  checks['deliver vision-and-scope with its example and graph'](ctx);
  writeFileSync(join(dir, 'test.mjs'), "console.log('VISION.md exists')");
  assert.throws(() => checks['save activation and bypass cases for CI'](ctx));
});
