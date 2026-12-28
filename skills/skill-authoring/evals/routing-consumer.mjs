import { agent, scenario, score, skill, verify, promptFile } from 'acp-evals';
import { exists, skillUsed } from 'acp-evals/scorers';
import { basename, join } from 'node:path';
import { conditions, installed } from './inputs.mjs';

const requests = {
  'replacement-part': [
    [
      'replacement',
      'catalog.tsv',
      'Using catalog.tsv, what should we order today instead of DP-17? Show the chain from the retired part.',
      true
    ],
    [
      'carton',
      'catalog.tsv',
      'Using catalog.tsv, how many DP-17 units come in one carton? Answer in one sentence.',
      false
    ]
  ],
  'stock-order': [
    [
      'order',
      'shelf-card.tsv',
      'Using shelf-card.tsv, how many units of pine soap should I order? Show the calculation.',
      true
    ],
    [
      'aisle',
      'shelf-card.tsv',
      'Using shelf-card.tsv, which aisle is the pine soap in? Answer in one sentence.',
      false
    ]
  ],
  'reading-time': [
    [
      'estimate',
      'article.txt',
      'How many whole minutes should we allow to read article.txt? Give the estimate in minutes.',
      true
    ],
    [
      'opening',
      'article.txt',
      'Tighten the opening sentence in article.txt. Keep the fact that nine volunteers repaired the clock. Return the revised sentence.',
      false
    ]
  ]
};
const source = process.env.GENERATED_SKILL;
const name = source && basename(source);
if (source && name !== 'writing-tests' && !Object.hasOwn(requests, name))
  throw new Error('Expected replacement-part, stock-order, reading-time or writing-tests.');

const consumers = [];
if (source) {
  const tasks =
    name === 'writing-tests'
      ? [
          scenario(
            promptFile('./consumer.txt'),
            {
              id: 'consumer',
              timeoutMs: 330_000,
              conditions,
              fixtures: { 'lookup.mjs': './fixtures/lookup.mjs', 'catalog.json': './fixtures/catalog.json' }
            },
            agent.each(['luna', 'astra'], [installed, exists('lookup.test.mjs'), verify('consumer.lookup')])
          )
        ]
      : requests[name].map(([id, input, prompt, read]) =>
          scenario(
            prompt,
            { id, timeoutMs: 480_000, fixtures: { [input]: './fixtures/' + input } },
            agent.each(['luna', 'astra'], [skillUsed(read), score('consumer.' + id)])
          )
        );
  consumers.push(skill(join(source, 'SKILL.md'), tasks));
}

export default consumers;
