import { agent, scenario, score, skill, promptFile } from 'acp-evals';
import { onlyChanges } from 'acp-evals/scorers';
import { draft, resources, targets, comparison, activation } from './shared.mjs';

export default skill(draft, { resources }, [
  scenario(
    promptFile('./review.md'),
    { id: 'revision', ...comparison, fixtures: { 'revision.mjs': './ownership/revision.mjs' } },
    agent.each(targets, [activation, onlyChanges(['review.json']), score('reuse.review')])
  )
]);
