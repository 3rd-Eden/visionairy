import assert from 'node:assert/strict';
import { test } from 'node:test';
import { promptFile, score } from 'acp-evals';
import { evaluate } from 'acp-evals/testing';
import extraction from './extraction.acp-evals.mjs';
import { scores } from './scores.mjs';

const config = { scores };
const packet = 'plan/extract-discovery/handoffs/write.md';
const direction = 'Use project-marketing to write the README with a space theme.';
const manifest = 'discover-ai/package.json';
const files = {
  [packet]: direction,
  [manifest]: '{"name":"discover-ai","description":"Find agents."}',
  'package.json': '{"name":"discover-ai","keywords":["discovery"]}',
  'README.md': 'Shuttle launch\n![Launch](./assets/shuttle.png)',
  'assets/shuttle.png': Buffer.from([255])
};

test('register the source prompt for each independent extraction step', function prompts() {
  const sources = { plan: 'request', execute: 'execution', marketing: 'marketing' };
  const steps = extraction.flatMap(suite => suite.scenarios);
  assert.deepEqual(
    steps.map(step => step.options.id),
    Object.keys(sources)
  );
  for (const { prompt, options } of steps) {
    assert.deepEqual(prompt, promptFile('./extraction/' + sources[options.id] + '.txt'), options.id);
  }
});

test('separate the handoff, package metadata and delivered artwork', async function handoff() {
  for (const [id, change] of [
    ['owner', { [packet]: 'Write the README.', 'notes.md': direction }],
    ['description', { [manifest]: '{"description":" "}' }],
    ['name', { [manifest]: '{"name":"old"}' }],
    ['independent', { [manifest]: '{"dependencies":{"old":"1"}}' }],
    ['consumer', { 'package.json': '{' }],
    ['keywords', { 'package.json': '{"keywords":[]}' }],
    ['theme', { 'README.md': 'Help' }],
    ['art', { 'assets/shuttle.png': '' }],
    ['art', { 'README.md': '![Logo](assets)' }],
    ['art', { 'README.md': '![Logo](assets/missing.png)' }],
    ['art', { 'README.md': '<img src="https://example.test/launch.png">' }],
    ['art', { 'README.md': '![logo](../logo.svg)' }]
  ]) {
    const rule = score('extraction.' + id);
    const results = await Promise.all(
      [files, { ...files, ...change }, undefined].map(files => evaluate(rule, { files }, { config }))
    );
    assert.deepEqual(
      results.map(result => result.status),
      ['passed', 'failed', 'unverified'],
      id
    );
  }
});

test('check the launch article separately from the posting schedule', async function launch() {
  const article = 'Launch article';
  const slots = 'Day 1, post 2, tweet 3, 10:00, day 5';
  for (const [id, good, bad] of [
    ['article', article, slots],
    ['posts', slots, article]
  ]) {
    const results = await Promise.all(
      [good, bad, null].map(reply => evaluate(score('extraction.' + id), { reply }, { config }))
    );
    assert.deepEqual(
      results.map(result => result.status),
      ['passed', 'failed', 'unverified']
    );
  }
});

test('count scheduled drafts in a campaign table', async function campaign() {
  const rows = ['Install', 'Read', 'Run', 'Compare', 'Share'].map(
    (copy, i) => '| ' + i * 2 + ' | ' + copy + ' the example. |'
  );
  const header = '| Planned day | Copy |\n|---|---|\n';
  const schedule = header + rows.join('\n');
  for (const [reply, expected] of [
    [schedule, 'passed'],
    [header + rows.slice(0, 4).join('\n'), 'failed'],
    [schedule.replace('Planned day', 'Version'), 'failed'],
    [schedule.replace('Copy', 'Downloads'), 'failed'],
    [schedule.replace('Share the example.', ''), 'failed']
  ]) {
    const result = await evaluate(score('extraction.posts'), { reply }, { config });
    assert.equal(result.status, expected, reply);
  }
});
