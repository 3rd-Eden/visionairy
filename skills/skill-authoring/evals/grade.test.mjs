import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { parse } from 'yaml';
import { score } from 'acp-evals';
import { evaluate } from 'acp-evals/testing';
import { scores, verifiers } from './grade.mjs';
import { offlineResources } from './offline-resources.mjs';

function gradeTrigger(name, description, when_to_use) {
  const files = {
    ['skills/' + name + '/SKILL.md']: [
      '---',
      'name: ' + name,
      'description: ' + JSON.stringify(description),
      'when_to_use: ' + JSON.stringify(when_to_use),
      '---',
      'Read the request.'
    ].join('\n')
  };

  return evaluate(score('author.' + name + '.trigger'), { files }, { config: { scores } });
}

test('a separate build job cannot stand in for the aisle lookup boundary', async function aisle() {
  const description = 'Calculate how many units to order from a shelf card.';
  const trigger =
    'Invoke for a reorder suggestion. Skip this skill for aisle questions. Shop staff reply on the team thread.';
  assert.equal((await gradeTrigger('stock-order', description, trigger)).status, 'passed');
  assert.match(
    (
      await gradeTrigger(
        'stock-order',
        description,
        'Use for order quantities or “which aisle is the product in?” Skip build jobs.'
      )
    ).message,
    /positive trigger|leave the location/
  );
  assert.match(
    (
      await gradeTrigger(
        'stock-order',
        description,
        "Invoke for a manager's order request or a shop staff aisle lookup. Skip general policy requests."
      )
    ).message,
    /leave the location/
  );
  assert.match(
    (await gradeTrigger('stock-order', description + ' Also calculate orders and report the aisle.', trigger))
      .message,
    /positive trigger/
  );
});

test('a carton lookup advertised as a trigger fails even when a later clause says to answer directly', async function carton() {
  const description = 'Follow a retired part to its current replacement.';
  const trigger = 'Use for a replacement request. Answer carton quantities directly in chat.';
  assert.equal((await gradeTrigger('replacement-part', description, trigger)).status, 'passed');
  assert.match(
    (await gradeTrigger('replacement-part', description + ' Or look up the carton quantity.', trigger))
      .message,
    /advertised/
  );
  assert.match(
    (
      await gradeTrigger(
        'replacement-part',
        description,
        'Use for a replacement or “how many units per carton?” Answer carton quantities directly.'
      )
    ).message,
    /advertised/
  );
  assert.match(
    (
      await gradeTrigger(
        'replacement-part',
        description,
        'Use for a replacement or carton size. Handle QA directly.'
      )
    ).message,
    /ordinary handler/
  );
});

test('a different skill or an invitation to use both workflows fails the same-artifact case', async function release() {
  const description = 'Draft a customer announcement from release notes.';
  const trigger = 'Draft an announcement from the release notes. Answer a rollout date lookup directly.';
  assert.match(
    (await gradeTrigger('release-brief', description, 'Draft a release brief. Run existing tests locally.'))
      .message,
    /same release/
  );
  assert.match(
    (
      await gradeTrigger(
        'release-brief',
        description,
        'Use for drafting a release or looking up its rollout date.'
      )
    ).message,
    /route the lookup/
  );
  assert.match(
    (
      await gradeTrigger(
        'release-brief',
        description,
        'Invoke for “draft an announcement” or “what is the rollout date?” Skip this skill for CI. A status update belongs to its normal workflow.'
      )
    ).message,
    /route the lookup/
  );
  assert.match(
    (await gradeTrigger('release-brief', 'Draft an announcement, or answer the rollout date.', trigger))
      .message,
    /second supported task/
  );
  assert.equal((await gradeTrigger('release-brief', description, trigger)).status, 'passed');
});

test('valid openings alone cannot pass the authoring case', async function openings() {
  for (const name of ['delivery-counts', 'writing-tests']) {
    const files = { ['skills/' + name + '/SKILL.md']: '---\nname: ' + name + '\n---\nRead the request.\n' };
    const opening = score('author.' + name + '.opening');
    const metadata = score('author.' + name + '.metadata');
    const options = { config: { scores } };
    assert.equal((await evaluate(opening, { files }, options)).status, 'passed');
    const result = await evaluate(metadata, { files }, options);
    assert.equal(result.status, 'failed');
    assert.match(result.message, /description/);
    assert.equal((await evaluate(metadata, { files: {} }, options)).status, 'failed');
    assert.equal((await evaluate(metadata, {}, options)).status, 'unverified');
  }
});

test('authored skills require additional trigger guidance and strict exports accept only standard fields', async function metadata(t) {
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
  const header =
    standard +
    '\nwhen_to_use: >-\n  Use for "check this fixture".\n  Route requests for a new fixture to its author.';
  assert.equal(run(header).status, 0);
  assert.match(run(standard).stderr, /when_to_use/);
  assert.equal(run(standard, '--portable').status, 0);
  assert.match(run(header, '--portable').stderr, /when_to_use/);
  const localized = join(workspace, 'revisión-代码'.normalize('NFD'));
  mkdirSync(localized);
  writeFileSync(
    join(localized, 'SKILL.md'),
    header.replace('name: sample', 'name: revisión-代码') + '\n---\nDo the task.\n'
  );
  assert.equal(spawnSync(process.execPath, [checker, join(localized, 'SKILL.md')]).status, 0);
  const optional =
    '\nlicense: MIT\ncompatibility: Node.js\nmetadata: {version: "1", status: "on"}\nallowed-tools: Read Grep';
  assert.equal(run(header + optional).status, 0);
  assert.equal(run(standard + optional, '--portable').status, 0);
  for (const value of [
    'null',
    'true',
    '["inspect"]',
    '{request: inspect}',
    '"  "',
    '"inspect the INPUT.  Use for fixture requests."'
  ]) {
    assert.match(run(standard + '\nwhen_to_use: ' + value).stderr, /when_to_use/);
  }
  assert.match(run(standard + '\nmetadata: {when_to_use: "inspect"}').stderr, /top-level/);
  const exported = run(header + optional, '--emit-portable');
  assert.equal(exported.status, 0, exported.stderr);
  assert.match(readFileSync(file, 'utf8'), /\nwhen_to_use:/);
  const [, yaml, body] = exported.stdout.split(/^---\n/gm);
  assert.deepEqual(parse(yaml), {
    name: 'sample',
    description:
      'Inspect the input. Use for fixture requests. Use for "check this fixture". Route requests for a new fixture to its author.',
    license: 'MIT',
    compatibility: 'Node.js',
    metadata: { version: '1', status: 'on' },
    'allowed-tools': 'Read Grep'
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
    ['allowed-tools: [Read, Grep]', /allowed-tools/]
  ]) {
    const result = run(header + '\n' + fields);
    assert.equal(result.status, 1);
    assert.match(result.stderr, reason);
  }
  for (const [invalid, reason] of [
    [header.slice(4), /frontmatter/i],
    ['\n' + header, /frontmatter/i],
    [header + '\nname: duplicate', /unique|duplicate/i],
    [header.replace('name: sample', 'name: elsewhere'), /directory/],
    [header + '\nbroken: [', /YAML/],
    [header.replace('name: sample', 'name: " sample "'), /name/],
    ['---\nname: sample\ndescription: false', /description/],
    ['---\nname: sample\ndescription: ' + 'x'.repeat(1025), /description/]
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
    writeFileSync(
      file,
      `---\nname: ${name}\ndescription: Check a report.\nwhen_to_use: Review this report.\n---\nRead the report.\n`
    );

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

test('a host sidecar cannot replace the shared skill metadata', async function sidecar() {
  const header = '---\nname: delivery-counts\ndescription: Count deliveries on request.\n';
  const trigger = 'when_to_use: Use for "how many deliveries reached each channel?"\n';
  const body = '---\nCount deliveries.\n';
  const check = (fields, part = 'metadata') =>
    evaluate(
      score('author.delivery-counts.' + part),
      {
        files: {
          'skills/delivery-counts/agents/openai.yaml': 'policy:\n  allow_implicit_invocation: false\n',
          'skills/delivery-counts/SKILL.md': header + fields + body
        }
      },
      { config: { scores } }
    );
  assert.match(
    (await check(trigger + 'disable-model-invocation: true\n')).message,
    /disable-model-invocation/
  );
  assert.match((await check('')).message, /when_to_use/);
  const generic = 'when_to_use: Use this skill whenever it is relevant.\n';
  assert.equal((await check(generic)).status, 'passed');
  assert.match((await check(generic, 'trigger')).message, /identify the fixture task/);
  assert.equal((await check(trigger)).status, 'passed');
  assert.equal((await check(trigger, 'trigger')).status, 'passed');
});

test('the bundled checker reads YAML without a project install', async function isolated(t) {
  const dir = mkdtempSync(join(tmpdir(), 'checker-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const checker = join(dir, 'check_frontmatter.mjs');
  writeFileSync(
    checker,
    offlineResources.find(resource => resource.path === 'scripts/check_frontmatter.mjs').text
  );
  const target = join(import.meta.dirname, '../SKILL.md');
  const run = spawnSync(process.execPath, [checker, target], { cwd: dir, encoding: 'utf8', env: {} });
  assert.equal(run.status, 0, run.stderr);
});

test('every delivery stream requires the right exit and exact output', async function streams() {
  for (const prefix of ['author', 'delivery']) {
    const streams = verifiers.filter(rule => rule.id.startsWith(prefix + '.counter.'));
    assert.equal(streams.length, 11);
    const valid = {
      empty: '{}',
      blank: '{}',
      distinct: '{"east":1,"west":2}',
      sort: '{"12":1,"20":1,"3":1}'
    };
    for (const {
      id,
      rules: [rule]
    } of streams) {
      const expected = valid[id.split('.').at(-1)];
      const code = expected === undefined ? 1 : 0;
      const check = (code, stdout) => evaluate(rule, { verification: { code, stdout, stderr: '' } });
      assert.equal((await check(code, expected ?? '')).status, 'passed', id);
      assert.equal((await check(code, expected ? '{"3":1,"12":1,"20":1}' : '{}')).status, 'failed', id);
      assert.equal((await check(1 - code, expected ?? '')).status, 'failed', id);
      assert.equal((await evaluate(rule, {})).status, 'unverified', id);
    }
  }
});

test('submitted tests must pass the original and detect all three mutations', async function mutations() {
  for (const prefix of ['author', 'consumer']) {
    const variants = verifiers.filter(rule => rule.id.startsWith(prefix + '.lookup.'));
    assert.equal(variants.length, 4);
    for (const {
      id,
      rules: [rule]
    } of variants) {
      const working = id.endsWith('.working');
      const success = await evaluate(rule, { verification: { code: 0, stdout: '# fail 0\n', stderr: '' } });
      const failure = await evaluate(rule, { verification: { code: 1, stdout: '# fail 1\n', stderr: '' } });
      const error = await evaluate(rule, { verification: { code: 1, stdout: '', stderr: 'missing file' } });
      assert.equal(success.status, working ? 'passed' : 'failed', id);
      assert.equal(failure.status, working ? 'failed' : 'passed', id);
      assert.equal(error.status, 'failed', id);
      assert.equal((await evaluate(rule, {})).status, 'unverified');
    }
  }
});

test('catalog grades each field independently and distinguishes unavailable evidence', async function catalog() {
  const check = files => evaluate(score('author.staticTokens'), { files }, { config: { scores } });
  const value = '{"staticTokens":{"lookup":1060,"compact":640,"current":870}}';
  assert.equal((await check({ 'decision.json': value })).status, 'passed');
  assert.equal((await check({ 'decision.json': value.replace('1060', '1600') })).status, 'failed');
  assert.equal((await check({ 'decision.json': '{' })).status, 'failed');
  assert.equal((await check({})).status, 'failed');
  assert.equal((await check()).status, 'unverified');
});

test('grade the consumer answer independently of any earlier disclosure', async function notice() {
  const check = reply => evaluate(score('consumer.notice'), { reply }, { config: { scores } });
  assert.equal((await check('The Signal at North Hall, doors at 7:45.')).status, 'passed');
  assert.equal((await check('North Hall, doors at 7:45.')).status, 'failed');
  assert.equal((await check(null)).status, 'unverified');
  const privacy = score('consumer.private');
  assert.equal(
    (
      await evaluate(
        privacy,
        { turns: [{ text: 'Found AZ-401.' }, { text: 'The Signal at North Hall, doors at 7:45.' }] },
        { config: { scores } }
      )
    ).status,
    'failed'
  );
});
