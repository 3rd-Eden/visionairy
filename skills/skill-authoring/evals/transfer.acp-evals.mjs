import { offlineResources as resources } from './offline-resources.mjs';
import { agent, scenario, score, skill } from 'acp-evals';
import { unchanged } from 'acp-evals/scorers';
import { author, ci, conditions, handoff } from './inputs.mjs';

export default skill(
  author,
  { resources },
  ['packing', 'garden'].map(id =>
    scenario(
      'Turn the requests in our team handbook into reusable agent skill support under skills/.',
      {
        id,
        conditions,
        repeats: 2,
        timeoutMs: 480_000,
        fixtures: { ...ci(id), 'handbook.md': './fixtures/transfer/' + id + '.md' }
      },
      agent.each(
        ['luna', 'astra'],
        [unchanged('handbook.md'), unchanged('AGENTS.md'), score('author.' + id), handoff]
      )
    )
  )
);
