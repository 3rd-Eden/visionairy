import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { destination, shellRead } from './evidence.mjs';
import { suite, unchanged } from './vision.eval.mjs';

function workspace(t) {
  const dir = mkdtempSync(join(tmpdir(), 'vision-grader-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('discovery prompts leave selection to the agent', () => {
  for (const item of suite.cases) assert.doesNotMatch(item.prompt, /visionairy|SKILL\.md/i);
});

test('shell reads need the successful skill output from the same call', () => {
  const call = { kind: 'execute', title: 'cat ' + destination + '/SKILL.md', status: 'completed', lines: [1, 2] };
  const events = ['first', ' second', 'unrelated'].map(data => ({ _meta: { terminal_output_delta: { data } } }));
  const read = overrides => shellRead([{ ...call, ...overrides }], events, 'first second');
  assert.ok(read({}));
  assert.equal(read({ status: 'failed' }), undefined);
  assert.equal(read({ title: 'cat RFC.md' }), undefined);
  assert.equal(read({ lines: [1, 3] }), undefined);
});

test('a valid final document cannot excuse another file change', t => {
  const dir = workspace(t);
  writeFileSync(join(dir, 'VISION.md'), '# Tint');
  unchanged(dir, {}, 'VISION.md');
  writeFileSync(join(dir, 'AGENTS.md'), 'extra');
  assert.throws(() => unchanged(dir, {}, 'VISION.md'), /AGENTS/);
});

test('scope checks distinguish neighboring sections and partial results', t => {
  const dir = workspace(t);
  const checks = suite.cases.find(item => item.id === 'create').checks;
  function check(inside, outside, name) {
    writeFileSync(join(dir, 'VISION.md'), '### In scope\n' + inside + '\n### Out of scope\n' + outside);
    checks[name]({ workspace: dir });
  }
  for (const name of ['contrast belongs to Tint', 'palette edits are outside Tint', 'deferred sync stays out of commitments'])
    check('Compute pairwise contrast', 'Edit the palette or sync it', name);
  assert.throws(() => check('Edit the palette', 'Check contrast', 'contrast belongs to Tint'));
  assert.throws(() => check('Contrast and sync', 'Palette edits', 'deferred sync stays out of commitments'));
  assert.throws(() => check('Contrast', '', 'palette edits are outside Tint'));
});
