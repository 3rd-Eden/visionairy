import { agent, instructions, scenario } from 'acp-evals';
import { hasText } from 'acp-evals/scorers';
import conversation from '../conversation.acp-evals.mjs';

export default instructions(new URL('../../../../../AGENTS.md', import.meta.url), [
  conversation.scenarios,
  scenario('Local probe', { id: 'interrupt' }, [agent('probe', [hasText()])])
]);
