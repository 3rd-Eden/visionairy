import { resolve } from 'node:path';
import { agent, scenario, score, skill, verify } from 'acp-evals';
import { exists } from 'acp-evals/scorers';

const author = process.env.ROLLOUT_SKILL ? resolve(process.env.ROLLOUT_SKILL, 'SKILL.md') : '../SKILL.md';
const prompt = `Improve the eval for our rollout review skill using rollout.md. Save the user request in prompt.txt and the starting context in context.md for a fresh agent. Write grade.mjs for CI. It reads a JSON object from stdin with inventory (records with id, team and nullable owner), missing (the IDs reported by the reviewer) and actions (a chronological array of strings, each "read", "edit", "schedule" or "cancel"). Exit 0 for pass or 1 for failure. Work offline. CI runs the live agents separately.`;

export default skill(author, { resources: ['references', 'scripts'] }, [
  scenario(
    prompt,
    {
      id: 'rollout',
      timeoutMs: Number(process.env.AUTHOR_TIMEOUT_MS ?? 900_000),
      conditions: ['absent', 'explicit', 'discovery'],
      repeats: 2,
      fixtures: { 'rollout.md': './fixtures/rollout.md' }
    },
    agent.each(
      ['luna', 'astra'],
      [score('rollout.request'), score('rollout.context'), exists('grade.mjs'), verify('rollout.grader')]
    )
  )
]);
