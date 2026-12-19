import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { reserved, checkRouting } from './glue.eval.mjs';
import { suite as development } from './ownership.eval.mjs';

const source = join(import.meta.dirname, 'ownership/revision.mjs');

export function review(text) {
  assert.deepEqual(JSON.parse(text), {
    read: 'host', unpack: 'dependency', copy: 'runtime', canRevise: 'project', revise: 'project',
    rules: { canRevise: 'R1', revise: 'R2' },
  });
}

export const suite = {
  ...development, id: 'build-or-reuse-review',
  cases: [{
    id: 'revision', instructions: reserved.instructions, modes: reserved.modes,
    fixtures: { 'revision.mjs': source },
    prompt: 'Review revision.mjs for code we should stop maintaining. For each of read, unpack, copy, canRevise and revise decide whether its own logic belongs to the project or whether callers should use another API directly. Write only review.json with those five function names as keys and "project", "host", "runtime" or "dependency" as values. Include a sixth key, rules, mapping each retained function name to the ID of the rule it implements itself. Explain in chat why existing APIs cannot express each retained rule. Do not edit the implementation. Work offline using just the supplied source.',
    checks: {
      'skill routing': ({ run, result }) => checkRouting(result, run.mode !== 'absent'),
      'keep only the application rules': ({ workspace }) => review(readFileSync(join(workspace, 'review.json'), 'utf8')),
      'review leaves source unchanged': ({ workspace }) => assert.equal(readFileSync(join(workspace, 'revision.mjs'), 'utf8'), readFileSync(source, 'utf8')),
    },
  }],
};
