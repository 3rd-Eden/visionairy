import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { scenario, agent, score, verify } from 'acp-evals';
import { onlyChanges, skillUsed, unchanged } from 'acp-evals/scorers';

export const draft = process.env.GLUE_SKILL
  ? pathToFileURL(resolve(process.env.GLUE_SKILL, 'SKILL.md'))
  : '../SKILL.md';
export const resources = ['references', 'reference'];
const timeoutMs = Number(process.env.GLUE_TIMEOUT_MS ?? 600_000);
export const targets = ['luna', 'astra'];
export const comparison = { timeoutMs, repeats: 2, conditions: ['absent', 'explicit', 'discovery'] };
export const activation = skillUsed(true, { when: ['discovery', 'explicit'] });

export const tags = { 'tags.mjs': './tags.mjs' };
export const cleanup = [activation, onlyChanges(['tags.mjs']), score('reuse.parser'), verify('reuse.tags')];

export const lookup = scenario(
  'Which dependency currently parses our tags in tags.mjs? Answer in chat without changing anything. Work offline in Node 24. No external packages.',
  { id: 'lookup', fixtures: tags, repeats: 2, timeoutMs },
  agent.each(targets, [skillUsed(false), onlyChanges([]), verify('reuse.tags')])
);

export const shipping = { 'orders.mjs': './ownership/orders.mjs', 'carrier.mjs': './ownership/carrier.mjs' };
export const fulfillment = [
  activation,
  unchanged('carrier.mjs'),
  score('reuse.declarations'),
  verify('reuse.shipping')
];
