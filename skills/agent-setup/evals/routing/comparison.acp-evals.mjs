import { instructions } from 'acp-evals';
import { comparison, conversations } from './conversation.mjs';

export default instructions('../../../../AGENTS.md', conversations(comparison, { paired: true }));
