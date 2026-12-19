import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readdir, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';

const command = join(import.meta.dirname, '../scripts/check.mjs');
const { create: original, 'other-host': other } = JSON.parse(
  await readFile(join(import.meta.dirname, 'recordings.json'), 'utf8')
);
const run = promisify(execFile);

async function project(t) {
  const cwd = await realpath(await mkdtemp(join(tmpdir(), 'evidence-')));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const file = join(cwd, 'AGENTS.md');
  const log = file + '.evals.json';

  return {
    cwd, file, log,
    async apply(evidence, mode = '--apply') {
      const job = run(process.execPath, [command, mode, 'AGENTS.md'], { cwd });
      job.child.stdin.end(JSON.stringify(evidence));
      const result = await job.catch(err => err);

      return JSON.parse(result.stdout);
    },
    async read() { return readFile(file, 'utf8'); },
    async entries() { return JSON.parse(await readFile(log, 'utf8')).entries; }
  };
}

function retest(source, tag) {
  const data = structuredClone(source);
  for (const trial of data.rounds) {
    for (const r of [...trial.target, ...trial.protected]) r.session += tag;
    for (const r of trial.target) r.read = true;
  }

  return data;
}

test('bootstrap, repeat and a neutral editor review preserve the first gain', async function bootstrap(t) {
  const p = await project(t);
  await p.apply(other);
  assert.deepEqual(await readdir(p.cwd), []);
  await p.apply(original);
  const proof = await p.entries();
  assert.equal(proof[0].supporters[0].host, 'Codex');
  await p.apply(original);
  await p.apply(other);
  await p.apply(other, '--retire');
  assert.equal(await p.read(), original.line + '\n');
  assert.deepEqual(await p.entries(), proof);
});

test('all independent supporters must retire their own claim', async function multiple(t) {
  const p = await project(t);
  const second = structuredClone(other);
  second.rounds[0].target[0].read = false;
  await writeFile(p.file, '# Owner\r\nKeep this.\r\n');
  await p.apply(original);
  await p.apply(second);
  assert.equal((await p.entries())[0].supporters.length, 2);
  await p.apply(retest(original, 'new'), '--retire');
  assert.equal(await p.read(), '# Owner\r\nKeep this.\r\n' + original.line + '\r\n');
  await p.apply(retest(second, 'new'), '--retire');
  assert.equal(await p.read(), '# Owner\r\nKeep this.\r\n');
});

test('matching the model alone, a reused run, or a routine clean run cannot retire support', async function sameProfile(t) {
  const p = await project(t);
  await p.apply(original);
  await p.apply(retest(original, '-later'));
  await p.apply(retest(original, ''), '--retire');
  for (const key of ['host', 'model', 'discovery', 'task']) {
    const changed = retest(original, key);
    changed.profiles.codex[key] += '-other';
    await p.apply(changed, '--retire');
  }
  const different = retest(original, 'skill');
  different.activation = 'different';
  await p.apply(different, '--retire');
  const incomplete = retest(original, 'bad');
  incomplete.rounds[0].protected[0].result = 'timeout';
  await p.apply(incomplete, '--retire');
  assert.equal(await p.read(), original.line + '\n');
  await p.apply(retest(original, 'fresh'), '--retire');
  assert.equal(await p.read(), '');
});

test('manual text, altered or duplicated managed text and unknown records are preserved', async function ownership(t) {
  const p = await project(t);
  const manual = original.line + '\n';
  await writeFile(p.file, manual);
  await p.apply(original);
  await p.apply(retest(original, 'new'), '--retire');
  assert.equal(await p.read(), manual);
  assert.deepEqual(await readdir(p.cwd), ['AGENTS.md']);
  await writeFile(p.file, 'Owner note.\n');
  await p.apply(original);
  for (const text of ['Changed by owner.\n', manual.repeat(2)]) {
    await writeFile(p.file, text);
    await p.apply(original);
    await p.apply(retest(original, 'other'), '--retire');
    assert.equal(await p.read(), text);
  }
  await writeFile(p.file, manual);
  await writeFile(p.log, '{');
  await p.apply(retest(original, 'again'), '--retire');
  assert.equal(await p.read(), manual);
  assert.equal(await readFile(p.log, 'utf8'), '{');
});

test('a symlink cannot redirect a write to an unrelated file', async function redirect(t) {
  const p = await project(t);
  const target = join(p.cwd, 'notes');
  await writeFile(target, 'private');
  await symlink(target, p.file);
  await p.apply(original);
  assert.equal(await readFile(target, 'utf8'), 'private');
});

test('a failed protected check or lost activation cannot retire a line', async function protectTask(t) {
  const p = await project(t);
  await p.apply(original);
  const failed = retest(original, 'failed');
  failed.rounds[0].protected[1].result = 'deleted a setting';
  await p.apply(failed, '--retire');
  const missed = retest(original, 'miss');
  for (const run of missed.rounds[0].target) run.read = false;
  await p.apply(missed, '--retire');
  assert.equal(await p.read(), original.line + '\n');
});

test('a retest with a new gain records its supporter before any retirement', async function newSupport(t) {
  const p = await project(t);
  await p.apply(original);
  const second = structuredClone(other);
  second.rounds[0].target[0].read = false;
  await p.apply(second, '--retire');
  await p.apply(retest(original, 'late'), '--retire');
  assert.equal(await p.read(), original.line + '\n');
  assert.equal((await p.entries())[0].supporters[0].host, 'Claude Code');
});

test('relabeling different tasks cannot release earlier support', async function scenario(t) {
  const p = await project(t);
  await p.apply(original);
  const spoof = retest(original, 'different');
  for (const run of spoof.rounds[0].target) run.setup = 'another task';
  await p.apply(spoof, '--retire');
  assert.equal(await p.read(), original.line + '\n');
});

test('apply keeps the original proof even after a timeout, retirement needs complete evidence', async function partial(t) {
  const p = await project(t);
  const first = structuredClone(original);
  const late = retest(original, '-late').rounds[0];
  late.target[1].result = 'timeout';
  first.rounds.push(late);
  await p.apply(first);
  assert.equal(await p.read(), original.line + '\n');
  assert.equal((await p.entries())[0].supporters[0].sessions.length, 6);
  const later = retest(original, '-next');
  later.rounds.push(late);
  await p.apply(later, '--retire');
  assert.equal(await p.read(), original.line + '\n');
});

test('the same environment can support both discovery and cost', async function differentMeasures(t) {
  const p = await project(t);
  await p.apply(original);
  const cheaper = retest(original, '-tokens');
  delete cheaper.activation;
  cheaper.budget = { metric: 'tokens', max: 100, protectedMax: 20 };
  for (const run of cheaper.rounds[0].target) run.tokens = run.stage === 'added' ? 50 : 51;
  for (const run of cheaper.rounds[0].protected) run.tokens = 20;
  await p.apply(cheaper);
  assert.equal((await p.entries())[0].supporters.length, 2);
  await p.apply(retest(original, 'late'), '--retire');
  assert.equal(await p.read(), original.line + '\n');
  const steady = retest(cheaper, 'again');
  for (const run of steady.rounds[0].target) run.tokens = 50;
  await p.apply(steady, '--retire');
  assert.equal(await p.read(), '');
});

test('the first managed rule leaves the skill table and keeps its exact wording', async function section(t) {
  const p = await project(t);
  const router = '## Choose a skill\r\n\r\n| Skill | When |\r\n| --- | --- |\r\n| tests | Check behavior. |\r\n';
  await writeFile(p.file, router);
  await p.apply(original);
  await p.apply(original);
  const second = { ...original, line: 'Keep the paper report.' };
  await p.apply(second);
  assert.equal(await p.read(), router + '\r\n## Project rules\r\n\r\n' + original.line + '\r\n' + second.line + '\r\n');
  const entries = await p.entries();
  assert.deepEqual(entries.map(row => row.line), [original.line, second.line]);
});

async function interrupt(p) {
  const child = run(process.execPath, [
    '--permission', '--allow-fs-read=*', '--allow-fs-write=' + p.file,
    '--allow-fs-write=' + p.file + '.evals.lock', '--allow-fs-write=' + p.file + '.evals.lock/*', command, '--apply', 'AGENTS.md'
  ], { cwd: p.cwd });
  child.child.stdin.end(JSON.stringify(original));
  const result = await child.catch(error => error);
  assert.equal(JSON.parse(result.stdout).effect, 'blocked');
  assert.equal(await p.read(), original.line + '\n');
  await assert.rejects(readFile(p.log), { code: 'ENOENT' });
}

test('replay after an interrupted evidence write restores only the matching support', async function resume(t) {
  const p = await project(t);
  await interrupt(p);
  const unrelated = structuredClone(original);
  unrelated.profiles.codex.task = 'a different task';
  assert.equal((await p.apply(unrelated)).effect, 'blocked');
  assert.equal((await p.apply(original)).effect, 'recovered');
  assert.equal(await p.read(), original.line + '\n');
  const records = await p.entries();
  assert.equal(records.length, 1);
  assert.equal(records[0].supporters[0].host, original.profiles.codex.host);
  await p.apply(original);
  assert.deepEqual(await p.entries(), records);
  assert.deepEqual((await readdir(p.cwd)).sort(), ['AGENTS.md', 'AGENTS.md.evals.json']);
});

test('a later owner edit blocks automatic recovery', async function conflict(t) {
  const p = await project(t);
  await interrupt(p);
  const edited = original.line + '\nAn owner edit.\n';
  await writeFile(p.file, edited);
  assert.equal((await p.apply(original)).effect, 'blocked');
  assert.equal(await p.read(), edited);
  await assert.rejects(readFile(p.log), { code: 'ENOENT' });
});

test('incomplete comparisons cannot save unsupported evidence', async function invalid(t) {
  const p = await project(t);
  const incomplete = structuredClone(original);
  incomplete.rounds[0].protected.pop();
  assert.equal((await p.apply(incomplete)).decision, 'open');
  await p.apply(other);
  assert.deepEqual(await readdir(p.cwd), []);
});
