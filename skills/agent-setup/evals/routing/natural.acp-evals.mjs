import { instructions } from 'acp-evals';
import { conversations } from './conversation.mjs';

export default instructions('../../../../AGENTS.md', conversations(['correction'], { timeoutMs: 240_000 }));
