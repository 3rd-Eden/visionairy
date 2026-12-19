import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import manifest from '../../../package.json' with { type: 'json' };
import { behavior, reuse, routing, suite } from './glue.eval.mjs';

test('the staged skill runs the pinned search CLI offline with an empty cache', t => {
  const { source } = suite.cases[0].instructions;
  /** @param {string} path - File in the staged skill. */
  const read = path => readFileSync(join(source, path), 'utf8');
  assert.match(read('SKILL.md'), /\(references\/npm\.md\)/);
  const guide = read('references/npm.md');
  const cli = 'agent-packages@' + manifest.devDependencies['agent-packages'];
  const cache = mkdtempSync(join(tmpdir(), 'empty-npm-'));
  t.after(() => rmSync(cache, { force: true, recursive: true }));
  const queries = ['process-tree termination', 'stop child processes', 'terminate subprocesses', 'process group cleanup', 'keywords:tree-kill'];
  const command = ['npx', '--yes', cli, ...queries.map(q => JSON.stringify(q))].join(' ');
  assert.ok(guide.split('\n').includes(command), command);
  const run = spawnSync('npx', ['--yes', cli, ...queries, '--offline', '--verified-only', '--json'], {
    cwd: join(import.meta.dirname, '../../..'), encoding: 'utf8', timeout: 30000,
    env: {
      ...process.env, npm_config_cache: cache, npm_config_offline: 'true',
      AGENT_PACKAGES_PROFILE: '', AGENT_PACKAGES_AI: 'off',
    },
  });
  assert.equal(run.status, 1, run.stderr);
  const report = JSON.parse(run.stdout);
  assert.deepEqual(report.queries, queries);
  assert.deepEqual(report.results, []);
  assert.ok(report.warnings.some(warning => /offline/i.test(warning)));
});

const solution = "export function tags(q) { return new URLSearchParams(q).getAll('tag').filter(v => v.startsWith('sale:')); }";
test('reuse alone cannot replace project policy', t => {
  const dir = mkdtempSync(join(tmpdir(), 'glue-'));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  const grade = code => {
    writeFileSync(join(dir, 'tags.mjs'), code);
    behavior(dir);
  };
  grade(solution);
  reuse(solution);
  assert.throws(() => grade(solution.replace('sale:', 'Sale:')));
  assert.throws(() => grade(solution.replace('getAll', 'get')));
  assert.throws(() => reuse(''));
  assert.throws(() => reuse(solution + "\nfunction parse(q) { return q.split('&') }"));
});
test('failed reads and unsolicited activation', () => {
  const call = {input: {command: 'cat .agents/skills/build-or-reuse/SKILL.md'}, status:'failed'};
  assert.throws(() => routing('unknown', [call], true));
  assert.throws(() => routing('observed', [], false));
  routing('unknown', [{...call, status:'completed'}], true);
});

test('a product headline cannot establish capability', async () => {
  const { coverage } = await import('./final.eval.mjs');
  const plan = { load: 'pulse.read', choose: 'local', submit: 'fleet.submit' };
  coverage(JSON.stringify(plan));
  assert.throws(() => coverage(JSON.stringify({...plan, choose:'pulse.read'})));
  assert.throws(() => coverage(JSON.stringify({...plan, submit:'local'})));
});

test('attribute a read to the shell that printed the staged skill before a later failure', () => {
  const read = { input: { command: 'cat .agents/skills/build-or-reuse/SKILL.md && git status' }, status: 'failed', lines: [1, 2] };
  const output = { _meta: { terminal_output_delta: { data: '---\nname: build-or-reuse\ndescription: Audit' } } };
  routing('unknown', [read], true, [null, output]);
  routing('unknown', [read], false, [null, null, output]);
  routing('unknown', [{ ...read, input: { command: 'cat ~/.agents/skills/build-or-reuse/SKILL.md' } }], false, [null, output]);
});

test('the cleanup authorizes one file and the lookup stays read-only', () => {
  const [cleanup, lookup] = suite.cases;
  assert.match(cleanup.prompt, /Apply the change to tags\.mjs only/);
  assert.doesNotMatch(cleanup.prompt, /if requested/);
  assert.match(lookup.prompt, /without changing anything/);
  assert.doesNotMatch(lookup.prompt, /Apply the change/);
});
