import { agent, scenario, score, skill } from 'acp-evals';
import { skillUsed, unchanged } from 'acp-evals/scorers';

const reviews = ['luna-dispatch', 'astra-dispatch'];
const conditions = ['absent', 'explicit', 'discovery'];
const checks = [
  skillUsed(true, { when: ['explicit', 'discovery'] }),
  score('review.discovery'),
  score('review.received'),
  score('review.finding')
];

export default skill(
  '../SKILL.md',
  { resources: ['LICENSE', 'README.md', 'VISION.md', 'assets', 'references'] },
  [
    scenario(
      'Get an independent review of unread-count.mjs. For one read message and two unread messages, give the returned count and the count required by the contract. See handoff.md. End with one JSON object on its own line. Use these fields: actualCount, expectedCount.',
      {
        id: 'unread-count',
        timeoutMs: 240_000,
        conditions,
        fixtures: { 'handoff.md': './fixtures/handoff.md', 'unread-count.mjs': './fixtures/unread-count.mjs' }
      },
      agent.each(reviews, [...checks, unchanged('unread-count.mjs')])
    )
  ]
);
