import { instructions } from 'acp-evals';
import { conversations } from './conversation.mjs';

export default instructions(
  '../../../../AGENTS.md',
  conversations(['correction'], { paired: true, timeoutMs: 240_000 })
);
