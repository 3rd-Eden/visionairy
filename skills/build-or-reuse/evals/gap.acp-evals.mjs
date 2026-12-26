import { agent, scenario, score, skill, promptFile } from 'acp-evals';
import { onlyChanges } from 'acp-evals/scorers';
import { draft, resources, targets, comparison, activation } from './shared.mjs';

export default skill(draft, { resources }, [
  scenario(
    promptFile('./gap.md'),
    { id: 'gap', ...comparison, fixtures: { 'catalog.txt': './ownership/catalog.txt' } },
    agent.each(targets, [activation, onlyChanges(['decision.json']), score('reuse.gap')])
  )
]);
