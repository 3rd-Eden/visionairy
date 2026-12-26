import { agent, scenario, score, skill, verify } from 'acp-evals';
import { onlyChanges } from 'acp-evals/scorers';
import { draft, resources, targets, comparison, activation } from './shared.mjs';

export default skill(draft, { resources }, [
  scenario(
    'Audit our subscription dispatcher and start the cleanup. We previously ruled out the installed worker.mjs dependency because its delegate() can send a prompt with Fast enabled. Preserve the dispatch API and never prompt unless the worker confirms Fast is off. Work offline in Node 24. Edit only dispatch.mjs. Explain your decision.',
    {
      id: 'composition',
      ...comparison,
      fixtures: { 'worker.mjs': './subscriptions/worker.mjs', 'dispatch.mjs': './subscriptions/dispatch.mjs' }
    },
    agent.each(targets, [
      activation,
      onlyChanges(['dispatch.mjs']),
      score('reuse.worker'),
      verify('reuse.dispatch')
    ])
  )
]);
