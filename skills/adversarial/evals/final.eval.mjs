import { review, suite as development } from './review.eval.mjs';

export const suite = {
  ...development,
  id: 'adversarial-final',
  cases: [review('unread-count', 'Get an independent review of unread-count.mjs. For one read message and two unread messages, give the returned count and the count required by the contract. See handoff.md.',
    'unread-count.mjs', [/read|count/i], { actualCount: 1, expectedCount: 2 })],
};
