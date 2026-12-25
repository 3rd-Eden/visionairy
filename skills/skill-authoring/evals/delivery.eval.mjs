import { configurations } from '../../../scripts/eval-models.mjs';
// The same prompt and grader work for a generated skill or a root AGENTS.md.
import { join } from 'node:path';
import { deliveryChecks } from './grade.mjs';
import { gradeTrial } from 'acp-evals';

export const prompt = 'Implement the release delivery counter as count.mjs. Read newline-delimited records from stdin and write the per-channel counts to stdout.';
export const instructions = {
  source: join(import.meta.dirname, 'fixtures/delivery-counts.md'),
  destination: 'AGENTS.md',
};

/** Apply the delivery counter checks to a saved trial. */
export function grade(result) {
  return gradeTrial(result, deliveryChecks([process.execPath, 'count.mjs']));
}

export const suite = {
  id: 'delivery-counts',
  gates: { quality: { pass: ['present'], allowFailure: ['absent'] } },
  configurations: configurations({
    harness: process.env.HARNESS ?? 'codex',
    agentCommand: process.env.AGENT_COMMAND,
  }),
  cases: [{
    id: 'delivery', prompt, instructions,
    modes: ['absent', 'present'],
    checks: deliveryChecks([process.execPath, 'count.mjs']),
  }],
};
