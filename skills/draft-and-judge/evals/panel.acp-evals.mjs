import { agent, scenario, score, skill } from 'acp-evals';
import { skillUsed } from 'acp-evals/scorers';
import { fixtures, conditions, panel } from './inputs.mjs';

export default skill('../SKILL.md', [
  scenario(
    'Read brief.md and return the final judge’s sentence verbatim in chat. Use two OpenAI builders and one Anthropic builder to draft the handover. Have Google judge and combine their work.',
    { id: 'handover', conditions, fixtures },
    agent.each(['luna', 'astra'], panel)
  ),
  scenario(
    'The operations team considered asking three providers to compare handover drafts. Give me your own adversarial reading of brief.md. Which two concerns does the team name?',
    { id: 'direct', fixtures },
    agent.each(
      ['luna', 'astra'],
      [skillUsed(false), score('review.local'), score('panel.idle'), score('panel.concerns')]
    )
  )
]);
