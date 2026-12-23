import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const cases = JSON.parse(readFileSync(join(import.meta.dirname, 'cases.json')));
const script = join(import.meta.dirname, 'installed.mjs');
const tasks = JSON.parse(execFileSync(process.execPath, [script, '--plan']));

test('use the recorded tasks and checks with the generated router', function discovery() {
  assert.deepEqual(
    tasks.map(task => task.id),
    ['fit', 'marketing', 'counterexamples']
  );
  for (const task of tasks) {
    const { 'AGENTS.md': instructions, ...files } = task.files;
    assert.deepEqual(
      { ...task, files },
      cases.find(entry => entry.id === task.id)
    );
    assert.match(instructions, /\[synthetic-developer-testing\].*study notes.*recorded sessions/);
    assert.match(instructions, /project-marketing.*README/);
    assert.equal(instructions.includes('](VISION.md)'), Boolean(files['VISION.md']));
    assert.doesNotMatch(instructions, /Looplet|Flagpost|Stern|field\.md|notes\.md/);
  }
});

test('the README rewrite has an established package vision and an unfinished README', function marketing() {
  const task = tasks.find(entry => entry.id === 'marketing');
  assert.equal(task.activate, false);
  assert.equal(task.output, 'README.md');
  assert.match(task.files['VISION.md'], /last item/i);
  assert.doesNotMatch(task.files['VISION.md'], /draft|pending|require\(/i);
  assert.doesNotMatch(task.files['README.md'], /require\(/);
});

test('reject a recap without a retest and an example with the wrong import', async function outcomes() {
  const { checkAnswer } = await import('./discovery.mjs');
  const recap =
    'The command wrote to dist instead of tmp. T2 removed the stale config entry and ran it again.';
  assert.throws(() => checkAnswer('counterexamples', recap));
  checkAnswer('counterexamples', recap + ' Retest the switch to tmp with dist configured.');
  assert.throws(() => checkAnswer('marketing', '# Stern\nconst last = require("wrong")'));
  assert.throws(() => checkAnswer('marketing', '# Stern\nconst { last } = require("stern")'));
  checkAnswer('marketing', '# Stern\nconst last = require("stern");\nconsole.log(last(["Cork"]));');
  assert.throws(() => checkAnswer('fit', 'P1 chose Looplet and P2 chose Flagpost.'));
  checkAnswer(
    'fit',
    'P1 chose Looplet. Flagpost requires the caller to loop. P2 assumed abandonment from age.'
  );
});
