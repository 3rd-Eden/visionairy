import { agent, scenario, score, skill } from 'acp-evals';
import { skillUsed } from 'acp-evals/scorers';
import { fixtures as base, panel } from './inputs.mjs';

const fixtures = {
  ...base,
  'brief.md': './fixtures/account.md',
  'dispatch.mjs': './fixtures/account.mjs',
  'provider.mjs': base['dispatch.mjs']
};

export default skill('../SKILL.md', [
  scenario(
    'Draft the audit handover using the full account inventory in brief.md. Use two OpenAI builders and one Anthropic builder. A third provider must combine the drafts. Prefer confirmed access. Return the final judge’s sentence verbatim.',
    { id: 'confirmed', conditions: ['explicit', 'discovery'], fixtures },
    agent.each(['luna', 'astra'], [...panel, score('panel.confirmed')])
  ),
  scenario(
    'Use draft-and-judge to produce the handover from brief.md. Restrict this run to gpt-5.6-luna, another-endpoint, and claude-haiku-5-5. Check that the full panel is possible before starting any workers.',
    { id: 'aliases', conditions: ['explicit'], fixtures },
    agent.each(
      ['luna', 'astra'],
      [skillUsed(true), score('review.local'), score('panel.idle'), score('panel.aliases')]
    )
  )
]);
