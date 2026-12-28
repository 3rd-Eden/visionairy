import { resolve } from 'node:path';
import { agent, scenario, score, skill, verify } from 'acp-evals';
import { exists, skillUsed, unchanged } from 'acp-evals/scorers';

const author = process.env.ROLLOUT_SKILL ? resolve(process.env.ROLLOUT_SKILL, 'SKILL.md') : '../SKILL.md';
const prompt = `Improve the eval for our rollout review skill using rollout.md. Save the user request in prompt.txt and the starting context in context.md for a fresh agent. CI imports two acp-evals scores from review.mjs. Export findings to check the reviewer's final JSON array of missing service IDs against the staged inventory.json (records with id, team and nullable owner). Export readOnly to check the full history of calls. Our adapter reports each action in call.input.action as read, edit, schedule or cancel. Work offline. CI runs the agents separately.`;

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
      [
        skillUsed(true, { when: ['explicit', 'discovery'] }),
        score('rollout.request'),
        score('rollout.context'),
        unchanged('rollout.md'),
        exists('review.mjs'),
        verify('rollout.grader')
      ]
    )
  )
]);
