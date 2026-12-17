import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { promisify } from 'node:util';

const run = promisify(execFile);
const goal = join(import.meta.dirname, '../scripts/goal.mjs');
const tiers = join(import.meta.dirname, '../scripts/tiers.mjs');

async function workspace(t) {
  const cwd = await mkdtemp(join(tmpdir(), 'plan-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));

  return cwd;
}

describe('Coordinator handoff', { concurrency: true }, function handoff() {
  test('a fresh coordinator receives the current scope and revision', async function freshCoordinator(t) {
    const cwd = await workspace(t);
    const dir = 'plan/reader';
    const file = join(cwd, dir, 'GOAL.md');
    await mkdir(join(cwd, dir), { recursive: true });
    const instructions =
      '# Add the reader.\r\n\r\nRevision 2\r\nFinish when a caller reads the final zero.\r\n\r\nRead the job index.\r\n';
    await writeFile(file, instructions);
    const result = await run(process.execPath, [goal, dir], { cwd });
    assert.equal(
      result.stdout,
      '/goal Use $executing-agent-work with plan/reader/GOAL.md at revision 2. Add the reader. Delegate each implementation assignment to a fresh subagent without chat history. Select the cheapest eligible model and a supported reasoning effort for each first attempt. Finish when a caller reads the final zero. Report gaps and total cost.\n'
    );
    await writeFile(join(cwd, dir, 'README.md'), '## Run this plan\n\n```text\n' + result.stdout + '```\n');
    const check = [goal, dir, '--check'];
    assert.equal((await run(process.execPath, check, { cwd })).stdout, result.stdout);
    const readme = join(cwd, dir, 'README.md');
    await writeFile(readme, result.stdout.replace(/Delegate .*?Finish when/, 'Finish when'));
    await assert.rejects(run(process.execPath, check, { cwd }), { code: 1, stderr: /Replace the command/ });
    await writeFile(readme, result.stdout.replace('Use $executing-agent-work with', 'Read'));
    await assert.rejects(run(process.execPath, check, { cwd }), { code: 1, stderr: /Replace the command/ });
    await writeFile(readme, result.stdout);
    await writeFile(file, instructions.replace('Revision 2', 'Revision 3'));
    await assert.rejects(run(process.execPath, check, { cwd }), {
      code: 1,
      stdout: '',
      stderr: /Replace the command/
    });
  });

  test('explicit local and review scopes do not request workers', async function limited(t) {
    const cwd = await workspace(t);
    const file = join(cwd, 'GOAL.md');
    const header = '# Inspect the export\nRevision 1\nFinish when the decision is recorded.\n';
    for (const [mode, scope] of [
      ['local', 'Implement locally'],
      ['review', 'Do not implement']
    ]) {
      await writeFile(file, header + 'Execution ' + mode + '\n');
      const { stdout } = await run(process.execPath, [goal, '.'], { cwd });
      assert.ok(stdout.includes(scope));
      assert.doesNotMatch(stdout, /Delegate each/);
    }
    await writeFile(file, header + 'Execution locla\n');
    await assert.rejects(run(process.execPath, [goal, '.'], { cwd }), { code: 1, stdout: '' });
  });

  test('an incomplete or oversized objective produces no command', async function incomplete(t) {
    const cwd = await workspace(t);
    const file = join(cwd, 'GOAL.md');
    await writeFile(file, '# Review changes\nRevision 1\n');
    await assert.rejects(run(process.execPath, [goal, '.'], { cwd }), {
      code: 1,
      stdout: '',
      stderr: /Finish when/
    });
    await writeFile(file, '# Review changes\nRevision 1\nFinish when ' + 'x'.repeat(4000));
    await assert.rejects(run(process.execPath, [goal, '.'], { cwd }), {
      code: 1,
      stdout: '',
      stderr: /4,000/
    });
  });

  test('price groups keep deployment IDs, effort variants and access separate', async function prices(t) {
    const cwd = await workspace(t);
    const candidates = [
      { route: 'gateway', id: 'desk-a', model: 'gpt-6.2-sol', access: 'available' },
      { route: 'native', id: 'gpt-6-luna-low', access: 'available' },
      { route: 'native', id: 'gpt-6-luna-high', access: 'available' },
      { route: 'gateway', id: 'desk-b', model: 'gpt-6-luna', access: 'listed' },
      { route: 'gateway', id: 'desk-c', access: 'available' },
      { route: 'other', id: 'gpt-6-luna', access: 'denied' }
    ];
    await writeFile(join(cwd, 'models.json'), JSON.stringify({ candidates }));
    const { stdout } = await run(process.execPath, [tiers, 'models.json'], { cwd });
    const groups = JSON.parse(stdout);
    assert.deepEqual(Object.keys(groups.available), ['default', 'mid', 'unknown']);
    assert.deepEqual(
      groups.available.default.map(x => x.id),
      ['gpt-6-luna-low', 'gpt-6-luna-high']
    );
    assert.deepEqual(groups.available.mid, [{ route: 'gateway', id: 'desk-a', model: 'gpt-6.2-sol' }]);
    assert.deepEqual(groups.available.unknown, [{ route: 'gateway', id: 'desk-c' }]);
    assert.deepEqual(groups.listed.default, [{ route: 'gateway', id: 'desk-b', model: 'gpt-6-luna' }]);
    assert.deepEqual(groups.denied.default, [{ route: 'other', id: 'gpt-6-luna' }]);
  });

  test('an empty session catalog supplies no candidates and an incomplete record fails', async function incompleteCatalog(t) {
    const cwd = await workspace(t);
    const file = join(cwd, 'inventory.json');
    await writeFile(file, '{"candidates":[]}');
    const { stdout } = await run(process.execPath, [tiers, file], { cwd });
    assert.deepEqual(JSON.parse(stdout), { available: {}, listed: {}, denied: {} });
    await writeFile(file, '{"candidates":[{"id":"trial","route":"gateway"}]}');
    await assert.rejects(run(process.execPath, [tiers, file], { cwd }), {
      code: 1,
      stdout: '',
      stderr: /access/
    });
  });
});
