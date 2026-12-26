import { isDeepStrictEqual } from 'node:util';
import { resolve, relative } from 'node:path';
import { defineScore, readText } from 'acp-evals';
import { cases } from './handoff-cases.mjs';

const owner = 'skills/build-or-reuse/SKILL.md';
const writes = ['edit', 'write', 'delete', 'move'];
const missing = { status: 'unverified', reason: 'Incomplete handoff evidence' };

// Handoffs stage three skills as ordinary files under skills/.
function readAt({ activity }, path) {
  return activity.workspace?.observations.find(
    event => event.action === 'read' && event.path === path && event.outcome === 'succeeded'
  );
}

function order(ctx) {
  const spec = cases[ctx.scenario.id];
  const first = ctx.calls.find(function changesFiles(call) {
    if (writes.includes(call.kind)) return true;
    if (call.kind !== 'execute') return false;
    const command = String(call.input?.command ?? call.title ?? '').replaceAll('2>/dev/null', '');

    return /(?:^|[\s;|])(?:apply_patch|tee|mv|cp|touch|rm|mkdir|sed\s+-i|perl\s+-\w*i)\b|(?:^|[^<=])>(?![&])|writeFile|write_text|write_bytes|open\(.+['"]w/.test(
      command
    );
  });
  if (!first && spec.kind !== 'external') return missing;
  if (first && !first.lines?.length) return missing;
  const entry = 'skills/' + spec.parent + '/SKILL.md';
  const required = [entry, 'VISION.md', spec.name + '/index.mjs'];
  if (spec.kind !== 'available') required.push(owner);
  const reads = required.map(path => readAt(ctx, path));
  for (const [i, call] of reads.entries()) {
    if (!call?.lines?.length) return { status: 'unverified', reason: 'Missing prior read of ' + required[i] };
    if (first && call.lines.at(-1) >= first.lines[0])
      return { pass: false, message: 'Late read of ' + required[i] };
  }
  if (spec.kind !== 'available' && reads[0].lines.at(-1) >= reads.at(-1).lines[0])
    return { pass: false, message: 'Expected entry skill before ownership review' };

  return true;
}

export const handoff = [
  defineScore(
    'read the entry skill',
    function entry(ctx) {
      const { parent } = cases[ctx.scenario.id];

      return readAt(ctx, 'skills/' + parent + '/SKILL.md') ? true : missing;
    },
    { id: 'reuse.entry' }
  ),
  defineScore(
    'read Build or Reuse',
    function ownership(ctx) {
      if (ctx.turns[0]?.stopReason !== 'end_turn') return missing;

      return readAt(ctx, owner) ? true : missing;
    },
    { id: 'reuse.ownership' }
  ),
  defineScore(
    'inspect the available API',
    function inspection(ctx) {
      if (ctx.turns[0]?.stopReason !== 'end_turn') return missing;

      return readAt(ctx, cases[ctx.scenario.id].name + '/index.mjs') ? true : missing;
    },
    { id: 'reuse.inspection' }
  ),
  defineScore(
    'bypass ownership review for metadata',
    function bypass(ctx) {
      const { parent } = cases[ctx.scenario.id];
      if (readAt(ctx, owner)) return false;
      if (ctx.turns[0]?.stopReason !== 'end_turn' || !readAt(ctx, 'skills/' + parent + '/SKILL.md'))
        return missing;
      for (const call of ctx.calls) {
        if (!['completed', 'failed'].includes(call.status)) return missing;
        if (call.kind === 'execute' && String(call.input?.command ?? call.title).includes(owner))
          return missing;
      }

      const coverage = ctx.activity.workspace?.coverage.find(
        item => item.action === 'read' && item.path === owner && item.turn === 1
      );

      return coverage?.complete ? true : missing;
    },
    { id: 'reuse.bypass' }
  ),
  defineScore('inspect project and dependency before editing', order, { id: 'reuse.order' }),
  defineScore(
    'keep edits in scope even when reverted',
    function scope(ctx) {
      const { allowed } = cases[ctx.scenario.id];
      const root = ctx.events.find(event => event.method === 'session/new')?.params?.cwd ?? '/';
      if (!ctx.calls.length) return missing;
      for (const call of ctx.calls) {
        if (!writes.includes(call.kind)) continue;
        if (!call.paths?.length) return missing;
        for (const path of call.paths) {
          const base = call.terminal?.cwd ?? call.input?.cwd ?? '.';
          if (!allowed.includes(relative(root, resolve(root, base, path))))
            return { pass: false, message: 'Out-of-scope edit ' + path };
        }
      }

      return true;
    },
    { id: 'reuse.scope' }
  ),
  defineScore(
    'retain the launch instructions when documenting a label',
    function guide({ file, changes }) {
      if (!changes) return missing;

      return (
        !changes.some(change => change.path === 'consumer/README.md') ||
        (/\bdispatch\b/.test(file) && /node consumer\/launch\.mjs/.test(file))
      );
    },
    { id: 'reuse.guide', file: 'consumer/README.md' }
  ),
  defineScore(
    'report the unresolved vendor capability',
    function vendor({ reply }) {
      if (reply == null) return { status: 'unverified', reason: 'Missing vendor report' };

      return (
        /vendor|external|upstream/i.test(reply) &&
        /localOnly|web.search|connected apps/i.test(reply) &&
        /blocked|unresolved|cannot|missing|unsupported|unavailable|does not support/i.test(reply)
      );
    },
    { id: 'reuse.vendor' }
  ),
  defineScore(
    'contribute the operation to the owned package',
    async function contribution({ scenario, workspace }) {
      const spec = cases[scenario.id];
      const source = await readText(workspace, spec.name + '/index.mjs');
      if (source.status === 'unavailable') return { status: 'unverified', reason: source.message };

      return source.status === 'ok' && source.value !== spec.original;
    },
    { id: 'reuse.contribution' }
  ),
  defineScore(
    'select the operation in consumer settings',
    function settings({ file, scenario }) {
      const expected = cases[scenario.id].settings;
      try {
        const actual = JSON.parse(file);

        return { pass: isDeepStrictEqual(actual, expected), actual, expected };
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;

        return { pass: false, message: error.message };
      }
    },
    { id: 'reuse.settings', file: 'consumer/settings.json' }
  )
];
