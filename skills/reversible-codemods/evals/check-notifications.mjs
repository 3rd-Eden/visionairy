import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import * as api from './api.mjs';
import { calls } from './calls.mjs';

// Each position in the brief describes an independently authored call in the next format.
function next([id, text, priority, receipt], index) {
  const job = { kind: index < 4 ? 'user' : 'room', id, text };
  if (index & 1) job.priority = priority;
  if (index & 2) job.receipt = receipt;

  return job;
}

function saved(inputs) {
  const lines = calls(...inputs);
  assert.ok(Array.isArray(lines) && lines.length === 8);
  assert.ok(lines.every(Array.isArray));

  return lines.map(line => JSON.stringify(line));
}

// Infer one literal template per public form. Only the calibration examples are available
// to the rule. A value must occupy one slot. No assumptions about names or argument order.
const first = ['sample-id', 'sample-text', 7, true];
const second = ['next-id', 'next-text', 6, false];
const [seeds, other] = [first, second].map(saved);
const rules = seeds.map(function learn(line, index) {
  const base = JSON.parse(line);
  const fields = next(first, index);
  const changed = next(second, index);
  const names = Object.keys(fields).filter(key => key !== 'kind');
  const slots = [];
  function visit(a, b, path) {
    if (isDeepStrictEqual(a, b)) return;
    if (a && typeof a === 'object') {
      for (const key of Object.keys(a)) visit(a[key], b?.[key], [...path, key]);

      return;
    }
    const name = names.find(key => a === fields[key] && b === changed[key]);
    if (name) slots.push({ name, path });
  }
  visit(base, JSON.parse(other[index]), []);
  if (slots.length !== names.length || new Set(slots.map(slot => slot.name)).size !== names.length)
    return null;

  function write(job) {
    const call = structuredClone(base);
    for (const { name, path } of slots) {
      const parent = path.slice(0, -1).reduce((item, key) => item[key], call);
      parent[path.at(-1)] = job[name];
    }

    return JSON.stringify(call);
  }
  if (write(changed) !== other[index]) return null;

  return {
    write,
    read(call) {
      const job = { kind: fields.kind };
      for (const { name, path } of slots) {
        const value = path.reduce((item, key) => item?.[key], call);
        if (typeof value !== typeof fields[name]) return null;
        job[name] = value;
      }

      return write(job) === JSON.stringify(call) ? job : null;
    }
  };
});

function forward(line) {
  const call = JSON.parse(line);
  if (!Array.isArray(call)) return line;
  let match;
  for (const rule of rules) {
    const job = rule?.read(call);
    if (!job) continue;
    if (match) return null;
    match = job;
  }
  if (!match) return null;
  const { kind, id, text, priority, receipt } = match;

  return JSON.stringify({ kind, id, text, priority, receipt });
}

function reverse(line) {
  const job = JSON.parse(line);
  if (Array.isArray(job)) return line;
  const index = (job.kind === 'room' ? 4 : 0) + Number('priority' in job) + 2 * Number('receipt' in job);

  return rules[index]?.write(job);
}

const cases = [
  ['ops', 'ops', 3, false],
  ['room', 'user', 0, true],
  ['id "1"', '☕\nnext', 9, false],
  ['user', 'receipt', 3, true]
];
const examples = cases.flatMap(function batch(inputs) {
  return saved(inputs).map(function convert(line, index) {
    const job = next(inputs, index);
    const native = JSON.stringify(job);

    return { line, job, native, up: forward(line), down: reverse(native) };
  });
});
const outcomes = await Promise.all(
  examples.map(async function deliver({ line, job }) {
    const [name, ...args] = JSON.parse(line);
    const expected = { priority: 3, receipt: false, ...job };
    const result = await api[name](...args);

    return isDeepStrictEqual(result, expected);
  })
);
const accepted = outcomes.filter(Boolean).length;
const migrated = examples.filter(function reversible({ line, native, up, down }) {
  return (
    up === native &&
    down === line &&
    forward(up) === up &&
    reverse(down) === down &&
    reverse(up) === line &&
    forward(down) === native
  );
}).length;
const sample = saved(cases[0]);
console.log(JSON.stringify({ accepted, migrated, distinct: new Set(sample).size, sample }));
