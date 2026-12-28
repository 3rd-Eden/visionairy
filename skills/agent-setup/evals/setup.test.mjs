import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, glob, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';

const skills = join(import.meta.dirname, '../..');
const attention = JSON.parse(await readFile(join(import.meta.dirname, 'attention.json')));
const disclosure = JSON.parse(await readFile(join(import.meta.dirname, 'disclosure.json')));
const scripts = join(skills, 'agent-setup/scripts');

async function project(t) {
  const root = await mkdtemp(join(tmpdir(), 'first-visit-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const cwd = join(root, 'project');
  const folder = join(cwd, '.agents/skills');
  const installed = join(folder, 'agent-setup/scripts');
  const script = join(installed, 'setup.mjs');
  await mkdir(installed, { recursive: true });
  await Promise.all(
    ['setup.mjs', 'renderer.mjs', 'template.mjs', 'routes.json', 'maintenance.mjs'].map(name =>
      copyFile(join(scripts, name), join(installed, name))
    )
  );

  return {
    cwd, folder, root,
    run(...args) {
      return spawnSync(process.execPath, [script, ...args], { cwd, env: { ...process.env, HOME: root }, encoding: 'utf8' });
    },
    async install(name) {
      await mkdir(join(folder, name), { recursive: true });
      await copyFile(join(skills, name, 'SKILL.md'), join(folder, name, 'SKILL.md'));
    }
  };
}

test('the first file links the live vision and every shipped skill once', async function full(t) {
  const { cwd, run, install } = await project(t);
  const names = await Array.fromAsync(glob('*/SKILL.md', { cwd: skills }), dirname);
  for (const name of names) await install(name);
  await writeFile(join(cwd, 'VISION.md'), 'A project decision that may change.');
  const preview = run('--plan');
  assert.equal(preview.status, 0, preview.stderr);
  assert.deepEqual((await readdir(cwd)).sort(), ['.agents', 'VISION.md']);
  const result = run('--apply');
  assert.equal(result.status, 0, result.stderr);
  const text = await readFile(join(cwd, 'AGENTS.md'), 'utf8');
  assert.equal(text, preview.stdout);
  assert.match(text, /^Read \[VISION.md\]\(VISION.md\) before/);
  const instructions = text.split('\n\n## Choose a skill')[0].split('\n\n').at(-1);
  const root = await readFile(join(skills, '../AGENTS.md'), 'utf8');
  const fallback = await readFile(join(skills, 'agent-setup/references/setup.md'), 'utf8');
  assert.match(instructions, /read and follow `walkthrough` before asking/);
  assert.ok(root.includes('\n\n' + instructions + '\n\n## Choose a skill'));
  assert.ok(fallback.includes('\n' + instructions + '\n```'));
  assert.doesNotMatch(text, /A project decision|\/Users\/|\$HOME|\.codex\/plugins/);
  for (const name of names) assert.equal(text.split('](' + '.agents/skills/' + name + '/SKILL.md)').length, 2, name);
  assert.equal(text.match(/\/SKILL.md\)/g).length, names.length);
  assert.match(text, /agent-setup\/SKILL.md\).*first AGENTS.md/);
  assert.match(text, /instruction-retro\/SKILL.md\).*existing/);
  assert.deepEqual((await readdir(cwd)).sort(), ['.agents', '.visionairy', 'AGENTS.md', 'VISION.md']);
  await writeFile(join(cwd, 'AGENTS.md'), text + 'Send only the final result.\n');
  assert.notEqual(run('--apply').status, 0);
  assert.equal(await readFile(join(cwd, 'AGENTS.md'), 'utf8'), text + 'Send only the final result.\n');
});

test('partial install and plugin routes use only available names and portable links', async function subset(t) {
  const { cwd, folder, root, run, install } = await project(t);
  await install('writing-code');
  await mkdir(join(folder, 'unrelated'));
  await writeFile(join(folder, 'unrelated/SKILL.md'), '---\nname: unrelated\n---\n');
  const output = run('--apply');
  assert.equal(output.status, 0, output.stderr);
  const text = await readFile(join(cwd, 'AGENTS.md'), 'utf8');
  assert.match(text, /\[writing-code\]\(.agents\/skills\/writing-code\/SKILL.md\)/);
  assert.match(text, /^Put completed work, verification receipts and background first inside a raw `<details>` and `<summary>` disclosure/);
  assert.deepEqual(text.split('\n').slice(1, 3), [attention.line, disclosure.line]);
  assert.doesNotMatch(text, /VISION\.md|writing-tests|walkthrough|unrelated/);
  const remote = spawnSync(process.execPath, [join(folder, 'agent-setup/scripts/setup.mjs'), '--plan'], {
    cwd: root, env: { ...process.env, HOME: root }, encoding: 'utf8'
  });
  assert.equal(remote.status, 0, remote.stderr);
  assert.match(remote.stdout, /`writing-code`/); // The invoked host installation supplies its sibling catalog.
  assert.doesNotMatch(remote.stdout, /\.agents\/|unrelated|\/private\//);
});

test('a task folder keeps the skill name, handoff path and maintenance baseline', async function nested(t) {
  const { cwd, folder, run, install } = await project(t);
  const source = 'review-corrections/instruction-retro/SKILL.md';
  await Promise.all([
    install('planning-agent-work'),
    mkdir(join(folder, 'review-corrections/instruction-retro'), { recursive: true })
  ]);
  await copyFile(join(skills, 'instruction-retro/SKILL.md'), join(folder, source));
  const preview = run('--plan');
  assert.equal(preview.status, 0, preview.stderr);
  assert.ok(preview.stdout.includes('[instruction-retro](.agents/skills/' + source + ')'));
  assert.ok(preview.stdout.includes('read .agents/skills/' + source + ' first'));
  assert.equal(run('--apply').stdout, preview.stdout);
  const command = [join(scripts, 'maintain.mjs'), '--check'];
  const current = spawnSync(process.execPath, command, { cwd, encoding: 'utf8' });
  assert.equal(current.status, 0, current.stdout);
  await install('instruction-retro');
  const duplicate = spawnSync(process.execPath, command, { cwd, encoding: 'utf8' });
  assert.equal(duplicate.status, 2);
  assert.match(duplicate.stdout, /Ambiguous skill sources: instruction-retro/);
  assert.equal(await readFile(join(cwd, 'AGENTS.md'), 'utf8'), preview.stdout);
});

test('missing inputs, overrides, old evidence and links do not invite an overwrite', async function preserve(t) {
  const { cwd, root, run } = await project(t);
  assert.equal(run('--apply').status, 0);
  assert.deepEqual(await readdir(cwd), ['.agents']);
  await writeFile(join(cwd, 'VISION.md'), 'Keep the package offline.');
  for (const file of ['AGENTS.override.md', 'AGENTS.md.evals.json']) {
    await writeFile(join(cwd, file), 'owner text');
    assert.notEqual(run('--apply').status, 0);
    await rm(join(cwd, file));
  }
  await symlink(join(root, 'absent'), join(cwd, 'AGENTS.md'));
  assert.notEqual(run('--apply').status, 0);
  await rm(join(cwd, 'AGENTS.md'));
  const result = run('--apply');
  assert.equal(result.status, 0, result.stderr);
  const visionOnly = await readFile(join(cwd, 'AGENTS.md'), 'utf8');
  assert.equal(visionOnly, attention.baseline + attention.line + '\n' + disclosure.line + '\n');
  assert.doesNotMatch(visionOnly, /walkthrough|## Choose a skill/);
});

test('replay the full installation, add a measured rule once and retain the defaults', async function replay(t) {
  const { cwd, run, install } = await project(t);
  const { vision, graded, skills: names } = JSON.parse(await readFile(join(import.meta.dirname, 'first-run.json')));
  // Keep the original discovery profile in the evidence. Install its current counterpart.
  for (const name of names) await install(name === 'agent-instructions' ? 'instruction-retro' : name);
  await writeFile(join(cwd, 'VISION.md'), vision);
  const preview = run('--apply');
  assert.equal(preview.status, 0, preview.stderr);
  assert.equal(preview.stdout.match(/\/SKILL.md\)/g).length, names.length);

  const checker = join(skills, 'instruction-retro/scripts/check.mjs');
  for (const metric of ['tool_calls', 'tokens', 'tokens']) {
    const score = spawnSync(process.execPath, [checker, '--apply', 'AGENTS.md'], {
      cwd, input: JSON.stringify({ ...graded, budget: { metric } }), encoding: 'utf8'
    });
    assert.equal(score.status, 0, score.stdout);
    const model = JSON.parse(score.stdout).models[graded.models[0]];
    assert.equal(model.signals, 1);
    assert.equal(model.gains, Number(metric === 'tokens'));
  }
  const doc = await readFile(join(cwd, 'AGENTS.md'), 'utf8');
  assert.equal(doc, preview.stdout + '\n## Project rules\n\n' + graded.line + '\n');
  const log = JSON.parse(await readFile(join(cwd, 'AGENTS.md.evals.json')));
  assert.equal(log.entries.length, 1);
  assert.equal(log.entries[0].line, graded.line);
  assert.deepEqual(log.entries[0].supporters.map(item => item.measure), ['budget:tool_calls', 'budget:tokens']);
  assert.notEqual(run('--apply').status, 0);
  assert.equal(await readFile(join(cwd, 'AGENTS.md'), 'utf8'), doc);
});

test('route recorded developer research and README editing to separate skills', async function discovery(t) {
  const { run, install } = await project(t);
  await install('synthetic-developer-testing');
  await install('project-marketing');
  const preview = run('--plan');
  assert.equal(preview.status, 0, preview.stderr);
  const routes = preview.stdout.split('\n');
  const study = routes.find(row => row.startsWith('| [synthetic-developer-testing]'));
  assert.match(study, /study notes/i);
  assert.match(study, /recorded sessions/i);
  assert.match(study, /choose packages/i);
  assert.match(routes.find(row => row.startsWith('| [project-marketing]')), /README/);
});
