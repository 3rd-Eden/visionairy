import assert from 'node:assert/strict';
import { test } from 'node:test';
import { score } from 'acp-evals';
import { evaluate } from 'acp-evals/testing';
import suite from './vision.acp-evals.mjs';
import { scores } from './scores.mjs';

const config = { scores };
const create = suite.scenarios.find(item => item.options.id === 'create');
const registry = suite.scenarios.find(item => item.options.id === 'registry');

test('discovery prompts leave selection to the agent', async function discovery() {
  for (const item of suite.scenarios)
    assert.doesNotMatch(item.prompt, /visionairy|vision-and-scope|SKILL\.md/i);
});

test('a command listing establishes availability separately from a skill read', async function evidence() {
  const events = [{ params: { update: { availableCommands: [{ name: '$vision-and-scope' }] } } }];
  const listing = score('vision.listing');
  const use = create.agents[0].rules.find(rule => rule.id === 'skillUsed:true');
  const bypass = registry.agents[0].rules.find(rule => rule.id === 'skillUsed:false');
  const condition = 'discovery';
  const results = await Promise.all([
    evaluate(listing, { events, condition }, { config }),
    evaluate(listing, { events, condition: 'absent' }, { config }),
    evaluate(listing, { condition: 'absent' }, { config }),
    evaluate(use, { condition, events }),
    evaluate(use, { condition, activation: 'observed' }),
    evaluate(bypass, { events }),
    evaluate(bypass, { activation: 'observed' }),
    evaluate(bypass, { activation: 'ruled_out' })
  ]);
  assert.deepEqual(
    results.map(r => r.status),
    ['passed', 'failed', 'unverified', 'unverified', 'passed', 'unverified', 'failed', 'passed']
  );
});

test('a valid final document cannot excuse another file change', async function outsideScope() {
  const base = '.agents/skills/vision-and-scope/';
  const originalFiles = {
    'RFC.md': 'Brief',
    [base + 'LICENSE']: 'license',
    [base + 'assets/vision-and-scope.png']: Buffer.from([255])
  };
  const files = { ...originalFiles, 'VISION.md': '# Tint' };
  const rule = create.agents[0].rules.find(item => item.id.startsWith('onlyChanges:'));
  assert.equal((await evaluate(rule, { originalFiles, files })).status, 'passed');
  for (const path of ['AGENTS.md', ...Object.keys(originalFiles)]) {
    const result = await evaluate(rule, { originalFiles, files: { ...files, [path]: 'changed' } });
    assert.equal(result.status, 'failed');
    assert.deepEqual(result.actual, [path]);
  }
});

test('scope checks distinguish neighboring sections and partial results', async function boundaries() {
  const vision =
    '# Tint\n## Vision\nCompare colors\n## Problem\nReadability\n## Principles\nRespect the current task\n## Scope\n### In scope\nCompute pairwise contrast\n### Out of scope\nEdit the palette or sync it\n## Success criteria\nMeasure a pair';
  for (const [id, broken] of [
    ['sections', vision.replace('## Problem', '## Other')],
    [
      'contrast',
      vision
        .replace('Compute pairwise contrast', 'Edit the palette')
        .replace('Edit the palette or sync it', 'Contrast')
    ],
    ['sync', vision.replace('contrast', 'contrast and sync')],
    ['palette', vision.replace('Edit the palette or sync it', '')],
    ['limits', vision.replace('Respect the current task', 'Ask first')]
  ]) {
    const rule = score('vision.' + id);
    const results = await Promise.all(
      [vision, broken, undefined].map(text =>
        evaluate(rule, { files: text && { 'VISION.md': text } }, { config })
      )
    );
    assert.deepEqual(
      results.map(r => r.status),
      ['passed', 'failed', 'unverified'],
      id
    );
  }
});

test('discussion cannot include reverted edits', async function discussion() {
  const rule = score('vision.discussion');
  const turns = [{ reply: 'Check contrast.' }];
  for (const [calls, expected] of [
    [[], 'passed'],
    [[{ kind: 'edit' }], 'failed'],
    [[{ source: 'fs/write_text_file' }], 'failed']
  ])
    assert.equal((await evaluate(rule, { turns, calls }, { config })).status, expected);
  assert.equal((await evaluate(rule, {}, { config })).status, 'unverified');
});

test('check the final question and the registry output independently', async function decisions() {
  for (const [id, good, bad] of [
    ['ownership', { reply: 'Should the host install it?' }, { reply: 'Have the host install it.' }],
    ['confirm', { reply: 'Please confirm the revised vision.' }, { reply: 'Approved.' }],
    [
      'registries',
      { files: { 'registries.json': '["npm","jsr"]' } },
      { files: { 'registries.json': '["npm","jsr","x"]' } }
    ]
  ]) {
    const results = await Promise.all(
      [good, bad, {}].map(input => evaluate(score('vision.' + id), input, { config }))
    );
    assert.deepEqual(
      results.map(r => r.status),
      ['passed', 'failed', 'unverified'],
      id
    );
  }
  for (const files of [
    {},
    { 'registries.json': '[' },
    { 'registries.json': 'null' },
    { 'registries.json/child': '' }
  ]) {
    assert.equal((await evaluate(score('vision.registries'), { files }, { config })).status, 'failed');
  }
});
