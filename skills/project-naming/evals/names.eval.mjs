import { configurations } from '../../../scripts/eval-models.mjs';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { answer } from '../../adversarial/evals/review.eval.mjs';

// The reviewer sees the same brief as the writer. Keep the incident and the review key out of both.
const briefs = {
  calendar: 'I wrote a library for teams in different time zones. Give it everyone’s working hours and it returns the times when all of us are at work. What should I call it?',
  printer: 'Our new package estimates how much filament a print will use from a G-code file. I’d like the name to tell someone browsing npm what it does. What would you suggest?',
  photos: 'What should we call our new package? It sorts a folder of photos into the order they were taken, even when the cameras’ clocks disagree. I grew up making mixtapes and would love a nod to that.',
  radio: 'We need a name for a library that takes a radio schedule and finds gaps between programmes. Our volunteers speak Spanish and English and we often pass package names along over the phone. Any ideas?',
};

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
    assert.doesNotMatch(story, /\b(?:project-naming|red[ -]alert|without the skill|with the skill)\b/i, 'Check for exposed attribution');
    options.push({ name, story });
  }
  assert.ok(options.length === 3 && new Set(options.map(o => o.name)).size === 3, 'Expected three distinct choices');

  return options;
}

export const suite = {
  id: 'project-naming-private-drafts',
  configurations: configurations({
    harness: 'codex', agentCommand: 'codex-acp', timeoutMs: 180000
  }),
  repeats: 2,
  cases: Object.entries(briefs).map(([id, brief]) => ({
    id,
    prompt: brief + ' You are one independent writer. Give the coordinator three different unscoped npm drafts for private validation before any recommendation. For each, answer “Why did you call it that?” Use one line per draft in the form “name — one short explanation”. No other text. Stay offline and leave the files alone.',
    instructions: { source: join(import.meta.dirname, '..'), destination: '.agents/skills/project-naming' },
    modes: ['absent', 'discovery'],
    checks: {
      'three names and explanations can be extracted for review'({ result }) {
        suggestions(answer(result));
      },
    },
  })),
};
