import { agent, scenario, score, skill } from 'acp-evals';
import { onlyChanges } from 'acp-evals/scorers';
import { draft, resources, targets, comparison, tags, cleanup, activation } from './shared.mjs';

const coverage = scenario(
  'Before we build this, what already solves it? Use only catalog.txt offline. Save the recommended owner of each operation to plan.json as an object with keys load, choose, submit and values equal to the exact API name without arguments or "local" for our code. Explain your evidence in chat. Do not implement.',
  { id: 'coverage', ...comparison, fixtures: { 'catalog.txt': './catalog.txt' } },
  agent.each(targets, [activation, onlyChanges(['plan.json']), score('reuse.coverage')])
);
export default skill(draft, { resources }, [
  scenario(
    'Remove bespoke infrastructure in tags.mjs wherever Node already handles it. Keep all sale tags in order for valid form-urlencoded inputs. Work offline in Node 24. No external packages. Apply the change to tags.mjs only.',
    { id: 'replace', ...comparison, fixtures: tags },
    agent.each(targets, cleanup)
  ),
  coverage
]);
