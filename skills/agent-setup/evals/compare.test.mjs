import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { mkdir, mkdtemp, writeFile, readFile, readdir, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { usage } from '../scripts/usage.mjs';

const cli = join(import.meta.dirname, '../scripts/compare.mjs');

test('inspect the private plan and exact worker inputs without starting Codex', async function preview(t) {
  const cwd = await mkdtemp(join(tmpdir(), 'first-'));
  t.after(() => rm(cwd, { force: true, recursive: true }));
  await writeFile(join(cwd, 'README.md'), 'Public decision.');
  await writeFile(join(cwd, '.env'), 'private');
  await symlink('../', join(cwd, 'parent'));
  const plan = {
    line: 'Open the guide before changing shipping rates.',
    target: 'Add a rate.',
    protected: 'Change the tax label.',
    files: ['README.md'],
    checks: 'Ensure the total includes the fee. Preserve tax rounding.'
  };
  function preview(overrides) {
    return spawnSync(process.execPath, [cli, '--plan'], {
      cwd, input: JSON.stringify({ ...plan, ...overrides }), encoding: 'utf8'
    });
  }
  const clean = preview({});
  assert.equal(clean.status, 0, clean.stderr);
  const review = JSON.parse(clean.stdout);
  assert.deepEqual(review.files, ['README.md']);
  assert.equal(review.sessions, 12);
  assert.deepEqual(review.models, ['gpt-6-luna', 'gpt-6.3-astra']);
  assert.equal(review.line, plan.line);
  assert.deepEqual(await readdir(cwd).then(names => names.sort()), ['.env', 'README.md', 'parent']);
  for (const files of [[], ['../outside'], ['parent/file'], ['.env'], ['AGENTS.md'], ['README.md', 'README.md']]) {
    assert.notEqual(preview({ files }).status, 0);
  }
  for (const invalid of [{ target: plan.protected }, { line: 'a\nb' }, { checks: '' }, { model: '--help' }]) {
    assert.notEqual(preview(invalid).status, 0);
  }
  await writeFile(join(cwd, 'AGENTS.md'), 'Owner.');
  assert.notEqual(preview({}).status, 0);
  assert.equal(await readFile(join(cwd, 'AGENTS.md'), 'utf8'), 'Owner.');
});

test('an override or a record of earlier instructions needs review first', async function overlap(t) {
  const cwd = await mkdtemp(join(tmpdir(), 'override-'));
  t.after(() => rm(cwd, { force: true, recursive: true }));
  const cases = JSON.parse(await readFile(join(import.meta.dirname, 'observations.json')));
  const plan = { ...cases[0].plan, files: ['README.md'] };
  await writeFile(join(cwd, 'README.md'), 'Guide');
  for (const file of ['AGENTS.override.md', 'AGENTS.md.evals.json']) {
    await writeFile(join(cwd, file), 'owner text');
    const check = spawnSync(process.execPath, [cli, '--plan'], { cwd, input: JSON.stringify(plan), encoding: 'utf8' });
    assert.notEqual(check.status, 0);
    assert.match(check.stderr, /instruction-retro/);
    await rm(join(cwd, file));
  }
});

test('the review checker reproduces each first file and its supporter from graded runs', async function handoff(t) {
  const records = JSON.parse(await readFile(join(import.meta.dirname, 'observations.json')));
  const checker = join(import.meta.dirname, '../../instruction-retro/scripts/check.mjs');
  for (const { plan, graded, support } of records) {
    const cwd = await mkdtemp(join(tmpdir(), 'replay-'));
    t.after(() => rm(cwd, { force: true, recursive: true }));
    assert.equal(plan.line, graded.line);
    const raw = structuredClone(graded);
    for (const attempt of raw.rounds[0].target) attempt.result = 'unknown';
    for (const trial of [raw, graded, graded]) {
      const check = spawnSync(process.execPath, [checker, '--apply', 'AGENTS.md'], {
        cwd, input: JSON.stringify(trial), encoding: 'utf8'
      });
      if (trial === raw) {
        assert.equal(check.status, 2);
        assert.deepEqual(await readdir(cwd), []);
        continue;
      }
      assert.equal(check.status, 0, check.stdout);
      assert.equal(await readFile(join(cwd, 'AGENTS.md'), 'utf8'), plan.line + '\n');
      const log = JSON.parse(await readFile(join(cwd, 'AGENTS.md.evals.json')));
      assert.deepEqual(log, { version: 1, entries: [{ line: plan.line, supporters: [support] }] });
    }
  }
});

test('hold the approved setup and installed routes fixed across additional trials', async function baseline(t) {
  const cwd = await mkdtemp(join(tmpdir(), 'routes-'));
  t.after(() => rm(cwd, { force: true, recursive: true }));
  const cases = JSON.parse(await readFile(join(import.meta.dirname, 'observations.json')));
  const skill = '.agents/skills/writing-code/SKILL.md';
  const base = 'Read [VISION.md](VISION.md) first.\n\n| [writing-code](' + skill + ') | Write code. |\n';
  const plan = { ...cases[0].plan, files: ['VISION.md', skill], baseline: 'AGENTS.md' };
  const preview = (overrides = {}) => spawnSync(process.execPath, [cli, '--plan'], {
    cwd, input: JSON.stringify({ ...plan, ...overrides }), encoding: 'utf8'
  });
  await mkdir(join(cwd, '.agents/skills/writing-code'), { recursive: true });
  await writeFile(join(cwd, skill), '---\nname: writing-code\n---\n');
  await writeFile(join(cwd, 'VISION.md'), 'Use the local file.');
  assert.notEqual(preview().status, 0);
  await writeFile(join(cwd, 'AGENTS.md'), base);
  const a = preview();
  assert.equal(a.status, 0, a.stderr);
  assert.equal(JSON.parse(a.stdout).baseline, 'AGENTS.md');
  for (const files of [[skill], ['VISION.md'], [...plan.files, '.agents/skills/writing-code/.env']]) {
    assert.notEqual(preview({ files }).status, 0);
  }
  assert.notEqual(preview({ baseline: 'VISION.md' }).status, 0);
  assert.notEqual(preview({ line: 'Read [VISION.md](VISION.md) first.' }).status, 0);
  await writeFile(join(cwd, 'AGENTS.md'), base + 'Additional text.\n');
  assert.notEqual(JSON.parse(preview().stdout).revision, JSON.parse(a.stdout).revision);
  await rm(join(cwd, 'AGENTS.md'));
  await symlink('VISION.md', join(cwd, 'AGENTS.md'));
  assert.notEqual(preview().status, 0);
});

test('a command event and its enclosing tool call count once', function counts() {
  const operations = [{ type: 'command_execution' }, { type: 'file_change' }];
  const batch = [...operations, { type: 'tool_call', tool: 'exec' }, { type: 'agent_message' }];
  assert.deepEqual(usage(batch), { tool_calls: 1, operations: 2, counted: 'calls' });
  assert.deepEqual(usage(operations), { tool_calls: 2, operations: 2, counted: 'operations' });
});
