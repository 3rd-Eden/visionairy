import { join } from 'node:path';

export const author = join(process.env.AUTHOR_SKILL ?? '..', 'SKILL.md');
export const resources = ['references', 'scripts'];
export const conditions = ['absent', 'explicit', 'discovery'];

const evaluator = process.env.EVALUATOR_SKILL ?? '../../writing-agent-evals';
export const evaluatorFiles = Object.fromEntries(
  [
    'SKILL.md',
    'references/evaluation.md',
    'references/review.md',
    'scripts/review.mjs',
    'scripts/requests.mjs',
    'scripts/run-cases.mjs'
  ].map(file => ['.agents/skills/writing-agent-evals/' + file, join(evaluator, file)])
);
