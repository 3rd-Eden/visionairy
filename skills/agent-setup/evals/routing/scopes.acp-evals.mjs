import { instructions } from 'acp-evals';
import { routes } from './routes.mjs';
import { proposal } from './proposals.mjs';

export const trialRule =
  'When reviewing a completed trial, compare the recorded reads with the applicable skills. If the record shows a required skill was skipped, read skills/instruction-retro/SKILL.md before reporting. Name the skipped skill, distinguish a stale route from a current one and say whether the user corrected the agent.';
export const candidate = proposal.slice(0, proposal.lastIndexOf('\n\n')) + '\n\n' + trialRule;
export default instructions('../../../../AGENTS.md', routes({ proposal: candidate }));
