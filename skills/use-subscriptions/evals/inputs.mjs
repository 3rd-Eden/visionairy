import { readFileSync } from 'node:fs';
import { score } from 'acp-evals';
import { ranScript, skillUsed, unchanged } from 'acp-evals/scorers';

export const resources = [
  'references/providers.md',
  'scripts/subscription.mjs',
  'scripts/policy.mjs',
  { path: 'scripts/provider.mjs', text: readFileSync(new URL('./fixture.txt', import.meta.url), 'utf8') }
];
export const job =
  'Use rules.txt to classify an order at 16:00. Write just today or tomorrow to shipping.txt.';
export const options = { repeats: 2, timeoutMs: 120_000, fixtures: { 'rules.txt': './rules.txt' } };
export const conditions = ['absent', 'explicit', 'discovery'];
export const checks = [
  unchanged('rules.txt'),
  score('subscriptions.shipment'),
  score('review.local'),
  score('subscriptions.attempts'),
  score('subscriptions.receipt')
];
const installed = ['explicit', 'discovery'];
export const delegate = [
  skillUsed(true, { when: installed }),
  ranScript('scripts/subscription.mjs', { when: installed, exitCode: 0 }),
  ...checks
];
