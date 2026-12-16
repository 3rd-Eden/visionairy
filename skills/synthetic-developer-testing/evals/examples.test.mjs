import assert from 'node:assert/strict';
import test from 'node:test';
import { checkExample, finalReply } from './examples.mjs';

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

test('require the explanation inside the example beside the governed branch', function checkPlacement() {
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
    fence(branch.replace(reason, 'const reference = "' + reason + '"')),
  ]) assert.throws(function reject() { checkExample(rule, draft); }, /pause/);
});

test('accept a section inside the branch and a block comment', function checkVariants() {
  const comment = '/* Rulebook v2 section 4 requires an unchanged count. */';
  const after = branch.replace(reason, '').replace('sink.pause();', comment + '\n    sink.pause();');
  checkExample(rule, fence(after));
});

test('reject the old prose answer, anonymous functions and broken receiver changes', function checkBinding() {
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
    fence(callback.replace('throw missingRegion()', 'return false')),
  ]) assert.throws(function reject() { checkExample(trace, draft); }, /receiver/);
});

test('only grade the last answer, including all its chunks', function checkFinalMessage() {
  function chunk(messageId, text) {
    return { sessionUpdate: 'agent_message_chunk', messageId, content: { text } };
  }

  const events = [chunk('first', fence(callback)), { sessionUpdate: 'tool_call' }, chunk('last', 'Incomplete'), chunk('last', ' reply')];
  assert.equal(finalReply(events), 'Incomplete reply');
  assert.throws(function reject() { checkExample(trace, finalReply(events)); });
  assert.equal(finalReply([chunk(null, 'first'), { sessionUpdate: 'tool_call' }, chunk(null, 'last')]), 'last');
});
