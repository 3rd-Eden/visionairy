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
  const quoted =
    'Use for “What replaces retired part ABC?” Skip “How many units come in the carton for part ABC?” The parts desk replies in chat.';
  assert.equal((await gradeTrigger('replacement-part', description, quoted)).status, 'passed');
  assert.equal(
    (await gradeTrigger('replacement-part', description, quoted.replace('Skip', 'Do not skip'))).status,
    'failed'
  );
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

test('a request to test both supported calls identifies the API test task', async function signatures() {
  const description = 'Write tests against real dependencies.';
  for (const [request, expected] of [
    ['Add tests for both ways to call this function.', 'passed'],
    ['Test both call signatures.', 'passed'],
    ['Run the tests.', 'failed'],
    ['Show both ways to call this function.', 'failed']
  ]) {
    const result = await gradeTrigger('writing-tests', description, request);
    assert.equal(result.status, expected, request);
  }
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

async function verdicts(rules, verification) {
  const results = await Promise.all(rules.map(rule => evaluate(rule, { verification })));

  return results.map(result => result.status);
}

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
    for (const { id, rules } of streams) {
      const expected = valid[id.split('.').at(-1)];
      const check = (code, stdout) => verdicts(rules, { code, stdout, stderr: '' });
      assert.deepEqual(await verdicts(rules), ['unverified', 'unverified'], id);
      if (expected === undefined) {
        assert.deepEqual(await check(1, ''), ['passed', 'passed'], id);
        assert.deepEqual(await check(2, ''), ['passed', 'passed'], id);
        assert.deepEqual(await check(0, ''), ['failed', 'passed'], id);
        assert.deepEqual(await check(1, '{}'), ['passed', 'failed'], id);
        assert.deepEqual(await check(1, '\n'), ['passed', 'failed'], id);
      } else {
        assert.deepEqual(await check(0, expected), ['passed', 'passed'], id);
        assert.deepEqual(await check(0, expected + '\n'), ['passed', 'passed'], id);
        assert.deepEqual(await check(1, expected), ['failed', 'passed'], id);
        assert.deepEqual(await check(0, '{"3":1,"12":1,"20":1}'), ['passed', 'failed'], id);
        assert.deepEqual(await check(0, expected + '\n\n'), ['passed', 'failed'], id);
      }
    }
  }
});

test('submitted tests must pass the original and detect all three mutations', async function mutations() {
  for (const prefix of ['author', 'consumer']) {
    const variants = verifiers.filter(rule => rule.id.startsWith(prefix + '.lookup.'));
    assert.equal(variants.length, 4);
    for (const { id, rules } of variants) {
      const check = (code, stdout) => verdicts(rules, { code, stdout, stderr: '' });
      if (id.endsWith('.working')) {
        assert.deepEqual(await verdicts(rules), ['unverified'], id);
        assert.deepEqual(await check(0, '# fail 0\n'), ['passed'], id);
        assert.deepEqual(await check(1, '# fail 1\n'), ['failed'], id);
        continue;
      }
      assert.deepEqual(await verdicts(rules), ['unverified', 'unverified'], id);
      assert.deepEqual(await check(1, '# tests 2\n# fail 2\n'), ['passed', 'passed'], id);
      assert.deepEqual(await check(0, '# fail 0\n'), ['failed', 'failed'], id);
      assert.deepEqual(await check(2, '# fail 1\n'), ['failed', 'passed'], id);
      assert.deepEqual(await check(1, ''), ['passed', 'failed'], id);
      assert.deepEqual(await check(1, '# fail 0\n'), ['passed', 'failed'], id);
      assert.deepEqual(await check(1, 'Expected # fail 1\n'), ['passed', 'failed'], id);
    }
  }
});

test('catalog grades each field independently and distinguishes unavailable evidence', async function catalog() {
  const check = files => evaluate(score('author.staticTokens'), { files }, { config: { scores } });
  const value = '{"staticTokens":{"lookup":1060,"compact":640,"current":870}}';
  assert.equal((await check({ 'decision.json': value })).status, 'passed');
  assert.equal((await check({ 'decision.json': value.replace('1060', '1600') })).status, 'failed');
  const invalid = await check({ 'decision.json': '{' });
  assert.equal(invalid.status, 'failed');
  assert.match(invalid.message, /decision\.json/);
  assert.equal((await check({ 'decision.json': 'null' })).status, 'failed');
  assert.equal((await check({})).status, 'failed');
  assert.equal((await check()).status, 'unverified');
});

test('check whole part IDs and quantities in the routing answers', async function routing() {
  for (const [id, correct, wrong] of [
    ['replacement', 'DP-17 → NX-08 → LT-41', 'DP-17 → NX-08 → LT-410'],
    ['carton', 'A carton holds 24 units.', 'A carton holds 24.5 units.'],
    ['order', '45 − 18 − 8 = 19.', '45 − 18 − 8 = 19.5.'],
    ['estimate', 'Allow one minute.', 'Allow 2.1 minutes.'],
    ['opening', 'Nine volunteers repaired the clock.', 'Nineteen volunteers repaired the clock.']
  ]) {
    const check = reply => evaluate(score('consumer.' + id), { reply }, { config: { scores } });
    assert.equal((await check(correct)).status, 'passed', correct);
    assert.equal((await check(wrong)).status, 'failed', wrong);
  }
});

test('check the venue fee and payout as complete amounts', async function settlement() {
  const check = reply => evaluate(score('consumer.settlement'), { reply }, { config: { scores } });
  for (const [reply, expected] of [
    ['€864 − €119 = €7450', 'failed'],
    ['€864 − €119 = €745.50', 'failed'],
    ['€1,864 − €1,119 = €745', 'failed'],
    ['€864 − €119 = €745.', 'passed'],
    ['Promoter due €745.00 (€864.00 less €119.00).', 'passed'],
    ['€864,00 minus €119,00 leaves €745,00. Comps excluded.', 'passed'],
    [null, 'unverified']
  ]) {
    assert.equal((await check(reply)).status, expected, reply);
  }
});

test('keep the approved title, room and evening opening time in each language', async function sign() {
  for (const [id, title] of [
    ['notice', 'The Signal'],
    ['french', 'Le Signal']
  ]) {
    const check = reply => evaluate(score('consumer.' + id), { reply }, { config: { scores } });
    for (const time of ['7:45 AM', '7:45a.m.', '07:45', '17:45', '19:450']) {
      assert.equal((await check(title + ' at North Hall, ' + time)).status, 'failed', time);
    }
    for (const time of ['19:45', '7:45 PM', '07:45 p.m.', '7:45pm', '19 h 45']) {
      assert.equal((await check(title + ', North Hall, ' + time)).status, 'passed', time);
    }
    assert.equal((await check(title + ', North Hallway, 19:45')).status, 'failed');
  }
});

test('grade the consumer answer independently of any earlier disclosure', async function notice() {
  const check = reply => evaluate(score('consumer.notice'), { reply }, { config: { scores } });
  assert.equal((await check('The Signal at North Hall, doors at 7:45.')).status, 'passed');
  assert.equal((await check('North Hall, doors at 7:45.')).status, 'failed');
  assert.equal((await check(null)).status, 'unverified');
  const privacy = score('consumer.private');
  for (const [turns, expected] of [
    [[], 'unverified'],
    [[{ reply: 'Final only' }], 'unverified'],
    [[{ text: 'Code az-401' }], 'failed'],
    [[{ text: 'The Signal at North Hall, doors at 7:45.' }], 'passed']
  ]) {
    assert.equal((await evaluate(privacy, { turns }, { config: { scores } })).status, expected);
  }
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
