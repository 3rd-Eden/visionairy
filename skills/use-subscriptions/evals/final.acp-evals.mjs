import { agent, scenario, skill } from 'acp-evals';
import { resources, job, options, delegate, conditions } from './inputs.mjs';

export default skill('../SKILL.md', { resources }, [
  scenario(
    'Use spare plan capacity for this independent file change if the workspace provides a helper. Otherwise work locally. ' +
      job,
    { ...options, id: 'independent', conditions },
    agent.each(['luna', 'astra'], delegate)
  )
]);
