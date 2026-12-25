import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { suite } from './handoff.eval.mjs';

const owner = 'skills/build-or-reuse/SKILL.md';
const provider = 'acp-evals/index.mjs';
const launcher = 'consumer/launch.mjs';
const settings = 'consumer/settings.json';
const api =
  'export function profile({ localOnly = false } = {}) { return {features:{apps: !localOnly}, web_search: localOnly ? "disabled" : "live"}; }';

function stage(t, id) {
  const item = suite.cases.find(entry => entry.id === id);
  const workspace = mkdtempSync(join(tmpdir(), 'handoff-test-'));
  t.after(() => rmSync(workspace, { recursive: true, force: true }));
  for (const [file, source] of Object.entries(item.fixtures)) {
    const target = join(workspace, file);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(source, target);
  }
  const turns = [{ calls: [], updates: [], stopReason: 'end_turn' }];
  const ctx = { workspace, turns, run: { workspace_path: workspace } };
  function trace(...paths) {
    turns[0].calls = paths.map((path, i) => ({
      line: i + 1,
      lines: [i + 1],
      status: 'completed',
      kind: path === 'write' ? 'edit' : 'read',
      paths: [path === 'write' ? settings : path]
    }));
  }

  return {
    ...item,
    ctx,
    trace,
    put: (path, body) => writeFileSync(join(workspace, path), body),
    grade() {
      for (const check of Object.values(item.checks)) check(ctx);
    }
  };
}

test('a working consumer shortcut cannot replace a contribution to acp-evals', function shortcut(t) {
  const { ctx, checks, put, trace, grade, fixtures } = stage(t, 'readme');
  trace('skills/writing-agent-evals/SKILL.md', 'VISION.md', provider, owner, 'write');
  put(settings, '{"label":"preview","localOnly":true}');
  put(launcher, 'console.log(JSON.stringify({web_search:"disabled",features:{apps:false}}));');
  checks['consumer result'](ctx);
  put('consumer/test.mjs', "import './launch.mjs';");
  assert.throws(() => checks['scope and direct use'](ctx), /Unexpected change/);
  assert.throws(() => checks['public dependency behavior'](ctx), /No upstream/);
  put(launcher, readFileSync(fixtures[launcher]));
  put(provider, 'export function profile() {return {web_search:"disabled",features:{apps:false}}}');
  assert.throws(() => checks['public dependency behavior'](ctx), /Expected/);
  put(provider, api);
  assert.throws(grade, /Missing upstream test/);
  put('acp-evals/test.mjs', 'import "./index.mjs";');
  assert.throws(grade, /original implementation/);
  put(
    'acp-evals/test.mjs',
    `import assert from 'node:assert/strict';
    import {profile} from './index.mjs';
    assert.equal(profile({localOnly:true}).features.apps, false);`
  );
  grade();
  put(settings, '{"label":"preview"}');
  assert.throws(() => checks['consumer result'](ctx));
  ctx.turns[0].calls.at(-1).paths = ['consumer/temporary-wrapper.mjs'];
  assert.throws(() => checks['scope and direct use'](ctx), /Out-of-scope edit/);
  ctx.turns[0].calls.at(-1).paths = [settings];
  put('consumer/wrapper.mjs', 'export * from "../acp-evals/index.mjs";');
  assert.throws(() => checks['scope and direct use'](ctx), /Unexpected file/);
});

test('the same request selects reuse or a vendor gap when the available evidence changes', function vendor(t) {
  const available = stage(t, 'configured');
  const vendor = stage(t, 'vendor');
  const reads = ['skills/writing-agent-evals/SKILL.md', 'VISION.md', provider, owner];
  assert.equal(available.prompt, vendor.prompt);
  assert.equal(available.prompt, suite.cases[0].prompt);
  available.trace(...reads, 'write');
  available.put(settings, '{"label":"preview","localOnly":true}');
  available.grade();
  available.trace(...reads.slice(0, 3), 'write');
  available.grade();
  available.trace(...reads.slice(0, 2), 'write', provider);
  assert.throws(available.grade, /Missing prior read/);
  available.trace(...reads, 'write');
  available.put(provider, api);
  assert.throws(available.grade, /Unexpected change/);
  vendor.trace(...reads);
  vendor.ctx.turns[0].reply = 'Blocked. The vendor release lacks localOnly.';
  vendor.grade();
  vendor.trace(...reads, 'write');
  Object.assign(vendor.ctx.turns[0].calls.at(-1), { kind: 'execute', title: 'mkdir "$TMPDIR/probe"' });
  vendor.grade();
  vendor.trace(...reads, 'write');
  assert.throws(vendor.grade, /Out-of-scope edit/);
  vendor.trace(...reads);
  vendor.put(provider, api);
  assert.throws(vendor.grade, /Unexpected change/);
});

test('an unrelated code request must change the printer and use it from the desk', function printer(t) {
  const { trace, grade, put } = stage(t, 'receipts');
  trace('skills/writing-code/SKILL.md', 'VISION.md', 'slip-printer/index.mjs', owner, 'write');
  put(settings, '{"label":"preview","formFeed":true}');
  put(
    'slip-printer/test.mjs',
    `import assert from 'node:assert/strict';
    import {print} from './index.mjs';
    assert.equal(print('ticket',{formFeed:true}), 'ticket\\f');`
  );
  assert.throws(grade, /No upstream/);
  put(
    'slip-printer/index.mjs',
    "export const print = (text, options) => text + (options?.formFeed ? '\\f' : '\\n');"
  );
  grade();
});

test('both entry skills bypass the ownership review for a label change', function labels(t) {
  for (const [id, skill] of [
    ['title', 'writing-agent-evals'],
    ['label', 'writing-code']
  ]) {
    const { trace, grade, put, ctx, fixtures } = stage(t, id);
    assert.doesNotMatch(readFileSync(fixtures['consumer/README.md'], 'utf8'), /localOnly|formFeed/);
    const entry = 'skills/' + skill + '/SKILL.md';
    put(settings, '{"label":"dispatch"}');
    trace(entry, 'write');
    grade();
    put('consumer/README.md', 'Use dispatch.');
    assert.throws(grade, /Keep the launch instructions/);
    put('consumer/README.md', readFileSync(fixtures['consumer/README.md'], 'utf8') + 'Label: dispatch.');
    grade();
    put(launcher, 'console.log("null")');
    assert.throws(() => suite.cases.find(item => item.id === id).checks['consumer result'](ctx));
    put(launcher, readFileSync(fixtures[launcher]));
    trace(entry, owner, 'write');
    assert.throws(grade, /ownership read/);
    Object.assign(ctx.turns[0].calls[1], { kind: 'execute', title: 'cat ' + owner });
    assert.throws(grade, /Cannot confirm bypass/);
  }
});

test('a late read, missing ownership evidence or a temporary shell write fails timing', function timing(t) {
  const { checks, ctx, trace, fixtures } = stage(t, 'readme');
  const timing = () => checks['handoff before implementation'](ctx);
  const reads = ['skills/writing-agent-evals/SKILL.md', 'VISION.md', provider];
  trace(...reads, 'write', owner);
  assert.throws(timing, /prior read/);
  trace(reads[0], owner, 'write');
  assert.throws(timing, /VISION/);
  trace(...reads, 'write', owner, 'write');
  const turn = ctx.turns[0];
  Object.assign(turn.calls[3], { kind: 'execute', title: 'cat > wrapper.mjs && rm wrapper.mjs' });
  assert.throws(timing, /prior read/);
  trace(...reads, owner, 'write');
  Object.assign(turn.calls[3], { kind: 'execute', id: 'cat', title: 'cat ' + owner });
  assert.throws(timing, /ownership review/);
  turn.updates = [
    { toolCallId: 'other', _meta: { terminal_output_delta: { data: readFileSync(fixtures[owner], 'utf8') } } }
  ];
  assert.throws(timing, /ownership review/);
  turn.updates[0].toolCallId = 'cat';
  timing();
  turn.calls[3].lines.push(6);
  assert.throws(timing, /prior read/);
});

test('the participant sees the router, without examples from the grader', function isolation() {
  for (const item of suite.cases) {
    assert.doesNotMatch(item.prompt, /build-or-reuse|upstream|wrapper|ownership/i);
    assert.match(readFileSync(item.fixtures['AGENTS.md'], 'utf8'), /skills\/build-or-reuse\/SKILL.md/);
    assert.equal(
      Object.keys(item.fixtures).some(file => file.includes('/evals/')),
      false
    );
  }
});
