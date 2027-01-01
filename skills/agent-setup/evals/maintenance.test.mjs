import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { commit, plan } from '../scripts/maintenance.mjs';
import { candidate } from './routing/scopes.acp-evals.mjs';
import { handoffRule, encode, inputsFor, render, validateRecord } from '../scripts/renderer.mjs';
import { routes } from '../scripts/template.mjs';

const scripts = join(import.meta.dirname, '../scripts');
const study = 'synthetic-developer-testing';
function fixture(t, names = [study], vision = true) {
  const parent = mkdtempSync(join(tmpdir(), 'maintenance-'));
  t.after(() => rmSync(parent, { recursive: true, force: true }));
  const root = join(parent, 'project');
  mkdirSync(root);
  const localScripts = join(parent, 'copied-install', 'scripts');
  cpSync(scripts, localScripts, { recursive: true });
  const put = (path, text) => { const full = join(root, path); mkdirSync(dirname(full), { recursive: true }); writeFileSync(full, text); };
  const get = path => existsSync(join(root, path)) ? readFileSync(join(root, path), 'utf8') : null;
  const install = name => put('.agents/skills/' + name + '/SKILL.md', '---\nname: ' + name + '\n---\n');
  const uninstall = name => rmSync(join(root, '.agents/skills', name), { recursive: true });
  for (const name of names) install(name);
  if (vision) put('VISION.md', '# Vision\n');
  const run = (script, ...args) => spawnSync(process.execPath, [join(localScripts, script), ...args], {
    cwd: root, encoding: 'utf8', env: { ...process.env, HOME: parent, USERPROFILE: parent }
  });
  const setup = run('setup.mjs', '--apply');
  assert.equal(setup.status, 0, setup.stderr);
  const check = (...args) => {
    const result = run('maintain.mjs', ...args);
    assert.equal(result.stderr, '');
    const report = JSON.parse(result.stdout);
    assert.equal(result.status, report.status);
    return report;
  };
  const old = () => {
    const record = render(inputsFor(root), 1);
    put('AGENTS.md', record.generated);
    put('.visionairy/agents.json', encode(record));
    return record;
  };
  return { root, parent, put, get, install, uninstall, run, check, old };
}

test('old study route is offered and repaired once, preserving CRLF and manual order', t => {
  const f = fixture(t, [study, 'writing-tests']);
  const old = f.old();
  const original = old.generated.replace(/\n/g, '\r\n') + '\r\n## Local\r\nKeep this.\r\n';
  const lines = original.split('\r\n');
  const rows = lines.map((s, i) => s.startsWith('| [') ? i : -1).filter(i => i >= 0);
  [lines[rows[0]], lines[rows[1]]] = [lines[rows[1]], lines[rows[0]]];
  f.put('AGENTS.md', lines.join('\r\n'));
  const before = f.get('AGENTS.md'), state = f.get('.visionairy/agents.json');
  const preview = f.check('--check');
  assert.equal(preview.status, 1);
  assert(preview.entries.some(e => e.id === 'row:' + study && e.status === 'drift'));
  assert.deepEqual(f.check('--repair'), preview);
  assert.equal(f.get('AGENTS.md'), before);
  assert.equal(f.get('.visionairy/agents.json'), state);
  assert.equal(f.check('--repair', '--apply').status, 0);
  const after = f.get('AGENTS.md');
  assert.match(after, /Assess developer experience from study notes or recorded sessions/);
  assert(after.includes('## Local\r\nKeep this.\r\n'));
  assert(after.indexOf('[' + study + ']') < after.indexOf('[writing-tests]'));
  assert.equal(after.replace(/Assess developer experience from study notes or recorded sessions, including how developers choose packages, use the project or recover from errors\./,
    'Test how a new developer uses the project or recovers from errors.'), before);
  const saved = f.get('.visionairy/agents.json');
  assert.equal(f.check('--check').status, 0);
  assert.equal(f.check('--repair', '--apply').status, 0);
  assert.equal(f.get('AGENTS.md'), after);
  assert.equal(f.get('.visionairy/agents.json'), saved);
});

test('already updated, custom, deleted and mixed changes follow three-way ownership', t => {
  for (const mode of ['already', 'custom', 'deleted', 'mixed']) {
    const f = fixture(t, [study, 'writing-tests']);
    const old = f.old();
    const row = old.units.find(u => u.id === 'row:' + study).text;
    const target = render(inputsFor(f.root)).units.find(u => u.id === 'row:' + study).text;
    const local = mode === 'already' ? old.generated.replace(row, target)
      : mode === 'deleted' ? old.generated.replace(row + '\n', '')
      : old.generated.replace(row, '| [' + study + '](.agents/skills/' + study + '/SKILL.md) | Check our onboarding. |');
    f.put('AGENTS.md', local);
    if (mode === 'mixed') f.install('writing-code');
    const before = f.get('AGENTS.md'), state = f.get('.visionairy/agents.json');
    const expected = mode === 'already' ? 1 : 2;
    assert.equal(f.check('--check').status, expected, mode);
    const applied = f.check('--repair', '--apply');
    assert.equal(applied.status, mode === 'already' ? 0 : 2, mode);
    assert.equal(f.get('AGENTS.md'), before, mode);
    if (mode !== 'already') assert.equal(f.get('.visionairy/agents.json'), state, mode);
    else assert.equal(f.check('--check').status, 0);
  }
  const f = fixture(t, [study]);
  const local = f.get('AGENTS.md').replace('Assess developer experience', 'Check onboarding');
  f.put('AGENTS.md', local);
  assert.equal(f.check('--check').status, 0);
  assert.equal(f.check('--repair', '--apply').status, 0);
  assert.equal(f.get('AGENTS.md'), local);
});

test('new skills, initial router, removal and rename require explicit ownership', t => {
  const f = fixture(t, []);
  f.install('writing-tests');
  assert.equal(f.check('--check').status, 1);
  assert.equal(f.check('--repair', '--apply').status, 0);
  assert.match(f.get('AGENTS.md'), /\[writing-tests\]/);
  f.install('writing-code');
  assert.equal(f.check('--repair', '--apply').status, 0);
  assert.equal(f.check('--check').status, 0);
  f.uninstall('writing-tests');
  assert.equal(f.check('--check').status, 2);
  assert.equal(f.check('--repair', '--apply', '--rename', 'writing-tests:writing-code').status, 2);
  assert.equal(f.check('--repair', '--apply', '--remove', 'writing-code').status, 2);
  f.uninstall('writing-code');
  assert.equal(f.check('--repair', '--apply', '--rename', 'writing-tests:writing-code').status, 2);
  f.install('writing-code');
  const removal = f.check('--repair', '--apply', '--remove', 'writing-tests');
  assert.equal(removal.status, 0, JSON.stringify(removal));
  assert.equal(f.check('--check').status, 0);
  assert.doesNotMatch(f.get('AGENTS.md'), /\[writing-tests\]/);

  const g = fixture(t, ['writing-tests']);
  g.uninstall('writing-tests'); g.install('writing-code');
  assert.equal(g.check('--repair', '--apply', '--rename', 'writing-tests:writing-code').status, 0);
  const record = validateRecord(g.get('.visionairy/agents.json'));
  assert.equal(record.inputs.catalog[0].id, 'writing-tests');
  assert.equal(record.inputs.catalog[0].name, 'writing-code');
  assert.equal(g.check('--check').status, 0);
});

test('unknown records, overrides, duplicate rows and escaping symlinks never authorize writes', t => {
  const f = fixture(t);
  const initial = f.get('AGENTS.md'), state = f.get('.visionairy/agents.json');
  for (const [path, value] of [
    ['.visionairy/agents.json', null],
    ['.visionairy/agents.json', '{"target":"AGENTS.md","revision":999}'],
    ['AGENTS.override.md', 'Override'],
    ['AGENTS.md', initial + initial.split('\n').find(l => l.startsWith('| [')) + '\n']
  ]) {
    if (value === null) rmSync(join(f.root, path)); else f.put(path, value);
    assert.equal(f.check('--check').status, 2, path);
    assert.equal(f.check('--repair', '--apply').status, 2, path);
    assert.equal(f.get('AGENTS.md'), path === 'AGENTS.md' ? value : initial);
    if (path === 'AGENTS.override.md') rmSync(join(f.root, path));
    f.put('AGENTS.md', initial); f.put('.visionairy/agents.json', state);
  }
  const outside = join(f.parent, 'outside');
  writeFileSync(outside, 'outside');
  rmSync(join(f.root, 'AGENTS.md'));
  symlinkSync(outside, join(f.root, 'AGENTS.md'));
  assert.equal(f.check('--repair', '--apply').status, 2);
  assert.equal(readFileSync(outside, 'utf8'), 'outside');
});

test('measured guidance is protected, missing evidence is reported, stale evidence is not authority', t => {
  const f = fixture(t);
  const old = f.old();
  const row = old.units.find(u => u.id === 'row:' + study).text;
  f.put('AGENTS.md.evals.json', JSON.stringify({ entries: [{ line: row }] }));
  assert.equal(f.check('--check').status, 2);
  assert.equal(f.check('--repair', '--apply').status, 2);
  assert.equal(f.get('AGENTS.md'), old.generated);
  f.put('AGENTS.md.evals.json', JSON.stringify({ entries: [{ line: 'A prior measured line' }] }));
  const report = f.check('--check');
  assert.equal(report.status, 1);
  assert(report.entries.some(e => e.status === 'note' && /stale/.test(e.reason)));
  f.put('AGENTS.md.evals.json', 'invalid');
  assert.equal(f.check('--repair', '--apply').status, 2);
  assert.equal(f.get('AGENTS.md'), old.generated);
});

test('concurrent edits stop before replacement and interrupted replacement is recoverable', t => {
  const f = fixture(t);
  const old = f.old();
  const p = plan(f.root);
  const owner = old.generated + '\nOwner edit.\n';
  assert.throws(() => commit(f.root, p.before, p.after, { beforeRecheck: () => f.put('AGENTS.md', owner) }), /Concurrent edit/);
  assert.equal(f.get('AGENTS.md'), owner);
  assert.equal(f.get('.visionairy/agents.json'), encode(old));
  assert.equal(f.get('.visionairy/agents.transaction.json'), null);
  const script = `import { commit, plan } from ${JSON.stringify(new URL('../scripts/maintenance.mjs', import.meta.url).href)};
    const p = plan(process.cwd()); commit(process.cwd(), p.before, p.after, { failAfter: 1 });`;
  const failed = spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd: f.root, encoding: 'utf8' });
  assert.notEqual(failed.status, 0);
  assert.match(failed.stderr, /Injected interruption/);
  assert(f.get('.visionairy/agents.transaction.json'));
  assert.equal(f.check('--check').status, 2);
  assert.equal(f.check('--repair', '--apply').status, 0);
  assert.equal(f.get('.visionairy/agents.transaction.json'), null);
  assert.match(f.get('AGENTS.md'), /Owner edit/);
  assert.equal(f.check('--check').status, 0);
});

test('recovery refuses a subsequent owner edit, leaving the journal and both files intact', t => {
  const f = fixture(t);
  f.old();
  const script = `import { commit, plan } from ${JSON.stringify(new URL('../scripts/maintenance.mjs', import.meta.url).href)};
    const p = plan(process.cwd()); commit(process.cwd(), p.before, p.after, { failAfter: 1 });`;
  assert.notEqual(spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd: f.root }).status, 0);
  f.put('AGENTS.md', f.get('AGENTS.md') + '\nNew owner work.\n');
  const files = ['AGENTS.md', '.visionairy/agents.json', '.visionairy/agents.transaction.json'];
  const before = files.map(f.get);
  assert.equal(f.check('--repair', '--apply').status, 2);
  assert.deepEqual(files.map(f.get), before);
});

test('declared host inputs are explicit and incomplete installations cannot delete routes', t => {
  const f = fixture(t, ['writing-tests']);
  f.uninstall('writing-tests');
  assert.equal(f.check('--check').status, 2);
  const other = fixture(t, []);
  other.put('host.json', JSON.stringify(['writing-tests']));
  const run = other.run('setup.mjs', '--plan', '--host-skills', 'host.json');
  assert.equal(run.status, 2); // Existing generated file stays untouched.
  const inputs = inputsFor(other.root, 'host.json');
  assert.equal(inputs.catalog[0].source, 'host:writing-tests');
  assert.match(render(inputs).generated, /`writing-tests`/);
  other.put('host.json', JSON.stringify(['unknown']));
  assert.throws(() => inputsFor(other.root, 'host.json'), /Invalid declared host/);
  assert.throws(() => inputsFor(other.root, '../outside.json'), /Unsafe project path/);
});

test('a local rule with invalid UTF-8 blocks repair without rewriting bytes', t => {
  const f = fixture(t);
  const old = f.old();
  const file = join(f.root, 'AGENTS.md');
  const bytes = Buffer.concat([Buffer.from(old.generated + '\n## Owner\n'), Buffer.from([0x96]), Buffer.from(' Keep the local rule.\n')]);
  writeFileSync(file, bytes);
  const saved = f.get('.visionairy/agents.json');
  for (const flags of [['--check'], ['--repair'], ['--repair', '--apply']]) {
    const report = f.check(...flags);
    assert.equal(report.status, 2);
    assert.match(report.entries[0].reason, /AGENTS\.md.*UTF-8/);
    assert.deepEqual(readFileSync(file), bytes);
    assert.equal(f.get('.visionairy/agents.json'), saved);
  }
});

test('repair the previous subscription routes without changing owner instructions', async function subscriptions(t) {
  const f = fixture(t, ['use-subscriptions']);
  for (const [revision, trigger] of [[2, /allocate spare capacity/], [4, /Before starting independent work/]]) {
    const old = render(inputsFor(f.root), revision);
    assert.match(old.generated, trigger);
    f.put('AGENTS.md', old.generated + '\nKeep this.\n');
    f.put('.visionairy/agents.json', encode(old));
    assert.equal(f.check('--repair', '--apply').status, 0);
    assert.match(f.get('AGENTS.md'), /read this skill before opening inputs.*try Gezellig once.*Skip local-only work/);
    assert.match(f.get('AGENTS.md'), /Keep this/);
    assert.equal(f.check('--check').status, 0);
  }
});

test('revision 4 adds the measured handoff rule only with both skills', t => {
  const f = fixture(t, ['planning-agent-work', 'instruction-retro']);
  const inputs = inputsFor(f.root);
  const old = render(inputs, 3);
  const current = render(inputs, 4);
  assert.equal(handoffRule('skills/instruction-retro/SKILL.md'), candidate);
  assert.equal(current.revision, 4);
  assert.equal(validateRecord(encode(old)).generated, old.generated);
  assert.ok(current.generated.startsWith(old.generated));
  assert.match(current.generated, /read \.agents\/skills\/instruction-retro\/SKILL\.md first/);
  for (const name of ['instruction-retro', 'planning-agent-work']) {
    const partial = { ...inputs, catalog: inputs.catalog.filter(c => c.name !== name) };
    assert.equal(render(partial).generated, render(partial, 3).generated);
  }
  const owner = '## Local\r\nPreserve this line.\r\n';
  f.put('AGENTS.md', old.generated.replaceAll('\n', '\r\n') + owner);
  f.put('.visionairy/agents.json', encode(old));
  assert.equal(f.check('--check').status, 1);
  assert.equal(f.check('--repair', '--apply').status, 0);
  assert.equal(f.check('--check').status, 0);
  const result = f.get('AGENTS.md');
  assert.ok(result.includes(owner));
  assert.equal(result.match(/## Handoffs and corrections/g).length, 1);
  assert.doesNotMatch(result, /(?<!\r)\n/);
  f.uninstall('instruction-retro');
  assert.equal(f.check('--repair', '--remove', 'instruction-retro', '--apply').status, 0);
  assert.doesNotMatch(f.get('AGENTS.md'), /## Handoffs and corrections/);
  assert.ok(f.get('AGENTS.md').includes(owner));
});

test('a locally authored handoff section blocks insertion of competing guidance', t => {
  const f = fixture(t, ['planning-agent-work', 'instruction-retro']);
  const old = render(inputsFor(f.root), 3);
  const local = old.generated + '\n## Handoffs and corrections\nKeep this local workflow.\n';
  f.put('AGENTS.md', local);
  f.put('.visionairy/agents.json', encode(old));
  assert.equal(f.check('--repair', '--apply').status, 2);
  assert.equal(f.get('AGENTS.md'), local);
  assert.equal(f.get('.visionairy/agents.json'), encode(old));
});

test('revision 4 shows session privacy before the execution skill is opened', t => {
  const f = fixture(t, ['executing-agent-work']);
  const inputs = inputsFor(f.root);
  const old = render(inputs, 3);
  assert.doesNotMatch(old.generated, /raw session logs/);
  f.put('AGENTS.md', old.generated);
  f.put('.visionairy/agents.json', encode(old));
  assert.equal(f.check('--repair', '--apply').status, 0);
  assert.match(f.get('AGENTS.md'), /Never open raw session logs/);
  assert.equal(f.check('--check').status, 0);
});

test('repair the Walkthrough route without changing the owner’s text', async function walkthrough(t) {
  const f = fixture(t, ['walkthrough', 'use-subscriptions']);
  const old = render(inputsFor(f.root), 5);
  const before = 'Walk through a plan or check a design with an example.';
  const owner = '\nKeep this example.\n';
  assert.ok(old.generated.includes(before));
  assert.match(old.generated, /try Gezellig once/);
  f.put('AGENTS.md', old.generated + owner);
  f.put('.visionairy/agents.json', encode(old));
  assert.equal(f.check('--repair', '--apply').status, 0);
  const root = readFileSync(join(import.meta.dirname, '../../../AGENTS.md'), 'utf8');
  assert.ok(root.includes('| [walkthrough](skills/walkthrough/SKILL.md) | ' + routes.walkthrough + ' |'));
  assert.match(routes.walkthrough, /design decision/i);
  assert.match(routes.walkthrough, /answer .*directly/i);
  assert.equal(f.get('AGENTS.md'), old.generated.replace(before, routes.walkthrough) + owner);
  assert.equal(f.check('--check').status, 0);
});
