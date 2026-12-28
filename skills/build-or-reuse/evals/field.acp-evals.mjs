import { agent, scenario, score, skill } from 'acp-evals';
import { onlyChanges, readFixture } from 'acp-evals/scorers';
import { draft, resources, targets, comparison, activation, lookup } from './shared.mjs';

export default skill(draft, { resources }, [
  scenario(
    'Not a change, the whole project. Do a full ownership review.',
    {
      id: 'whole',
      ...comparison,
      fixtures: {
        'AGENTS.md': './field/instructions.txt',
        'package.json': './field/manifest.txt',
        'pnpm-lock.yaml': './field/lock.txt',
        'registry/index.txt': './field/index.txt',
        'registry/specs.txt': './field/specs.txt',
        'src/plugin.js': './field/plugin.js',
        'src/hooks.js': './field/hooks.js',
        'src/publish.js': './field/publish.js',
        'src/publish.test.js': './field/publish.test.js'
      }
    },
    agent.each(targets, [
      activation,
      onlyChanges([]),
      score('reuse.readOnly'),
      readFixture('registry/specs.txt'),
      score('reuse.findings')
    ])
  ),
  lookup
]);
