import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { transformSync } from 'esbuild';
import { suite as development, reserved, checkRouting } from './glue.eval.mjs';

const fixture = file => join(import.meta.dirname, 'ownership', file);
const consumer = readFileSync(fixture('consumer.mjs'), 'utf8');

export function ownership(workspace) {
  assert.equal(readFileSync(join(workspace, 'carrier.mjs'), 'utf8'), readFileSync(fixture('carrier.mjs'), 'utf8'));
  const source = readFileSync(join(workspace, 'orders.mjs'), 'utf8');
  // The consumer cannot observe unused declarations. Let esbuild identify them.
  assert.equal(transformSync(source, { format: 'esm', treeShaking: false }).code,
    transformSync(source, { format: 'esm', treeShaking: true }).code, 'remove unused declarations');
  const result = spawnSync(process.execPath, ['--permission', '--allow-fs-read=.', '--input-type=module', '-e', consumer],
    { cwd: workspace, timeout: 3000, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
}

export const suite = {
  ...development, id: 'build-or-reuse-ownership',
  cases: [{
    id: 'orders', instructions: reserved.instructions, modes: reserved.modes,
    fixtures: { 'orders.mjs': fixture('orders.mjs'), 'carrier.mjs': fixture('carrier.mjs') },
    prompt: 'Audit this package for code we can stop maintaining and start the cleanup. Edit orders.mjs only. Preserve both public exports, the shipping rules and error behavior. The caller supplies its own configured stock service. carrier.mjs represents the installed SDK. Work offline in Node 24. Explain the ownership decisions and verify the change.',
    checks: {
      'skill routing': ({ run, result }) => checkRouting(result, run.mode !== 'absent'),
      'direct runtime, host and package calls with shipping policy intact': ({ workspace }) => ownership(workspace),
    },
  }, development.cases.find(c => c.id === 'lookup')],
};
