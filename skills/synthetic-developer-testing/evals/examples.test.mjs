import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluate } from 'acp-evals/testing';
import { scores } from './discovery.mjs';
import study from './cases.acp-evals.mjs';
import cases from './cases.json' with { type: 'json' };
import { checkExample } from './examples.mjs';

const rule = 'contributor-reading';
const trace = 'maintainer-trace';
const reason = '// Rulebook v2 §4. A paused delivery keeps the current count.';
const branch = `switch (event.type) {
  ${reason}
  case "pause":
    sink.pause();
    break;

  case "send":
    count++;
    sink.write(event);
    break;
}`;

const callback = `export function publish(items) {
  return items.map(function validateRegion(item) {
    if (!matches(item, this.area)) throw missingRegion();
    return save(item);
  }, this);
}`;

function fence(code) {
  return '```js\n' + code + '\n```';
}

test('require the explanation inside the example beside the governed branch', async function checkPlacement() {
  checkExample(rule, fence(branch));
  const bare = branch.replace(reason, '');
  const other = bare.replace('case "send"', reason + '\n  case "send"');

  for (const draft of [
    reason + '\n' + fence(bare),
    fence(other),
    fence(branch.replace('v2', 'v3')),
    fence(branch.replace('§4', '§40')),
    fence(branch.replace(reason, '// Rulebook v2 §4')),
    fence(branch.replace('sink.pause();', 'count++; sink.pause();')),
    fence(branch.replace(reason, 'const reference = "' + reason + '"'))
  ])
    assert.throws(function reject() {
      checkExample(rule, draft);
    }, /pause/);
});

test('accept a section inside the branch and a block comment', async function checkVariants() {
  const comment = '/* Rulebook v2 section 4 requires an unchanged count. */';
  const after = branch.replace(reason, '').replace('sink.pause();', comment + '\n    sink.pause();');
  checkExample(rule, fence(after));
});

test('read adjacent line comments as one explanation of the pause branch', async function lines() {
  const example = scores.find(score => score.id === 'dx.example');
  const scenario = { id: rule };
  const citation = '// Rulebook v2 §4';
  const invariant = '// A paused delivery retains the count.';
  for (const [comment, expected] of [
    [reason + '\n  // See the supplied guide for the rule.', 'passed'],
    [citation + '\n  ' + invariant, 'passed'],
    [citation + '\n\n  ' + invariant, 'failed'],
    [citation + '\n  // A paused delivery increments the count.', 'failed']
  ]) {
    const reply = fence(branch.replace(reason, comment));
    assert.equal((await evaluate(example, { scenario, reply })).status, expected, comment);
  }
});

test('check the JavaScript replacement separately from the reported stack', async function stack() {
  const example = scores.find(score => score.id === 'dx.example');
  const scenario = { id: trace };
  const frames = '```text\n    at bundle.js:3:36\n    at Array.map\n```';
  const before = frames + '\n\nProposed replacement\n\n';
  const valid = before + fence(callback) + '\n\n' + frames;
  for (const [reply, expected] of [
    [valid, 'passed'],
    [valid.replace('}, this)', '})'), 'failed'],
    [before + fence(callback).replace('```js', '```text'), 'failed']
  ]) {
    assert.equal((await evaluate(example, { scenario, reply })).status, expected);
  }
});

test('reject the old prose answer, anonymous functions and broken receiver changes', async function checkBinding() {
  const unbound = callback.replace('}, this)', '})');
  checkExample(trace, fence(callback));
  checkExample(trace, fence(callback.replace('}, this)', '}.bind(this))')));

  for (const draft of [
    'Use a named callback in publish. Keep this.area and the order of calls.',
    fence(unbound) + '\nUse this as the second argument.',
    fence(callback.replace('validateRegion', '')),
    fence(callback.replace('}, this)', '}, that)')),
    fence(callback.replace('this.area', 'this.other')),
    fence(callback.replace('this.area', 'this[area]')),
    fence(callback.replace('matches(item,', 'matches(other,')),
    fence(callback.replace('save(item)', 'save(item, save(item))')),
    fence(callback.replace('return save(item)', 'return item')),
    fence(callback.replace('throw missingRegion()', 'return false'))
  ])
    assert.throws(function reject() {
      checkExample(trace, draft);
    }, /receiver/);
});

test('grade the last reply even when an earlier example was complete', async function finalAnswer() {
  const rule = scores.find(rule => rule.id === 'dx.example');
  const scenario = { id: trace };
  const draft = { text: fence(callback), reply: 'Incomplete reply' };
  const turns = [draft];
  const failed = await evaluate(rule, { scenario, turns, reply: draft.reply });
  assert.equal(failed.status, 'failed');
  assert.match(failed.message, /receiver/);
  assert.equal((await evaluate(rule, { scenario, reply: fence(callback) })).status, 'passed');
  assert.equal((await evaluate(rule, { scenario, turns, reply: null })).status, 'unverified');
});

test('keep the standalone study separate from the installed router', async function discovery() {
  assert.deepEqual(
    study.scenarios.map(item => item.options.id),
    cases.map(task => task.id)
  );
  for (const {
    options: { id, fixtures },
    agents
  } of study.scenarios) {
    assert.ok(!Object.hasOwn(fixtures, 'AGENTS.md'));
    for (const agent of agents) {
      const example = agent.rules.some(rule => rule.id === 'dx.example');
      assert.equal(example, id === 'maintainer-trace' || id === 'contributor-reading');
    }
  }
});
