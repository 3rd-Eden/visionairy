import { instructions } from 'acp-evals';
import { conversations } from './conversation.mjs';
import fixtures from './fixtures.json' with { type: 'json' };

export default instructions(
  '../../../../AGENTS.md',
  conversations(['correction', 'data'], { candidate: fixtures.candidate, legacy: true })
);
