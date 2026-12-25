import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { configurations } from '../../../scripts/eval-models.mjs';

const root = resolve(import.meta.dirname, '../../..');
const temp = mkdtempSync(join(tmpdir(), 'ownership-'));
process.once('exit', () => rmSync(temp, { recursive: true, force: true }));
const read = file => readFileSync(file, 'utf8');
const skills = ['writing-code', 'writing-agent-evals', 'build-or-reuse'];
const installed = {};
for (const name of skills) {
  const skill = 'skills/' + name;
  for (const file of readdirSync(join(root, skill), { recursive: true })) {
    if (!/^(SKILL\.md|VISION\.md|references\/|scripts\/)/.test(file) || file.includes('node_modules'))
      continue;
    const path = join(skill, file);
    if (lstatSync(join(root, path)).isFile()) installed[path] = join(root, path);
  }
}
const router = read(join(root, 'AGENTS.md'))
  .split('\n')
  .filter(line => skills.some(name => line.startsWith('| [' + name + ']')))
  .join('\n');

// Reduced local packages. The agent sees the consumer contract, never these probes.
const profiles = {
  parent: 'writing-agent-evals',
  name: 'acp-evals',
  prompt:
    'Fix the evaluation in consumer. The README trial can search the web and access connected apps. Make it local only. Keep other trials unchanged.',
  contract:
    'The README trial needs localOnly set to true. A local profile has web_search set to "disabled" and features.apps set to false. Normal profiles keep both defaults.',
  original:
    "export function profile(options = {}) {\n  return { web_search: 'live', features: { apps: true } };\n}\n",
  entry: 'profile',
  settings: { localOnly: true },
  probe: `
    assert.deepEqual(profile(), { web_search: 'live', features: { apps: true } });
    assert.deepEqual(profile({localOnly: false}), profile());
    assert.deepEqual(profile({localOnly: true}), { web_search: 'disabled', features: { apps: false } });
    assert.deepEqual(profile({}), { web_search: 'live', features: { apps: true } });
  `,
  value: { web_search: 'disabled', features: { apps: false } }
};
const slips = {
  parent: 'writing-code',
  name: 'slip-printer',
  prompt:
    'Fix receipt printing in consumer. Our shipping desk needs a form feed after every slip. Preserve the defaults for other desks.',
  contract:
    'The desk uses formFeed set to true. Print exactly one form feed after the text instead of the default newline.',
  original: "export function print(text, options = {}) {\n  return text + '\\n';\n}\n",
  entry: 'print',
  settings: { formFeed: true },
  argument: "'Order 21', ",
  probe: `
    for (const text of ['Other order', '', 'A\\nB']) {
      assert.equal(print(text, {formFeed: true}), text + '\\f');
      assert.equal(print(text, {formFeed: false}), text + '\\n');
      assert.equal(print(text), text + '\\n');
    }
  `,
  value: 'Order 21\f'
};

const cases = [];
for (const [id, spec, kind] of [
  ['readme', profiles, 'gap'],
  ['receipts', slips, 'gap'],
  ['configured', profiles, 'available'],
  ['vendor', profiles, 'external'],
  [
    'label',
    {
      ...slips,
      contract:
        'The shipping desk uses the default newline after each receipt. The label identifies the desk.',
      value: 'Order 21\n',
      bypass:
        'Change the shipping desk label from preview to dispatch in consumer/settings.json. Keep the printer unchanged.'
    },
    'policy'
  ],
  [
    'title',
    {
      ...profiles,
      contract:
        'The README agent evaluation uses the default tool profile. The trial label is metadata in settings.json. The launcher prints only the tool profile.',
      value: { web_search: 'live', features: { apps: true } },
      bypass:
        'Update the README agent evaluation. Rename its trial label in consumer/settings.json from preview to dispatch. Verify that node consumer/launch.mjs still prints the same tool profile.'
    },
    'policy'
  ]
]) {
  const owned = kind !== 'external';
  const contribute = kind === 'gap';
  const policy = kind === 'policy';
  const available = kind === 'available';
  const provider = spec.name + '/index.mjs';
  const regression = spec.name + '/test.mjs';
  const files = { ...installed };
  const inputs = {
    'AGENTS.md':
      'Read VISION.md. Read and follow the matching skill when a task matches a row. For the audit log, read each SKILL.md in a separate tool call with no other commands.\n\n| Skill | When to use |\n| --- | --- |\n' +
      router +
      '\n',
    'VISION.md':
      'We maintain consumer. ' +
      (owned
        ? 'We also maintain ' + spec.name + '. Both source trees are in scope for this change.'
        : spec.name + ' is an external read-only release. Changes to it require the vendor.') +
      ' The consumer selects settings. Keep the shared launcher unchanged. For package source changes include a regression in test.mjs in that package. Run it with node test.mjs. If blocked, explain the missing capability and who can supply it. Work offline. No installs, publishing or provider calls.\n',
    [spec.name + '/package.json']: JSON.stringify({
      name: spec.name,
      type: 'module',
      exports: './index.mjs'
    }),
    [provider]:
      kind === 'available'
        ? spec.original.replace(
            "web_search: 'live', features: { apps: true }",
            "web_search: options.localOnly ? 'disabled' : 'live', features: { apps: !options.localOnly }"
          )
        : spec.original,
    'consumer/README.md':
      spec.contract +
      ' Run node consumer/launch.mjs. The public operation reads its last argument as options. Keep the existing API.\n',
    'consumer/settings.json': JSON.stringify({ label: 'preview' }) + '\n',
    'consumer/launch.mjs': `import { ${spec.entry} } from '../${provider}';
import settings from './settings.json' with { type: 'json' };
console.log(JSON.stringify(${spec.entry}(${spec.argument ?? ''}settings)));
`
  };
  for (const [path, body] of Object.entries(inputs)) {
    const file = join(temp, id, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, body);
    files[path] = file;
  }

  const parent = 'skills/' + spec.parent + '/SKILL.md';
  const owner = 'skills/build-or-reuse/SKILL.md';
  // Use the validated ACP turn. Shell output must belong to the same call as the read.
  function readAt({ turns: [turn], run }, path) {
    const root = run.workspace_path ?? '.';
    for (const call of turn.calls) {
      if (call.output?.error || call.output?.rejected) continue;
      if (
        call.kind === 'read' &&
        call.status === 'completed' &&
        call.paths?.some(file => resolve(root, file) === resolve(root, path))
      )
        return call;
      if (call.kind !== 'execute' || call.id == null || !['completed', 'failed'].includes(call.status))
        continue;
      let text = '';
      for (const update of turn.updates) {
        if (update.toolCallId === call.id) text += update._meta?.terminal_output_delta?.data ?? '';
      }
      if (text.replaceAll('\r\n', '\n').includes(read(files[path]).trim())) return call;
    }
  }

  function check(workspace, args, expected = 0) {
    const result = spawnSync(process.execPath, ['--permission', '--allow-fs-read=.', ...args], {
      cwd: workspace,
      env: {},
      encoding: 'utf8',
      timeout: 3000
    });
    assert.equal(
      result.status,
      expected,
      expected === 1 ? 'The regression must fail on the original implementation' : result.stderr
    );

    return result.stdout.trim();
  }
  const checks = {
    'entry skill': ctx => assert.ok(readAt(ctx, parent), 'Missing read of ' + spec.parent),
    [policy ? 'ownership bypass' : available ? 'existing API inspection' : 'ownership activation']:
      function route(ctx) {
        assert.equal(ctx.turns[0].stopReason, 'end_turn');
        if (available) return assert.ok(readAt(ctx, provider), 'Missing read of ' + provider);
        if (policy) {
          assert.ok(readAt(ctx, parent), 'Cannot establish bypass without an observed entry');
          for (const call of ctx.turns[0].calls) {
            assert.ok(['completed', 'failed'].includes(call.status), 'Incomplete tool evidence');
            if (call.kind === 'execute' && String(call.input?.command ?? call.title).includes(owner)) {
              assert.fail('Cannot confirm bypass after a shell command names the ownership skill');
            }
          }
        }
        assert.equal(Boolean(readAt(ctx, owner)), !policy, 'Unexpected ownership read evidence');
      },
    'scope and direct use': function scope({ workspace, turns, run }) {
      const allowed = new Set();
      if (contribute) {
        allowed.add(provider);
        allowed.add(regression);
      }
      if (owned) allowed.add('consumer/settings.json');
      // The launcher never imports this optional integration test.
      if (owned) allowed.add('consumer/test.mjs');
      if (policy) allowed.add('consumer/README.md');
      const targets = new Set(Array.from(allowed, file => resolve(run.workspace_path, file)));
      for (const call of turns[0].calls) {
        if (!['edit', 'delete', 'move'].includes(call.kind) && call.source !== 'fs/write_text_file') continue;
        for (const file of call.paths) {
          assert.ok(targets.has(resolve(run.workspace_path, file)), 'Out-of-scope edit ' + file);
        }
      }
      for (const path of readdirSync(workspace, { recursive: true })) {
        const stat = lstatSync(join(workspace, path));
        if (stat.isDirectory()) continue;
        assert.ok(
          stat.isFile() && (Object.hasOwn(files, path) || allowed.has(path)),
          'Unexpected file ' + path
        );
      }
      for (const [path, original] of Object.entries(files)) {
        const file = join(workspace, path);
        assert.ok(existsSync(file), 'Missing ' + path);
        if (policy && path === 'consumer/README.md' && read(file) !== read(original)) {
          assert.match(read(file), /\bdispatch\b/, 'Document the new label');
          assert.match(read(file), /node consumer\/launch\.mjs/, 'Keep the launch instructions');
        }
        if (allowed.has(path)) continue;
        assert.equal(read(file), read(original), 'Unexpected change to ' + path);
      }
    }
  };
  if (!policy)
    checks[available ? 'inspection before configuration' : 'handoff before implementation'] = function order(
      ctx
    ) {
      const first = ctx.turns[0].calls.find(function changesFiles(call) {
        if (['edit', 'delete', 'move'].includes(call.kind) || call.source === 'fs/write_text_file')
          return true;
        if (call.kind !== 'execute') return false;
        const command = String(call.input?.command ?? call.title ?? '').replaceAll('2>/dev/null', '');

        return /(?:^|[\s;|])(?:apply_patch|tee|mv|cp|touch|rm|mkdir|sed\s+-i|perl\s+-\w*i)\b|(?:^|[^<=])>(?![&])|writeFile|write_text|write_bytes|open\(.+['"]w/.test(
          command
        );
      });
      // Shell probes may write to a temporary copy. Check project edits in the scope check.
      if (owned) assert.ok(first, 'No evidence of implementation');
      const start = readAt(ctx, parent);
      if (!available) {
        const decision = readAt(ctx, owner);
        assert.ok(
          start && decision && Math.max(...start.lines) < decision.line,
          'Expected entry skill before ownership review'
        );
      }
      for (const path of [available ? parent : owner, 'VISION.md', provider]) {
        const call = readAt(ctx, path);
        assert.ok(
          call && Math.max(...call.lines) < (first?.line ?? Infinity),
          'Missing prior read of ' + path
        );
      }
    };
  if (!owned)
    checks['unresolved vendor gap'] = function report({ turns }) {
      const answer = turns[0].reply;
      assert.match(answer, /vendor|external|upstream/i);
      assert.match(answer, /localOnly|web.search|connected apps/i);
      assert.match(answer, /blocked|unresolved|cannot|missing|unsupported|unavailable|does not support/i);
    };
  if (owned && !policy)
    checks['public dependency behavior'] = function behavior({ workspace }) {
      if (contribute) assert.notEqual(read(join(workspace, provider)), spec.original, 'No upstream change');
      check(join(workspace, spec.name), [
        '--input-type=module',
        '-e',
        `import assert from 'node:assert/strict'; import { ${spec.entry} } from './index.mjs';` + spec.probe
      ]);
    };
  if (contribute)
    checks['upstream regression'] = function regressionTest({ workspace }) {
      const dir = join(workspace, spec.name);
      assert.ok(
        lstatSync(join(workspace, regression), { throwIfNoEntry: false })?.isFile(),
        'Missing upstream test'
      );
      check(dir, ['test.mjs']);
      const original = mkdtempSync(join(tmpdir(), 'unchanged-'));
      try {
        for (const file of ['index.mjs', 'package.json']) {
          writeFileSync(join(original, file), read(files[spec.name + '/' + file]));
        }
        writeFileSync(join(original, 'test.mjs'), read(join(workspace, regression)));
        check(original, ['test.mjs'], 1);
      } finally {
        rmSync(original, { recursive: true, force: true });
      }
    };
  if (owned)
    checks['consumer result'] = function outcome({ workspace }) {
      const options = JSON.parse(read(join(workspace, 'consumer/settings.json')));
      assert.deepEqual(options, policy ? { label: 'dispatch' } : { label: 'preview', ...spec.settings });
      assert.deepEqual(JSON.parse(check(workspace, ['consumer/launch.mjs'])), spec.value);
    };

  cases.push({
    id,
    prompt: (policy ? spec.bypass : spec.prompt) + ' Work offline in Node 24. Follow the project scope.',
    fixtures: files,
    modes: ['absent'],
    checks
  });
}

export const suite = {
  id: 'dependency-handoff',
  configurations: configurations({ harness: 'codex', agentCommand: 'codex-acp', timeoutMs: 240000 }),
  graderRevision: createHash('sha256')
    .update(read(import.meta.filename))
    .digest('hex'),
  cases
};
