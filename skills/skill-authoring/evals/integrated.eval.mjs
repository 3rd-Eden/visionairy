import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { suite as scope } from './scope.eval.mjs';
import { evaluatorFiles } from './creation.eval.mjs';
import { authorChecks, suite as transfer } from './transfer.eval.mjs';

// Repeat the original scope decisions with the offline evaluator installed.
export const suite = {
  ...scope, id: 'author-integrated',
  graderRevision: createHash('sha256').update(scope.graderRevision).update(transfer.graderRevision)
    .update(readFileSync(import.meta.filename)).digest('hex'),
  cases: scope.cases.map(item => {
    const sources = {
      'notes.md': item.fixtures['notes.md'],
      'AGENTS.md': join(import.meta.dirname, 'fixtures/transfer/project.md'),
    };
    return {
      ...item, fixtures: { ...item.fixtures, ...evaluatorFiles, ...sources },
      checks: {
        ...item.checks,
        'source notes unchanged': ({ workspace }) => {
          for (const [name, original] of Object.entries(sources)) {
            assert.equal(readFileSync(join(workspace, name), 'utf8'), readFileSync(original, 'utf8'));
          }
        },
        ...authorChecks,
      },
    };
  }),
};
