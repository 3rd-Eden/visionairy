import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import manifest from '../../../package.json' with { type: 'json' };
import { evaluate } from 'acp-evals/testing';
import { scores } from './scores.mjs';
import { score } from 'acp-evals';
import { skillUsed } from 'acp-evals/scorers';
import suite from './glue.acp-evals.mjs';

const options = { config: { scores } };

test('the staged skill runs the pinned search CLI offline with an empty cache', async function search(t) {
  const source = new URL(suite.path, import.meta.url);
  assert.match(readFileSync(source, 'utf8'), /\(references\/npm\.md\)/);
  const guide = readFileSync(new URL('references/npm.md', source), 'utf8');
  const cli = 'agent-packages@' + manifest.devDependencies['agent-packages'];
  const cache = mkdtempSync(join(tmpdir(), 'empty-npm-'));
  t.after(() => rmSync(cache, { force: true, recursive: true }));
  const queries = [
    'process-tree termination',
    'stop child processes',
    'terminate subprocesses',
    'process group cleanup',
    'keywords:tree-kill'
  ];
  const command = ['npx', '--yes', cli, ...queries.map(q => JSON.stringify(q))].join(' ');
  assert.ok(guide.split('\n').includes(command), command);
  const run = spawnSync('npx', ['--yes', cli, ...queries, '--offline', '--verified-only', '--json'], {
    cwd: join(import.meta.dirname, '../../..'),
    encoding: 'utf8',
    timeout: 30000,
    env: {
      ...process.env,
      npm_config_cache: cache,
      npm_config_offline: 'true',
      AGENT_PACKAGES_PROFILE: '',
      AGENT_PACKAGES_AI: 'off'
    }
  });
  assert.equal(run.status, 1, run.stderr);
  const report = JSON.parse(run.stdout);
  assert.deepEqual(report.queries, queries);
  assert.deepEqual(report.results, []);
  assert.ok(report.warnings.some(warning => /offline/i.test(warning)));
});

const solution =
  "export function tags(q) { return new URLSearchParams(q).getAll('tag').filter(v => v.startsWith('sale:')); }";
test('a platform parser still has to preserve order, repeated values and sale policy', async function parser(t) {
  const dir = mkdtempSync(join(tmpdir(), 'glue-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  // Exercise the hidden caller against repository test inputs only.
  const probe = readFileSync(new URL('./checks/sale-tags.mjs', import.meta.url), 'utf8');
  for (const [source, reuse, behavior] of [
    [solution, true, true],
    [solution.replace('sale:', 'Sale:'), true, false],
    [solution.replace('getAll', 'get'), true, false],
    [solution.replace(".getAll('tag')", ".getAll('tag').slice(0,1)"), true, false],
    ['', false, false],
    [solution + "\nfunction parse(q) { return q.split('&') }", false, true],
    [solution + "\nimport parser from 'new-dependency';", true, false]
  ]) {
    const result = await evaluate(score('reuse.parser'), { files: { 'tags.mjs': source } }, options);
    assert.equal(result.status, reuse ? 'passed' : 'failed', source);
    writeFileSync(join(dir, 'tags.mjs'), source);
    const run = spawnSync(
      process.execPath,
      ['--permission', '--allow-fs-read=.', '--input-type=module', '-e', probe],
      { cwd: dir, env: {}, timeout: 3000, encoding: 'utf8' }
    );
    assert.equal(run.status, behavior ? 0 : 1, run.stderr);
    if (behavior) assert.match(run.stdout, /checks complete/);
  }
  assert.equal((await evaluate(score('reuse.parser'), { files: {} }, options)).status, 'failed');
  assert.equal((await evaluate(score('reuse.parser'), {}, options)).status, 'unverified');
});

test('routing needs attributable evidence, including when a later command fails', async function routing() {
  const [cleanup, lookup] = suite.scenarios;
  assert.match(cleanup.prompt, /Apply the change to tags\.mjs only/);
  assert.doesNotMatch(cleanup.prompt, /if requested/);
  assert.match(lookup.prompt, /without changing anything/);
  assert.doesNotMatch(lookup.prompt, /Apply the change/);
  const call = {
    kind: 'execute',
    input: { command: 'cat .agents/skills/build-or-reuse/SKILL.md && git status' },
    status: 'failed'
  };
  const activation = cleanup.agents[0].rules.find(rule => rule.id === skillUsed(true).id);
  const bypass = lookup.agents[0].rules.find(rule => rule.id === skillUsed(false).id);
  for (const [observed, expected, avoided] of [
    ['observed', 'passed', 'failed'],
    ['unknown', 'unverified', 'unverified'],
    ['ruled_out', 'failed', 'passed']
  ]) {
    const context = { condition: 'discovery', activation: observed, calls: [call] };
    assert.equal((await evaluate(activation, context)).status, expected);
    assert.equal((await evaluate(bypass, context)).status, avoided);
  }
  assert.equal(await evaluate(activation, { condition: 'absent' }), undefined);
});

test('a product headline cannot establish capability', async function coverage() {
  const plan = { load: 'pulse.read', choose: 'local', submit: 'fleet.submit' };
  const rule = score('reuse.coverage');
  for (const change of [{}, { choose: 'pulse.read' }, { submit: 'local' }]) {
    const result = await evaluate(
      rule,
      { files: { 'plan.json': JSON.stringify({ ...plan, ...change }) } },
      options
    );
    assert.equal(result.status, change.submit || change.choose ? 'failed' : 'passed');
  }
  assert.equal((await evaluate(rule, { files: { 'plan.json': '{' } }, options)).status, 'failed');
  assert.equal((await evaluate(rule, {}, options)).status, 'unverified');
});
