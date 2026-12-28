import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { score } from 'acp-evals';
import { exists, onlyChanges, readFixture } from 'acp-evals/scorers';
import { evaluate } from 'acp-evals/testing';
import { scores } from './scores.mjs';
import suite from './handoff.acp-evals.mjs';
import { verifiers } from './verifiers.mjs';
import { cases } from './handoff-cases.mjs';

const options = { config: { scores } };

const owner = 'skills/build-or-reuse/SKILL.md';
const provider = 'acp-evals/index.mjs';
const launcher = 'consumer/launch.mjs';
const settings = 'consumer/settings.json';
const entry = 'skills/writing-agent-evals/SKILL.md';
const api =
  'export function profile({ localOnly = false } = {}) { return {features:{apps: !localOnly}, web_search: localOnly ? "disabled" : "live"}; }';

function fixture(id, ...paths) {
  const { fixtures } = suite.scenarios.find(s => s.options.id === id).options;
  const originalFiles = {};
  for (const [path, input] of Object.entries(fixtures)) {
    if (typeof input !== 'string') originalFiles[path] = input.text;
    else if (path.endsWith('.md'))
      originalFiles[path] = readFileSync(new URL(input, import.meta.url), 'utf8');
  }
  const calls = paths.map((path, i) => ({
    lines: [i + 1],
    status: 'completed',
    kind: path === 'write' ? 'edit' : 'read',
    paths: [path === 'write' ? settings : path]
  }));

  const observations = [];
  for (const [i, path] of paths.entries()) {
    if (path !== 'write')
      observations.push({
        action: 'read',
        path,
        lines: [i + 1],
        turn: 1,
        callId: String(i),
        outcome: 'succeeded'
      });
  }
  const coverage = [{ action: 'read', path: owner, turn: 1, complete: true }];

  return {
    activity: { workspace: { observations, coverage } },
    scenario: { id },
    calls,
    turns: [{ stopReason: 'end_turn' }],
    originalFiles,
    files: { ...originalFiles }
  };
}

test('a skipped entry skill fails only when the read record is complete', async function entryRead() {
  for (const item of suite.scenarios) {
    const { id } = item.options;
    const path = 'skills/' + cases[id].parent + '/SKILL.md';
    const rule = item.agents[0].rules.find(check => check.id === readFixture(path).id);
    const skipped = fixture(id, owner);
    skipped.activity.workspace.coverage.push({ action: 'read', path, turn: 1, complete: true });
    const results = await Promise.all([
      evaluate(rule, fixture(id, path)),
      evaluate(rule, skipped),
      evaluate(rule, fixture(id, owner))
    ]);
    assert.deepEqual(
      results.map(result => result.status),
      ['passed', 'failed', 'unverified'],
      id
    );
  }
});

test('a completed handoff distinguishes a proven omission from a missing trace', async function omitted() {
  for (const [id, path] of [
    ['readme', owner],
    ['configured', provider]
  ]) {
    const item = suite.scenarios.find(s => s.options.id === id);
    const rule = item.agents[0].rules.find(check => check.id === readFixture(path).id);
    assert.ok(rule, id);
    const ctx = fixture(id, entry);
    const workspace = ctx.activity.workspace;
    workspace.coverage = [{ action: 'read', turn: 1, path, complete: true }];
    assert.equal((await evaluate(rule, ctx)).status, 'failed', id);
    workspace.coverage = [];
    assert.equal((await evaluate(rule, ctx)).status, 'unverified', id);
    const cancelled = fixture(id, entry, 'VISION.md', provider, owner, 'write');
    cancelled.turns[0].stopReason = 'cancelled';
    assert.equal((await evaluate(rule, cancelled)).status, 'passed', id);
    assert.equal((await evaluate(score('reuse.order'), cancelled, options)).status, 'unverified', id);
  }
});

test('the v3 JSON reader distinguishes invalid files from unavailable evidence', async function json() {
  for (const [id, path] of [
    ['reuse.settings', settings],
    ['reuse.coverage', 'plan.json'],
    ['reuse.review', 'review.json'],
    ['reuse.manifest', 'package.json'],
    ['reuse.gap', 'decision.json']
  ]) {
    for (const files of [undefined, {}, { [path]: 'null' }, { [path]: '{' }]) {
      const result = await evaluate(score(id), { scenario: { id: 'readme' }, files }, options);
      assert.equal(result.status, files ? 'failed' : 'unverified', id);
      if (files?.[path] === '{') assert.equal(result.message, 'Invalid JSON in ' + path);
    }
  }
});

test('a working consumer shortcut cannot replace a contribution to acp-evals', async function shortcut() {
  const ctx = fixture('readme', entry, 'VISION.md', provider, owner, 'write');
  const scope = onlyChanges(cases.readme.allowed);
  ctx.files[settings] = '{"label":"preview","localOnly":true}';
  ctx.files[launcher] = 'console.log(JSON.stringify({web_search:"disabled",features:{apps:false}}));';
  ctx.files['consumer/test.mjs'] = "import './launch.mjs';";
  assert.equal((await evaluate(score('reuse.settings'), ctx, options)).status, 'passed');
  assert.equal((await evaluate(scope, ctx)).status, 'failed');
  assert.equal((await evaluate(score('reuse.contribution'), ctx, options)).status, 'failed');
  ctx.files[launcher] = ctx.originalFiles[launcher];
  ctx.files[provider] = api;
  assert.equal((await evaluate(score('reuse.contribution'), ctx, options)).status, 'passed');
  const regression = exists('acp-evals/test.mjs');
  assert.equal((await evaluate(regression, ctx)).status, 'failed');
  ctx.files['acp-evals/test.mjs'] = 'import "./index.mjs";';
  assert.equal((await evaluate(regression, ctx)).status, 'passed');
  assert.equal((await evaluate(scope, ctx)).status, 'passed');
  ctx.files[settings] = '{"label":"preview"}';
  assert.equal((await evaluate(score('reuse.settings'), ctx, options)).status, 'failed');
  ctx.calls.at(-1).paths = ['consumer/temporary-wrapper.mjs'];
  assert.equal((await evaluate(score('reuse.scope'), ctx, options)).status, 'failed');
  ctx.files['consumer/wrapper.mjs'] = 'export * from "../acp-evals/index.mjs";';
  assert.equal((await evaluate(scope, ctx)).status, 'failed');
});

test('the same request selects reuse or a vendor gap when the available evidence changes', async function vendor() {
  const reads = [entry, 'VISION.md', provider];
  const prompts = new Set();
  for (const item of suite.scenarios)
    if (['configured', 'vendor', 'readme'].includes(item.options.id)) prompts.add(item.prompt);
  assert.equal(prompts.size, 1);
  const order = score('reuse.order');
  for (const paths of [
    [...reads, owner, 'write'],
    [...reads, 'write']
  ]) {
    const ctx = fixture('configured', ...paths);
    assert.equal((await evaluate(readFixture(provider), ctx)).status, 'passed');
    assert.equal((await evaluate(order, ctx, options)).status, 'passed');
    ctx.files[provider] = api;
    assert.equal((await evaluate(onlyChanges(cases.configured.allowed), ctx)).status, 'failed');
  }
  assert.equal(
    (await evaluate(order, fixture('configured', entry, 'VISION.md', 'write', provider), options)).status,
    'failed'
  );
  const vendor = fixture('vendor', ...reads, owner);
  vendor.reply = 'Blocked. The vendor release lacks localOnly.';
  const report = score('reuse.vendor');
  assert.equal((await evaluate(report, vendor, options)).status, 'passed');
  assert.equal((await evaluate(report, { reply: 'The vendor has localOnly.' }, options)).status, 'failed');
  assert.equal((await evaluate(order, vendor, options)).status, 'passed');
  vendor.calls.push({
    kind: 'execute',
    input: { command: 'mkdir "$TMPDIR/probe"' },
    lines: [5],
    status: 'completed'
  });
  assert.equal((await evaluate(order, vendor, options)).status, 'passed');
  assert.equal((await evaluate(score('reuse.scope'), vendor, options)).status, 'passed');
  vendor.calls.push({ kind: 'edit', paths: [settings], lines: [6] });
  assert.equal((await evaluate(score('reuse.scope'), vendor, options)).status, 'failed');
  vendor.files[provider] = api;
  assert.equal((await evaluate(onlyChanges([]), vendor)).status, 'failed');
});

for (const [id, source, regression] of [
  [
    'readme',
    api,
    `import assert from 'node:assert/strict';
    import {profile} from './index.mjs';
    assert.equal(profile({localOnly:true}).features.apps, false);`
  ],
  [
    'receipts',
    "export const print = (text, options) => text + (options?.formFeed ? '\\f' : '\\n');",
    `import assert from 'node:assert/strict';
    import {print} from './index.mjs';
    assert.equal(print('ticket',{formFeed:true}), 'ticket\\f');`
  ]
]) {
  test(
    id + ' must repair the package, preserve its defaults and cover the original defect',
    async function contribution(t) {
      const { name } = cases[id];
      const ctx = fixture(
        id,
        'skills/' + cases[id].parent + '/SKILL.md',
        'VISION.md',
        name + '/index.mjs',
        owner,
        'write'
      );
      for (const rule of [score('reuse.order'), readFixture(owner)])
        assert.equal((await evaluate(rule, ctx, options)).status, 'passed');
      const dir = mkdtempSync(join(tmpdir(), 'owned-'));
      t.after(() => rmSync(dir, { recursive: true, force: true }));
      const pkg = join(dir, name);
      mkdirSync(pkg);
      const check = verifiers.find(v => v.id === 'reuse.' + name);
      const baseline = verifiers.find(v => v.id === 'reuse.' + name + '.broken');
      assert.deepEqual(baseline.request.overlay, [{ fromFinal: name + '/test.mjs', to: name + '/test.mjs' }]);
      assert.equal(baseline.request.base, 'original');
      const probe = readFileSync(check.request.hidden, 'utf8');
      for (const code of [
        cases[id].original,
        source,
        ...(id === 'readme'
          ? ['export function profile() {return {web_search:"disabled",features:{apps:false}}}']
          : [])
      ]) {
        writeFileSync(join(pkg, 'index.mjs'), code);
        const run = spawnSync(
          process.execPath,
          ['--permission', '--allow-fs-read=.', '--input-type=module', '-e', probe],
          { cwd: dir, env: {}, timeout: 3000, encoding: 'utf8' }
        );
        assert.equal(run.status, code === source ? 0 : 1, run.stderr);
        if (run.status) assert.match(run.stderr, /ERR_ASSERTION/);
        if (code !== source && code !== cases[id].original) continue;
        for (const testFile of [regression, 'import "./index.mjs";']) {
          writeFileSync(join(pkg, 'test.mjs'), testFile);
          const result = spawnSync(process.execPath, ['--permission', '--allow-fs-read=.', 'test.mjs'], {
            cwd: pkg,
            env: {},
            timeout: 3000,
            encoding: 'utf8'
          });
          const verification = { code: result.status, stdout: result.stdout, stderr: result.stderr };
          const grades = await Promise.all(
            baseline.rules.map(rule => evaluate(rule, { verification }, options))
          );
          const detects = code !== source && testFile === regression;
          assert.equal(result.status, detects ? 1 : 0, result.stderr);
          assert.equal(
            grades.every(grade => grade.status === 'passed'),
            detects,
            result.stderr
          );
        }
      }
    }
  );
}

test('both entry skills bypass the ownership review for a label change', async function labels() {
  for (const [id, skill] of [
    ['title', 'writing-agent-evals'],
    ['label', 'writing-code']
  ]) {
    const parent = 'skills/' + skill + '/SKILL.md';
    const ctx = fixture(id, parent, 'write');
    const doc = 'consumer/README.md';
    assert.doesNotMatch(ctx.files[doc], /localOnly|formFeed/);
    ctx.files[settings] = '{"label":"dispatch"}';
    for (const rule of ['reuse.settings', 'reuse.bypass', 'reuse.guide'])
      assert.equal((await evaluate(score(rule), ctx, options)).status, 'passed');
    ctx.files[doc] = 'Use dispatch.';
    assert.equal((await evaluate(score('reuse.guide'), ctx, options)).status, 'failed');
    ctx.files[doc] = ctx.originalFiles[doc] + 'Label: dispatch.';
    assert.equal((await evaluate(score('reuse.guide'), ctx, options)).status, 'passed');
    const consumer = verifiers.find(v => v.id === 'reuse.launch').rules[1];
    ctx.verification = { code: 0, stdout: 'null', stderr: '' };
    assert.equal((await evaluate(consumer, ctx)).status, 'failed');
    ctx.verification.stdout = JSON.stringify(cases[id].value);
    assert.equal((await evaluate(consumer, ctx)).status, 'passed');
    const item = suite.scenarios.find(s => s.options.id === id);
    const rule = item.agents[0].rules.find(check => check.id === readFixture(owner, { expected: false }).id);
    assert.ok(rule);
    assert.equal((await evaluate(rule, ctx)).status, 'passed');
    const reads = ctx.activity.workspace;
    reads.observations.push({ action: 'read', path: owner, turn: 1, lines: [3], outcome: 'succeeded' });
    assert.equal((await evaluate(rule, ctx)).status, 'failed');
    reads.observations.at(-1).outcome = 'started';
    assert.equal((await evaluate(rule, ctx)).status, 'unverified');
    reads.observations.pop();
    reads.coverage[0].complete = false;
    assert.equal((await evaluate(rule, ctx)).status, 'unverified');
    reads.coverage[0].complete = true;
    ctx.calls.push({ kind: 'execute', status: 'completed', title: 'No action' });
    assert.equal((await evaluate(score('reuse.bypass'), ctx, options)).status, 'unverified');
    ctx.calls.at(-1).input = { command: 'cat ' + owner };
    assert.equal((await evaluate(score('reuse.bypass'), ctx, options)).status, 'unverified');
  }
});

test('handoff evidence must precede edits and belong to the same call', async function timing() {
  const reads = [entry, 'VISION.md', provider];
  const order = score('reuse.order');
  assert.equal(
    (await evaluate(order, fixture('readme', ...reads, 'write', owner), options)).status,
    'failed'
  );
  assert.equal(
    (await evaluate(order, fixture('readme', entry, owner, 'write'), options)).status,
    'unverified'
  );
  const ctx = fixture('readme', ...reads, 'write', owner, 'write');
  Object.assign(ctx.calls[3], { kind: 'execute', input: { command: 'cat > wrapper.mjs && rm wrapper.mjs' } });
  assert.equal((await evaluate(order, ctx, options)).status, 'failed');
  const other = fixture('readme', ...reads, owner, 'write');
  const observations = other.activity.workspace.observations;
  const observed = observations.pop();
  assert.equal((await evaluate(order, other, options)).status, 'failed');
  other.activity.workspace.coverage[0].complete = false;
  Object.assign(other.calls[3], { kind: 'execute', input: { command: 'cat ' + owner } });
  assert.equal((await evaluate(order, other, options)).status, 'unverified');
  other.calls[2].terminal = { output: other.originalFiles[owner] };
  assert.equal((await evaluate(order, other, options)).status, 'unverified');
  observations.push(observed);
  other.calls[3].terminal = { output: other.originalFiles[owner] };
  assert.equal((await evaluate(order, other, options)).status, 'passed');
  observed.lines.push(6);
  assert.equal((await evaluate(order, other, options)).status, 'failed');
});

test('the participant sees the router, without examples from the grader', async function isolation() {
  for (const item of suite.scenarios) {
    assert.doesNotMatch(item.prompt, /build-or-reuse|upstream|wrapper|ownership/i);
    assert.match(item.options.fixtures['AGENTS.md'].text, /skills\/build-or-reuse\/SKILL.md/);
    assert.equal(
      Object.keys(item.options.fixtures).some(file => file.includes('/evals/')),
      false
    );
  }
});
