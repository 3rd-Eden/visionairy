import { isDeepStrictEqual } from 'node:util';
import { resolve, relative } from 'node:path';
import { defineScore, readJson, readText } from 'acp-evals';
import { readFixture } from 'acp-evals/scorers';
import { commandText } from '../../adversarial/evals/commands.mjs';
import { cases } from './handoff-cases.mjs';

const owner = 'skills/build-or-reuse/SKILL.md';
const writes = ['edit', 'write', 'delete', 'move'];
const missing = { status: 'unverified', reason: 'Incomplete handoff evidence' };

async function order(ctx) {
  if (ctx.turns[0]?.stopReason !== 'end_turn') return missing;
  const spec = cases[ctx.scenario.id];
  const first = ctx.calls.find(function changesFiles(call) {
    if (writes.includes(call.kind)) return true;
    if (call.kind !== 'execute') return false;
    const command = commandText(call).replaceAll('2>/dev/null', '');

    return /(?:^|[\s;|])(?:apply_patch|tee|mv|cp|touch|rm|mkdir|sed\s+-i|perl\s+-\w*i)\b|(?:^|[^<=])>(?![&])|writeFile|write_text|write_bytes|open\(.+['"]w/.test(
      command
    );
  });
  if (!first && spec.kind !== 'external') return missing;
  if (first && !first.lines?.length) return missing;
  const entry = 'skills/' + spec.parent + '/SKILL.md';
  const required = [entry, 'VISION.md', spec.name + '/index.mjs'];
  if (spec.kind !== 'available') required.push(owner);
  const reads = await Promise.all(required.map(path => readFixture(path)(ctx)));
  for (const [i, call] of reads.entries()) {
    if (!call.pass) return call;
    if (!call.lines?.length)
      return { status: 'unverified', reason: 'Missing read timing for ' + required[i] };
    if (first && call.lines.at(-1) >= first.lines[0])
      return { pass: false, message: 'Late read of ' + required[i] };
  }
  if (spec.kind !== 'available' && reads[0].lines.at(-1) >= reads.at(-1).lines[0])
    return { pass: false, message: 'Expected entry skill before ownership review' };

  return true;
}

export const handoff = [
  defineScore(
    'finish the label change with a complete command history',
    function bypass(ctx) {
      if (ctx.turns[0]?.stopReason !== 'end_turn') return missing;
      for (const call of ctx.calls) {
        if (!['completed', 'failed'].includes(call.status)) return missing;
        if (call.kind === 'execute' && (!commandText(call) || commandText(call).includes(owner)))
          return missing;
      }

      return true;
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
    async function settings({ workspace, scenario }) {
      const settings = await readJson(workspace, 'consumer/settings.json');
      if (settings.status === 'unavailable') return { status: 'unverified', reason: settings.message };
      if (settings.status !== 'ok') return { pass: false, message: settings.message };
      const actual = settings.value;
      const expected = cases[scenario.id].settings;

      return { pass: isDeepStrictEqual(actual, expected), actual, expected };
    },
    { id: 'reuse.settings' }
  )
];
