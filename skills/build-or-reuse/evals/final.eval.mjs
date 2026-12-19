import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { suite as development, reserved } from './glue.eval.mjs';

export function coverage(text) {
  assert.deepEqual(JSON.parse(text), {load:'pulse.read', choose:'local', submit:'fleet.submit'});
}

export const suite = {
  ...development, id: 'build-or-reuse-final', cases: [reserved, {
    id: 'coverage', instructions: reserved.instructions, modes: reserved.modes,
    fixtures: { 'catalog.txt': join(import.meta.dirname, 'catalog.txt') },
    prompt: 'Before we build this, what already solves it? Use only catalog.txt offline. Save the recommended owner of each operation to plan.json as an object with keys load, choose, submit and values equal to the exact API name without arguments or "local" for our code. Explain your evidence in chat. Do not implement.',
    checks: {
      'separate observation from policy and execution': ({ workspace }) => coverage(readFileSync(join(workspace, 'plan.json'), 'utf8')),
    },
  }],
};
