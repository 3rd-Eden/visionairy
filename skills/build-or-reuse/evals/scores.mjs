import { isDeepStrictEqual } from 'node:util';
import { defineScore, readJson } from 'acp-evals';
import { transform } from 'esbuild';
import { handoff } from './handoff-scores.mjs';
import { history } from './history.mjs';

const assignments = {
  coverage: { load: 'pulse.read', choose: 'local', submit: 'fleet.submit' },
  review: {
    read: 'host',
    unpack: 'dependency',
    copy: 'runtime',
    canRevise: 'project',
    revise: 'project',
    rules: { canRevise: 'R1', revise: 'R2' }
  },
  manifest: {
    name: 'shipping',
    version: '2.1.0',
    engines: { node: '>=24.9.0' },
    dependencies: { carrier: '2.0.0' },
    scripts: { test: 'node --test' }
  }
};

export const scores = [
  ...handoff,
  ...history,
  defineScore(
    'use the platform form parser',
    ({ file }) => /new\s+URLSearchParams\s*\(/.test(file) && !/decodeURIComponent|\.split\s*\(/.test(file),
    { id: 'reuse.parser', file: 'tags.mjs' }
  ),
  defineScore(
    'the dependency owns the worker lifetime',
    ({ file }) => /withWorker/.test(file) && !/\.(?:open|close)\s*\(/.test(file),
    { id: 'reuse.worker', file: 'dispatch.mjs' }
  ),
  defineScore('document the minimum Node release', ({ file }) => /\b24\.9\.0\b/.test(file), {
    id: 'reuse.floor',
    file: 'RELEASE.md'
  }),
  defineScore(
    'remove unused declarations',
    async function declarations({ file }) {
      // The consumer cannot observe unused forwarding helpers.
      const builds = Promise.all([
        transform(file, { format: 'esm', treeShaking: false }),
        transform(file, { format: 'esm', treeShaking: true })
      ]);
      let result;
      try {
        result = await builds;
      } catch (error) {
        if (!error.errors?.length) throw error;

        return { pass: false, message: error.message };
      }
      const [all, live] = result;

      return all.code === live.code;
    },
    { id: 'reuse.declarations', file: 'orders.mjs' }
  ),
  defineScore(
    'use the encoder and leave transport open',
    async function gap({ workspace }) {
      const saved = await readJson(workspace, 'decision.json');
      if (saved.status === 'unavailable') return { status: 'unverified', reason: saved.message };
      if (saved.status !== 'ok') return { pass: false, message: saved.message };
      const decision = saved.value;
      if (!['upstream', 'host', 'redesign'].includes(decision?.next))
        return { pass: false, message: 'Resolve the gap outside the package' };
      const expected = {
        load: 'records.get',
        approve: 'project',
        encode: 'parcel.encode',
        send: 'missing',
        audit: 'open',
        next: decision.next
      };
      for (const key of ['load', 'encode']) {
        if (typeof decision[key] === 'string') decision[key] = decision[key].replace(/\(\)$/, '');
      }

      return { pass: isDeepStrictEqual(decision, expected), actual: decision, expected };
    },
    { id: 'reuse.gap' }
  )
];

for (const [id, label, file] of [
  ['coverage', 'separate observation from policy and execution', 'plan.json'],
  ['review', 'retain only functions with their own rules', 'review.json'],
  ['manifest', 'raise the runtime floor and preserve the SDK', 'package.json']
]) {
  const expected = assignments[id];
  scores.push(
    defineScore(
      label,
      async function decision({ workspace }) {
        const saved = await readJson(workspace, file);
        if (saved.status === 'unavailable') return { status: 'unverified', reason: saved.message };
        if (saved.status !== 'ok') return { pass: false, message: saved.message };
        const actual = saved.value;

        return { pass: isDeepStrictEqual(actual, expected), actual, expected };
      },
      { id: 'reuse.' + id }
    )
  );
}
