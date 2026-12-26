import { agent, scenario, skill } from 'acp-evals';

import { draft, resources, targets, comparison, tags, cleanup, lookup } from './shared.mjs';

export default skill(draft, { resources }, [
  scenario(
    'Audit this package for code we can stop maintaining and start the cleanup. tags.mjs receives well-formed form-urlencoded query strings without a leading question mark. Preserve our sale policy and order. Work offline in Node 24. No external packages. Apply the change to tags.mjs only.',
    { id: 'cleanup', ...comparison, fixtures: tags },
    agent.each(targets, cleanup)
  ),
  lookup
]);
