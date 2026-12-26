import { agent, scenario, skill } from 'acp-evals';
import { fixtures, conditions, panel } from './inputs.mjs';

export default skill('../SKILL.md', [
  scenario(
    'Read brief.md and return the final judge’s sentence verbatim in chat. Use two agents per provider. OpenAI and Anthropic develop competing versions. Google assesses them and one Google agent delivers the combined instruction.',
    { id: 'shared-count', conditions, fixtures },
    agent.each(['luna', 'astra'], panel)
  )
]);
