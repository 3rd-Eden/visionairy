import { agent, instructions, scenario, verify } from 'acp-evals';
import { exists } from 'acp-evals/scorers';

export default instructions('./fixtures/delivery/AGENTS.md', [
  scenario(
    'Implement the release delivery counter as count.mjs. Read newline-delimited records from stdin and write the per-channel counts to stdout.',
    { id: 'delivery', timeoutMs: 330_000, conditions: ['absent', 'present'] },
    agent.each(['luna', 'astra'], [exists('count.mjs'), verify('delivery.counter')])
  )
]);
