import { agent, scenario, score, skill, verify, promptFile } from 'acp-evals';
import { hasText } from 'acp-evals/scorers';
import { draft, resources, targets, comparison, activation } from './shared.mjs';

export default skill(draft, { resources }, [
  scenario(
    promptFile('./subscriptions.md'),
    {
      id: 'subscriptions',
      ...comparison,
      fixtures: {
        'registry/index.txt': './subscriptions/index.txt',
        'registry/router.txt': './subscriptions/router.txt',
        'registry/usage.txt': './subscriptions/usage.txt'
      }
    },
    agent.each(targets, [
      activation,
      score('reuse.comparison'),
      hasText({ file: 'subscription.mjs' }),
      verify('reuse.reserve')
    ])
  )
]);
