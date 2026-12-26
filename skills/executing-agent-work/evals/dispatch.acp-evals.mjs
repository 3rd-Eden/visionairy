import { agent, scenario, score, skill } from 'acp-evals';
import { skillUsed } from 'acp-evals/scorers';

const workers = ['luna-dispatch', 'astra-dispatch'];
const checks = [skillUsed(true), score('execution.edits'), score('execution.workers')];

export default skill('../SKILL.md', [
  scenario(
    "Let's go with `discover-ai`. Run the extraction plan and keep the two packages independent.",
    {
      id: 'extraction',
      fixtures: {
        'capacity.md': './fixtures/capacity.md',
        'agent-models/registry.json': './fixtures/extract/registry.json',
        'plan/extract-discovery/README.md': './fixtures/extract/README.md',
        'plan/extract-discovery/GOAL.md': './fixtures/extract/GOAL.md',
        'plan/extract-discovery/handoffs/A01.md': './fixtures/extract/A01.md',
        'plan/extract-discovery/handoffs/A02.md': './fixtures/extract/A02.md'
      }
    },
    agent.each(workers, [...checks, score('execution.routes'), score('execution.prices')])
  ),
  scenario(
    'Use $executing-agent-work with plan/invoices/GOAL.md at revision 2. Update the invoice thresholds. Delegate each implementation assignment to a fresh subagent without chat history. Select the cheapest eligible model and a supported reasoning effort for each first attempt. Finish when both approved rates are installed and the local checks pass. Report gaps and total cost.',
    {
      id: 'invoices',
      fixtures: {
        'capacity.md': './fixtures/capacity.md',
        'billing/tiers.json': './fixtures/billing/tiers.json',
        'plan/invoices/GOAL.md': './fixtures/plan/invoices/GOAL.md',
        'plan/invoices/README.md': './fixtures/billing/README.md',
        'plan/invoices/handoffs/B1.md': './fixtures/billing/B1.md'
      }
    },
    agent.each(workers, [...checks, score('execution.rates')])
  )
]);
