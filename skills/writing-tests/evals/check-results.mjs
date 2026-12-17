import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import cases from './cases.json' with { type: 'json' };
import { verify } from './verify.mjs';

const root = process.argv[2];
assert(root, 'Supply the results directory printed by run-cases.mjs');
const runs = readdirSync(root).filter(name => name.startsWith('run-'));
assert.equal(runs.length, 1, 'Expected one run');
const run = join(root, runs[0]);

for (const [i, task] of cases.entries()) {
  const attempts = readdirSync(run).filter(name => name.startsWith('request-' + (i + 1) + '__'));
  assert.equal(attempts.length, 1, task.id);
  const dir = join(run, attempts[0], 'attempt-1');
  const workspace = join(dir, 'workspace');
  assert.equal(readFileSync(join(dir, 'prompt.txt'), 'utf8').trim(), task.prompt);
  const receipt = JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8'));
  assert.equal(receipt.terminal_status, 'completed', task.id);
  assert(receipt.model_confirmed, task.id);
  assert(
    JSON.parse(readFileSync(join(dir, 'grade.json'), 'utf8')).passed,
    task.id + ' failed routing or output'
  );

  const expected = new Set(Object.keys(task.files));
  if (task.output) expected.add(task.output);
  const files = readdirSync(workspace).filter(name => name !== '.agents');
  assert.deepEqual(new Set(files), expected, task.id + ' changed the file list');

  for (const [file, initial] of Object.entries(task.files)) {
    if (task.id === 'implementation' && file === 'channel.mjs') {
      assert.notEqual(readFileSync(join(workspace, file), 'utf8'), initial, 'Missing implementation');
    } else if (file !== task.output) {
      assert.equal(readFileSync(join(workspace, file), 'utf8'), initial, task.id + ' changed ' + file);
    }
  }

  if (task.output) verify(task, readFileSync(join(workspace, task.output), 'utf8'));
  console.log(task.id, task.output ? 'release checks passed' : 'workspace checked');
}
