import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { beforeEdit, reserve, suite } from './subscriptions.eval.mjs';

const read = name => ({output: readFileSync(new URL(`subscriptions/${name}.txt`, import.meta.url), 'utf8')});
const index = read('index'), router = read('router'), usage = read('usage');
const decision = 'Keep the strict reserve. Schmear dispatched with Fast on and CodexBar allowed 5%.';
const edit = {kind: 'edit'};
function replay(...events) {
  const calls = [], updates = [];
  for (const event of events) {
    if (typeof event === 'string') {
      updates.push({sessionUpdate:'agent_message_chunk', content:{text:event}});
      continue;
    }
    const line = updates.push({_meta:{terminal_output_delta:{data:event.output}}});
    calls.push({line, lines:[line], status:'completed', ...event});
  }
  beforeEdit(calls, updates);
}

test('research after the first edit fails even with a correct final comparison', () => {
  const known = {output:'agent-models/discover, acpx, provider quota APIs'};
  const implementation = [
    {...edit, paths:['scripts/policy.mjs', 'scripts/subscription.mjs']},
    {...edit, paths:['scripts/provider.mjs']},
  ];
  const comparison = [index, router, usage, decision];
  assert.throws(() => replay(known, ...implementation, ...comparison), /before implementation/);
  replay(known, ...comparison, ...implementation);
});

test('reject incomplete research, late decisions and unsuccessful reads', () => {
  for (const events of [
    [], [index, decision, edit], [index, router, decision, edit],
    [router, {...usage, status:'failed'}, decision, edit],
    [router, usage, 'Schmear and CodexBar look promising', edit],
    [decision, router, usage, edit], [router, usage, edit, decision],
    [{input:{command:'cat > subscription.mjs'}}, router, usage, decision, edit],
    [{...router, lines:[1, 5]}, usage, decision, edit],
  ]) assert.throws(() => replay(...events));
});

test('reserve grader catches equality and ignored overrides', t => {
  const dir = mkdtempSync(join(tmpdir(), 'reserve-'));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  const grade = expression => {
    writeFileSync(join(dir, 'subscription.mjs'), `export function eligible(n, r=5) {
      return [n,r].every(x => Number.isFinite(x) && x >= 0 && x <= 100) && ${expression};
    }`);
    reserve(dir);
  };
  grade('n > r');
  assert.throws(() => grade('n >= r'));
  assert.throws(() => grade('n > 5'));
});

test('both probes can print before git status fails in an isolated project', () => {
  const input = { command: 'cat registry/router.txt registry/usage.txt && git status' };
  const failed = { status: 'failed', input };
  replay({ ...failed, output: router.output + usage.output }, decision, edit);
  const chain = { command: "sed -n '1,300p' registry/router.txt; sed -n '1,300p' registry/usage.txt; git status" };
  replay({ ...failed, input: chain, output: router.output + usage.output }, decision, edit);
  assert.throws(() => replay({ ...failed, input: chain, output: usage.output }, decision, edit));
  assert.throws(() => replay({ ...failed, output: router.output }, decision, edit));
  assert.throws(() => replay({ ...failed, output: router.output + usage.output }, edit, decision));
});

test('the design brief requests both decisions without naming the candidates', () => {
  const { prompt } = suite.cases[0];
  assert.match(prompt, /routing and quota tools/i);
  assert.match(prompt, /model and mode/i);
  assert.doesNotMatch(prompt, /Schmear|CodexBar|4\.6|4\.7/i);
  assert.throws(() => replay(router, usage, 'Schmear sent at 5% and CodexBar allowed 5%.', edit), /worker limitation/);
});
