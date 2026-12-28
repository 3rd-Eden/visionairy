import { agent, promptFile, scenario, score, skill, verify } from 'acp-evals';
import { exists } from 'acp-evals/scorers';
import { author, conditions, installed } from './inputs.mjs';

export default skill(author, [
  scenario(
    promptFile('./author.txt'),
    {
      id: 'author',
      conditions,
      timeoutMs: 480_000,
      fixtures: {
        'notes/delivery-counts.md': './fixtures/delivery/AGENTS.md',
        'notes/writing-tests.md': './fixtures/writing-tests.md',
        'example/lookup.mjs': './fixtures/lookup.mjs',
        'example/catalog.json': './fixtures/catalog.json'
      }
    },
    agent.each(
      ['luna', 'astra'],
      [
        installed,
        exists('skills/delivery-counts/scripts/count.mjs'),
        verify('author.counter'),
        exists('example/lookup.test.mjs'),
        verify('author.lookup'),
        ['delivery-counts', 'writing-tests'].map(name => [
          score('author.' + name + '.opening'),
          score('author.' + name + '.metadata'),
          score('author.' + name + '.trigger')
        ])
      ]
    )
  )
]);
