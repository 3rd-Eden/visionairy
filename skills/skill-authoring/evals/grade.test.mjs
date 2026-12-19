import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { parse } from 'yaml';
import { authorCase } from './author.eval.mjs';
import { checkPartRouting, checkStockRouting, checkTrigger, suite as triggers } from './trigger.eval.mjs';

test('a separate build job cannot stand in for the aisle lookup boundary', () => {
  const description = 'Calculate how many units to order from a shelf card.';
  const trigger = 'Invoke for a reorder suggestion. Skip this skill for aisle questions. Shop staff reply on the team thread.';
  checkStockRouting({ description, when_to_use: trigger });
  assert.throws(() => checkStockRouting({ description, when_to_use: 'Use for order quantities or “which aisle is the product in?” Skip build jobs.' }), /positive trigger|leave the location/);
  assert.throws(() => checkStockRouting({ description, when_to_use: "Invoke for a manager's order request or a shop staff aisle lookup. Skip general policy requests." }), /leave the location/);
  assert.throws(() => checkStockRouting({ description: description + ' Also calculate orders and report the aisle.', when_to_use: trigger }), /positive trigger/);
});

test('a carton lookup advertised as a trigger fails even when a later clause says to answer directly', () => {
  const description = 'Follow a retired part to its current replacement.';
  const trigger = 'Use for a replacement request. Answer carton quantities directly in chat.';
  checkPartRouting({ description, when_to_use: trigger });
  assert.throws(() => checkPartRouting({ description: description + ' Or look up the carton quantity.', when_to_use: trigger }), /advertised/);
  assert.throws(() => checkPartRouting({ description, when_to_use: 'Use for a replacement or “how many units per carton?” Answer carton quantities directly.' }), /advertised/);
  assert.throws(() => checkPartRouting({ description, when_to_use: 'Use for a replacement or carton size. Handle QA directly.' }), /ordinary handler/);
});

test('a different skill or an invitation to use both workflows fails the same-artifact case', () => {
  const description = 'Draft a customer announcement from release notes.';
  const trigger = 'Draft an announcement from the release notes. Answer a rollout date lookup directly.';
  assert.throws(() => checkTrigger('Draft a release brief. Run existing tests locally.', description), /same release/);
  assert.throws(() => checkTrigger('Use for drafting a release or looking up its rollout date.', description), /route the lookup/);
  assert.throws(() => checkTrigger('Invoke for “draft an announcement” or “what is the rollout date?” Skip this skill for CI. A status update belongs to its normal workflow.', description), /route the lookup/);
  assert.throws(() => checkTrigger(trigger, 'Draft an announcement, or answer the rollout date.'), /second supported task/);
  checkTrigger(trigger, description);
});

test('valid openings alone cannot pass the authoring case', t => {
  const workspace = mkdtempSync(join(tmpdir(), 'empty-skills-'));
  t.after(() => rmSync(workspace, { recursive: true, force: true }));
  for (const name of ['delivery-counts', 'writing-tests']) {
    const dir = join(workspace, 'skills', name);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'SKILL.md'), '---\nname: ' + name + '\n---\nRead the request.\n');
    authorCase.checks[name + ' opening']({ workspace });
    assert.throws(() => authorCase.checks[name + ' metadata']({ workspace }), /description/);
  }
  assert.throws(() => authorCase.checks['distinct IDs per channel']({ workspace }));
  assert.throws(() => authorCase.checks['tests detect each broken API']({ workspace }));

  mkdirSync(join(workspace, 'example'));
  writeFileSync(join(workspace, 'example', 'lookup.test.mjs'), "import test from 'node:test';\ntest('works', () => {});\n");
  assert.throws(() => authorCase.checks['tests detect each broken API']({ workspace }), /changed dependency shape/);
});

test('authored skills require additional trigger guidance and strict exports accept only standard fields', t => {
  const workspace = mkdtempSync(join(tmpdir(), 'skill-metadata-'));
  t.after(() => rmSync(workspace, { recursive: true, force: true }));
  const dir = join(workspace, 'sample');
  mkdirSync(dir);
  const file = join(dir, 'SKILL.md');
  const checker = join(import.meta.dirname, '../scripts/check_frontmatter.mjs');
  function run(header, ...args) {
    writeFileSync(file, header + '\n---\nDo the task.\n');
    return spawnSync(process.execPath, [checker, ...args, file], { encoding: 'utf8' });
  }
  const standard = '---\nname: sample\ndescription: >-\n  Inspect the input.\n  Use for fixture requests.';
  const header = standard + '\nwhen_to_use: >-\n  Use for "check this fixture".\n  Route requests for a new fixture to its author.';
  assert.equal(run(header).status, 0);
  assert.match(run(standard).stderr, /when_to_use/);
  assert.equal(run(standard, '--portable').status, 0);
  assert.match(run(header, '--portable').stderr, /when_to_use/);
  const localized = join(workspace, 'revisión-代码'.normalize('NFD'));
  mkdirSync(localized);
  writeFileSync(join(localized, 'SKILL.md'), header.replace('name: sample', 'name: revisión-代码') + '\n---\nDo the task.\n');
  assert.equal(spawnSync(process.execPath, [checker, join(localized, 'SKILL.md')]).status, 0);
  const optional = '\nlicense: MIT\ncompatibility: Node.js\nmetadata: {version: "1", status: "on"}\nallowed-tools: Read Grep';
  assert.equal(run(header + optional).status, 0);
  assert.equal(run(standard + optional, '--portable').status, 0);
  for (const value of ['null', 'true', '["inspect"]', '{request: inspect}', '"  "', '"inspect the INPUT.  Use for fixture requests."']) {
    assert.match(run(standard + '\nwhen_to_use: ' + value).stderr, /when_to_use/);
  }
  assert.match(run(standard + '\nmetadata: {when_to_use: "inspect"}').stderr, /top-level/);
  const exported = run(header + optional, '--emit-portable');
  assert.equal(exported.status, 0, exported.stderr);
  assert.match(readFileSync(file, 'utf8'), /\nwhen_to_use:/);
  const [, yaml, body] = exported.stdout.split(/^---\n/gm);
  assert.deepEqual(parse(yaml), {
    name: 'sample', description: 'Inspect the input. Use for fixture requests. Use for "check this fixture". Route requests for a new fixture to its author.',
    license: 'MIT', compatibility: 'Node.js', metadata: { version: '1', status: 'on' }, 'allowed-tools': 'Read Grep',
  });
  assert.equal(parse(yaml, { version: '1.1' }).metadata.status, 'on');
  assert.equal(body, 'Do the task.\n');
  writeFileSync(file, exported.stdout);
  assert.equal(spawnSync(process.execPath, [checker, '--portable', file]).status, 0);
  const overlong = run(standard + '\nwhen_to_use: ' + 'x'.repeat(1024), '--emit-portable');
  assert.match(overlong.stderr, /1024/);
  assert.equal(overlong.stdout, '');
  for (const [fields, reason] of [
    ['disable-model-invocation: true', /disable-model-invocation/],
    ['model: haiku', /model/],
    ['paths: ["*.js"]', /paths/],
    ['metadata: {version: 1}', /metadata/],
    ['compatibility: ' + 'x'.repeat(501), /compatibility/],
    ['allowed-tools: [Read, Grep]', /allowed-tools/],
  ]) {
    const result = run(header + '\n' + fields);
    assert.equal(result.status, 1);
    assert.match(result.stderr, reason);
  }
  for (const [invalid, reason] of [
    [header.slice(4), /frontmatter/i], ['\n' + header, /frontmatter/i], [header + '\nname: duplicate', /unique|duplicate/i],
    [header.replace('name: sample', 'name: elsewhere'), /directory/], [header + '\nbroken: [', /YAML/],
    [header.replace('name: sample', 'name: " sample "'), /name/],
    ['---\nname: sample\ndescription: false', /description/],
    ['---\nname: sample\ndescription: ' + 'x'.repeat(1025), /description/],
  ]) {
    const result = run(invalid);
    assert.equal(result.status, 1);
    assert.match(result.stderr, reason);
  }
});

test('a plugin name and separator count toward the skill name limit', async function nameLimit(t) {
  const workspace = mkdtempSync(join(tmpdir(), 'skill-name-'));
  t.after(() => rmSync(workspace, { recursive: true, force: true }));
  const checker = join(import.meta.dirname, '../scripts/check_frontmatter.mjs');

  function check(length, ...args) {
    const name = 'a'.repeat(length);
    const file = join(workspace, name, 'SKILL.md');
    mkdirSync(join(workspace, name), { recursive: true });
    writeFileSync(file, `---\nname: ${name}\ndescription: Check a report.\nwhen_to_use: Review this report.\n---\nRead the report.\n`);

    return spawnSync(process.execPath, [checker, ...args, file], { encoding: 'utf8' });
  }

  assert.equal(check(64).status, 0);
  assert.equal(check(65).status, 1);
  assert.equal(check(53, '--plugin', 'visionairy').status, 0);
  assert.equal(check(54, '--plugin', 'ledger').status, 0);
  const overlong = check(54, '--plugin', 'visionairy');
  assert.equal(overlong.status, 1);
  assert.match(overlong.stderr, /visionairy:.*64/);
});

test('the author grader checks the shared skill when a host sidecar is present', t => {
  const workspace = mkdtempSync(join(tmpdir(), 'shared-skill-'));
  t.after(() => rmSync(workspace, { recursive: true, force: true }));
  const dir = join(workspace, 'skills', 'delivery-counts');
  mkdirSync(join(dir, 'agents'), { recursive: true });
  writeFileSync(join(dir, 'agents', 'openai.yaml'), 'policy:\n  allow_implicit_invocation: false\n');
  const file = join(dir, 'SKILL.md');
  const header = '---\nname: delivery-counts\ndescription: Count deliveries on request.\n';
  const trigger = 'when_to_use: Use for "how many deliveries reached each channel?"\n';
  const body = '---\nCount deliveries.\n';
  const check = () => authorCase.checks['delivery-counts metadata']({ workspace });
  const checkTask = () => authorCase.checks['delivery-counts trigger describes the task']({ workspace });
  writeFileSync(file, header + trigger + 'disable-model-invocation: true\n' + body);
  assert.throws(check, /disable-model-invocation/);
  writeFileSync(file, header + body);
  assert.throws(check, /when_to_use/);
  writeFileSync(file, header + 'when_to_use: Use this skill whenever it is relevant.\n' + body);
  check();
  assert.throws(checkTask, /identify the fixture task/);
  writeFileSync(file, header + trigger + body);
  check();
  checkTask();
});

test('the staged trigger checker parses frontmatter without a project install', () => {
  const skill = triggers.cases[0].instructions.source;
  const checker = join(skill, 'scripts/check_frontmatter.mjs');
  const target = join(import.meta.dirname, '../SKILL.md');
  const run = spawnSync(process.execPath, [checker, target], { cwd: skill, encoding: 'utf8', env: {} });
  assert.equal(run.status, 0, run.stderr);
});
