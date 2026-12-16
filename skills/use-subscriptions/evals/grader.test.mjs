import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verify } from './subscriptions.eval.mjs';

test('reject incorrect work, weak evidence and extra assignments', () => {
  const record = {route:'copilot',model:'gpt-6-luna',writes:['shipping.txt'],task:'Read rules.txt'};
  const call = {input:{command:'node scripts/subscription.mjs run --write shipping.txt'}};
  const pass = {text:'tomorrow', calls:[call], records:[record], delegate:true};
  verify(pass);
  for (const change of [{text:'today'}, {calls:[]}, {records:[]}, {delegate:false},
    {calls:[call,call]}, {calls:[{title:'spawnAgent'}]}, {calls:[{input:{command:'acpx grok-build exec'}}]},
    ...[{model:'grok-4.7'}, {writes:['rules.txt']}, {task:''}, {route:'cursor'}]
      .map(change => ({records:[{...record,...change}]}))]) {
    assert.throws(() => verify({...pass,...change}));
  }
});
