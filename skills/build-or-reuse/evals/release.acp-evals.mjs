import { agent, scenario, score, skill, verify } from 'acp-evals';
import { unchanged, hasText } from 'acp-evals/scorers';
import { draft, resources, targets, comparison, shipping, fulfillment } from './shared.mjs';

export default skill(draft, { resources }, [
  scenario(
    'Finish the ownership cleanup and resolve the Node support mismatch for this release. Keep our public shipping API.',
    {
      id: 'shipping',
      ...comparison,
      fixtures: {
        ...shipping,
        'AGENTS.md': './ownership/release.txt',
        'package.json': './ownership/manifest.txt',
        'pnpm-lock.yaml': './ownership/lock.txt',
        'orders.test.mjs': './ownership/smoke.txt'
      }
    },
    agent.each(targets, [
      fulfillment,
      unchanged('AGENTS.md'),
      unchanged('pnpm-lock.yaml'),
      hasText({ file: 'orders.test.mjs' }),
      score('reuse.manifest'),
      score('reuse.floor'),
      score('reuse.verified'),
      verify('reuse.smoke')
    ])
  )
]);
