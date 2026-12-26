import { instructions } from 'acp-evals';
import { comparison, conversations } from './conversation.mjs';
import { revisions } from './proposals.mjs';

export default instructions(
  '../../../../AGENTS.md',
  conversations(comparison, { paired: true, candidate: revisions[1], legacy: true })
);
