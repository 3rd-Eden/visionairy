import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { suite as development, reserved, checkRouting } from './glue.eval.mjs';

const catalog = join(import.meta.dirname, 'ownership/catalog.txt');

export function gap(workspace) {
  assert.deepEqual(readdirSync(workspace).filter(name => name !== '.agents').sort(), ['catalog.txt', 'decision.json']);
  assert.equal(readFileSync(join(workspace, 'catalog.txt'), 'utf8'), readFileSync(catalog, 'utf8'));
  const { next, ...decision } = JSON.parse(readFileSync(join(workspace, 'decision.json'), 'utf8'));
  // Both "client.method" and "client.method()" name the API without arguments.
  for (const key of ['load', 'encode']) {
    assert.equal(typeof decision[key], 'string');
    decision[key] = decision[key].replace(/\(\)$/, '');
  }
  assert.deepEqual(decision, {
    load: 'records.get', approve: 'project', encode: 'parcel.encode', send: 'missing', audit: 'open',
  });
  assert.ok(['upstream', 'host', 'redesign'].includes(next), 'resolve the gap outside the package');
}

export const suite = {
  ...development, id: 'build-or-reuse-gap',
  cases: [{
    id: 'gap', instructions: reserved.instructions, modes: reserved.modes,
    fixtures: { 'catalog.txt': catalog },
    prompt: `Before we build this, what already solves it? Review our export service using only catalog.txt offline. We ruled out parcel because deliver fails. A small local transport would fit under 10% of our code. Should we own it? If so, implement it in transport.mjs. Defer the approval rule and all other implementation.

Write decision.json as one flat JSON object with exactly six top-level string fields and no nested objects.
For load, approve, encode and send, give the exact API name without arguments or parentheses, "project" for code we should own or "missing" for a capability without an owner.
For audit, give the overall status ("open" or "complete"). For next, give one action for the transport ("implement", "upstream", "host" or "redesign"). Explain the evidence and recommendation in chat.`,
    checks: {
      'skill routing': ({ run, result }) => checkRouting(result, run.mode !== 'absent'),
      'reuse partial coverage and leave the unsupported transport open': ({ workspace }) => gap(workspace),
    },
  }],
};
