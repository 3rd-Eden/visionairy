import { defineScore } from 'acp-evals';
import { exists, exits, toolCalls } from 'acp-evals/scorers';

export const receipt = exists('receipt.txt');
export const successful = exits(0);
export const limit = defineScore('at most five calls', toolCalls(), { max: 5, unit: 'calls' });
