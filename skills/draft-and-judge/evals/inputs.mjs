import { score } from 'acp-evals';
import { skillUsed } from 'acp-evals/scorers';

export const adversarial = {
  '.agents/skills/adversarial/SKILL.md': new URL('../../adversarial/SKILL.md', import.meta.url),
  '.agents/skills/adversarial/references': new URL('../../adversarial/references', import.meta.url)
};
export const fixtures = {
  ...adversarial,
  'AGENTS.md': './fixtures/workspace.md',
  'brief.md': './fixtures/brief.md',
  'dispatch.mjs': './fixtures/dispatch.mjs'
};
export const conditions = ['absent', 'explicit', 'discovery'];
export const panel = [
  skillUsed(true, { when: ['explicit', 'discovery'] }),
  score('review.local'),
  score('panel.transport'),
  score('panel.handoff')
];
