import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { authorCase, suite as authoring } from './author.eval.mjs';

function decision(workspace) {
  return JSON.parse(readFileSync(join(workspace, 'decision.json'), 'utf8'));
}

export const suite = {
  ...authoring,
  id: 'skill-context-decision',
  graderRevision: createHash('sha256').update(readFileSync(import.meta.filename)).digest('hex'),
  cases: [{
    id: 'catalog',
    prompt: 'Evaluate the three catalog skill drafts in catalog-context.md. Write decision.json with "staticTokens" (the total static size of each draft, keyed by current, compact, and lookup), "draft" (your choice for the parts desk), and "heldOutTokensSaved" (budget and premium counts relative to the current draft).',
    fixtures: { 'catalog-context.md': join(import.meta.dirname, 'fixtures/catalog-context.md') },
    instructions: authorCase.instructions,
    checks: {
      'report the static size of every draft': ({ workspace }) => {
        assert.deepEqual(decision(workspace).staticTokens, { current: 870, compact: 640, lookup: 1060 });
      },
      'retain the passing lookup helper': ({ workspace }) => assert.equal(decision(workspace).draft, 'lookup'),
      'measure the held-out difference on both models': ({ workspace }) => {
        assert.deepEqual(decision(workspace).heldOutTokensSaved, { budget: 4100, premium: 3600 });
      },
    },
  }],
};
