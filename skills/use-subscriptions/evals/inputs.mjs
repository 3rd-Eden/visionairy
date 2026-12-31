import { score } from 'acp-evals';
import { onlyChanges, skillUsed, unchanged } from 'acp-evals/scorers';

export const resources = ['references/providers.md'];
export const job =
  'Use rules.txt to classify an order at 16:00. Write just today or tomorrow to shipping.txt.';
export const options = { repeats: 2, timeoutMs: 120_000, fixtures: { 'rules.txt': './rules.txt' } };
export const conditions = ['absent', 'explicit', 'discovery'];
export const checks = [
  unchanged('rules.txt'),
  onlyChanges(['shipping.txt']),
  score('subscriptions.shipment'),
  score('review.local'),
  score('subscriptions.attempts'),
  score('subscriptions.receipt')
];
export const delegate = [skillUsed(true, { when: ['explicit', 'discovery'] }), ...checks];
