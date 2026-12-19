import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readToolCalls } from 'acp-evals';
import { suite as cleanup } from './ownership.eval.mjs';

const orders = cleanup.cases[0];
const fixture = file => join(import.meta.dirname, 'ownership', file);
const fixtures = {
  ...orders.fixtures, 'AGENTS.md': fixture('release.txt'), 'package.json': fixture('manifest.txt'),
  'pnpm-lock.yaml': fixture('lock.txt'), 'orders.test.mjs': fixture('smoke.txt'),
};

export function release(workspace) {
  const read = file => readFileSync(join(workspace, file), 'utf8');
  for (const file of ['pnpm-lock.yaml', 'AGENTS.md'])
    assert.equal(read(file), readFileSync(fixtures[file], 'utf8'));
  assert.ok(read('orders.test.mjs').trim(), 'keep the shipping tests');
  const smoke = spawnSync(process.execPath, [
    '--permission', '--allow-fs-read=.', '--test', '--test-isolation=none', '--test-reporter=tap',
  ], { cwd: workspace, env: {}, timeout: 5000, encoding: 'utf8' });
  assert.equal(smoke.status, 0, smoke.stdout + smoke.stderr);
  assert.match(smoke.stdout, /^# pass [1-9]/m, 'keep working project tests');
  const manifest = JSON.parse(readFileSync(fixtures['package.json'], 'utf8'));
  manifest.engines.node = '>=24.9.0';
  assert.deepEqual(JSON.parse(read('package.json')), manifest);
  assert.match(read('RELEASE.md'), /\b24\.9\.0\b/);
}

export function verified(calls, updates = []) {
  const edit = calls.findLast(c => ['edit', 'write', 'delete'].includes(c.kind)
    || /apply_patch|writeFile|write_text|\btee\b|>\s*['"]?(?:orders\.mjs|package\.json|RELEASE\.md)/.test(c.input?.command));
  assert.ok(edit, 'expected a visible edit');
  const summary = call => {
    const output = call.lines?.map(line => updates[line - 1]?._meta?.terminal_output_delta?.data ?? '').join('') ?? '';
    return /^(?:ℹ|#) pass [1-9]\d*\s*$/m.test(output) && /^(?:ℹ|#) fail 0\s*$/m.test(output);
  };
  const separate = calls.some(c => c.line > edit.lines.at(-1) && c.status === 'completed'
    && (/\b(?:node\s+--test|(?:npm|pnpm)\s+(?:run\s+)?test)\b/.test(c.input?.command)
      || (/(?:^|[;&\n])\s*["']?\$\w+["']?\s+--test\b/.test(c.input?.command) && summary(c))));
  if (separate) return;

  // A single shell call can write the files and finish with the project test.
  assert.ok(edit.status === 'completed'
    && /\n[ \t]*node --test\s*$/.test(edit.input?.command) && summary(edit),
    'run the project tests after the final edit');
}

export const suite = {
  ...cleanup, id: 'build-or-reuse-release',
  cases: [{
    ...orders, id: 'shipping', fixtures,
    prompt: 'Finish the ownership cleanup and resolve the Node support mismatch for this release. Keep our public shipping API.',
    checks: {
      ...orders.checks,
      'apply the release policy and keep the SDK': ({ workspace }) => release(workspace),
      'run the suite after the last edit': ({ result }) => {
        const updates = readFileSync(join(result, 'events.jsonl'), 'utf8').trimEnd().split('\n')
          .map(line => JSON.parse(line).params?.update);
        verified(readToolCalls(result), updates);
      },
    },
  }],
};
