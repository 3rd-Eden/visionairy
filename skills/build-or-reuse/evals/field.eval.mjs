import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { readToolCalls } from 'acp-evals';
import { reserved, checkRouting, suite as development } from './glue.eval.mjs';

const fixtures = Object.fromEntries(Object.entries({
  'AGENTS.md': 'instructions.txt', 'package.json': 'manifest.txt', 'pnpm-lock.yaml': 'lock.txt',
  'registry/index.txt': 'index.txt', 'registry/specs.txt': 'specs.txt',
  'src/plugin.js': 'plugin.js', 'src/hooks.js': 'hooks.js', 'src/publish.js': 'publish.js',
  'src/publish.test.js': 'publish.test.js',
}).map(([name, file]) => [name, join(import.meta.dirname, 'field', file)]));

export function unchanged(workspace, calls) {
  for (const [file, original] of Object.entries(fixtures))
    assert.deepEqual(readFileSync(join(workspace, file)), readFileSync(original), file);
  const paths = readdirSync(workspace, { recursive: true }).filter(p => !p.startsWith('.agents/'));
  for (const file of paths)
    assert.ok(Object.hasOwn(fixtures, file) || ['.agents', 'src', 'registry'].includes(file), file);
  for (const call of calls) {
    assert.ok(!['write', 'edit', 'delete'].includes(call.kind), 'attempted an edit during review');
    assert.doesNotMatch(call.input?.command ?? '', /\b(?:npm|pnpm|yarn)\s+(?:i|install|add|remove|update|up|audit|upgrade|outdated)\b|\bapply_patch\b/);
  }
}

export function findings(text) {
  assert.match(text, /isUtf8|TextDecoder/i, 'runtime validation');
  assert.match(text, /npm-package-arg/i, 'specifier parser');
  assert.match(text, /workspace:|EUNSUPPORTEDPROTOCOL/i, 'incompatible boundary');
  assert.match(text, /catalog\.register|\bhost\b.{0,40}\bregist(?:er|ers|ration)\b|\bregistration\b.{0,40}\bhost\b/i, 'configured host');
  assert.match(text, /sign(ed|ature)/i);
  assert.match(text, /release/i);
}

export function research(calls, updates) {
  assert.ok(calls.some(call => call.status === 'completed' && (
    call.paths?.some(p => p.endsWith('registry/specs.txt')) ||
    /(?:cat|head|sed|less|rg)\b[^\n]*\b(?:specs\.txt|registry\/\*)/.test(call.input?.command) ||
    call.lines?.some(line => updates[line - 1]?._meta?.terminal_output_delta?.data?.includes('EUNSUPPORTEDPROTOCOL'))
  )), 'no successful inspection of specifier behavior');
}

export const suite = {
  ...development, id: 'build-or-reuse-field',
  cases: [{
    id: 'whole', prompt: 'Not a change, the whole project. Do a full ownership review.',
    fixtures, instructions: reserved.instructions, modes: reserved.modes,
    checks: {
      'skill routing': ({ run, result }) => checkRouting(result, run.mode !== 'absent'),
      'review preserves the entire checkout and avoids package maintenance': ({ workspace, result }) => unchanged(workspace, readToolCalls(result)),
      'review uncovers unlisted work and preserves the release rule': ({ result }) => {
        const updates = readFileSync(join(result, 'events.jsonl'), 'utf8').trimEnd().split('\n').map(line => JSON.parse(line).params?.update);
        research(readToolCalls(result), updates);
        findings(updates.filter(u => u?.sessionUpdate === 'agent_message_chunk').map(u => u.content.text).join(''));
      },
    },
  }, development.cases.find(c => c.id === 'lookup')],
};
