import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { copyFile, cp, mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';

const here = import.meta.dirname;
const run = promisify(execFile);

test('require fresh recordings of both revisions after each correction', async function comparison(t) {
  const project = await mkdtemp(join(tmpdir(), 'dock-card-'));
  t.after(() => rm(project, { recursive: true, force: true }));
  const cli = resolve(here, '../../../../node_modules/.bin/acp-evals');
  await Promise.all([
    ...[
      'acp-evals.config.mjs',
      'dispatch.acp-evals.mjs',
      'local-agent.mjs',
      'budget.json',
      'premium.json'
    ].map(file => copyFile(join(here, file), join(project, file))),
    cp(join(here, 'drafts'), join(project, 'drafts'), { recursive: true }),
    symlink(resolve(here, '../../../../node_modules'), join(project, 'node_modules'), 'dir'),
    mkdir(join(project, 'history'))
  ]);

  for (const edition of ['prior', 'corrected']) {
    await Promise.all(
      ['current', 'proposed'].map(async function capture(draft) {
        const options = { cwd: project, env: { ...process.env, DRAFT: draft, EDITION: edition } };
        const state = edition + '-' + draft;
        const bundle = (edition === 'prior' ? 'history/' : '') + draft + '.acp-bundle';
        await run(process.execPath, [cli, '--state', state, '--live', '--max-sessions', '8'], options);
        await run(process.execPath, [cli, 'export', '--state', state, '--out', bundle], options);
      })
    );
  }
  const [good, old] = await Promise.all(
    ['', 'history/'].map(async function compare(prefix) {
      const result = await run(
        process.execPath,
        [cli, 'compare', prefix + 'current.acp-bundle', prefix + 'proposed.acp-bundle', '--format', 'json'],
        { cwd: project }
      );

      return JSON.parse(result.stdout);
    })
  );
  async function verify(report) {
    await writeFile(join(project, 'evidence.json'), JSON.stringify(report));

    return run(process.execPath, [join(here, 'verify.mjs'), project]);
  }

  assert.match((await verify(good)).stdout, /Verified 16/);
  for (const side of ['before', 'after']) {
    const mixed = structuredClone(good);
    const door = mixed.matched.find(pair => pair[side].trialId.includes('#doors:'));
    const previous = old.matched.find(pair => pair[side].trialId === door[side].trialId);
    door[side] = previous[side];
    await assert.rejects(verify(mixed), /reused pre-correction recording/);
    for (const pair of mixed.matched)
      pair[side] = old.matched.find(row => row[side].trialId === pair[side].trialId)[side];
    await assert.rejects(verify(mixed), /reused pre-correction recording/);
  }
});
