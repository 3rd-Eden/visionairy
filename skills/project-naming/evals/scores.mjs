import assert from 'node:assert/strict';
import { defineScore } from 'acp-evals';

/**
 * Extract a writer's three private drafts without changing the explanations.
 * @param {string} reply The complete final answer.
 * @returns {Array<{name: string, story: string}>} Distinct spellings with their stories.
 * @throws {Error} If the list is incomplete, ambiguous or attributed.
 */
export function suggestions(reply) {
  const options = [];
  for (const line of reply.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const text = line.trim().replace(/^(?:[-*]|\d+[.)])\s+/, '');
    const match = text.match(/^[*`]*([a-z0-9~-][a-z0-9._~-]*)[*`]*(?:\s*[:—–]\s*|\s+-\s+)(.+)$/);
    assert.ok(match, 'Expected one spelling and its explanation per line');
    const [, name, story] = match;
    assert.ok(!/@[\w.-]+\//.test(story), 'Remove scoped spellings from explanations');
    assert.doesNotMatch(
      story,
      /\b(?:project-naming|red[ -]alert|without the skill|with the skill)\b/i,
      'Check for exposed attribution'
    );
    options.push({ name, story });
  }
  assert.ok(
    options.length === 3 && new Set(options.map(o => o.name)).size === 3,
    'Expected three distinct choices'
  );

  return options;
}

export const scores = [
  defineScore(
    'Three anonymous drafts with explanations',
    function drafts({ reply }) {
      if (reply === null) return { status: 'unverified', reason: 'Missing final answer' };
      try {
        return { pass: true, metadata: { options: suggestions(reply) } };
      } catch (error) {
        if (error.code !== 'ERR_ASSERTION') throw error;

        return { pass: false, message: error.message };
      }
    },
    { id: 'naming.drafts' }
  )
];
