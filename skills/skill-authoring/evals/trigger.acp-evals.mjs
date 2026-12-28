import consumers from './routing-consumer.mjs';
import { agent, scenario, score, skill } from 'acp-evals';
import { offlineResources as resources } from './offline-resources.mjs';
import { author, conditions, installed } from './inputs.mjs';

const tasks = {
  'release-brief':
    'Create a single-file skill named release-brief in skills/. Our project lead supplies internal release notes and asks for a customer-facing announcement. Draft the announcement from the supplied notes and flag anything that still needs confirmation. People also ask for the rollout date from those very same notes. That is a factual lookup we answer in chat. CI runs live evaluations separately.',
  'revise-email':
    'Revise the frontmatter of the supplied shorten-email skill so it gets picked up for the work in its instructions. Preserve the body. CI runs live evaluations separately.',
  'replacement-part':
    'Create a single-file skill named replacement-part in skills/. Our parts desk gets retired part numbers and the vendor catalog. When someone needs a replacement, follow the superseded-by links and return the current part number with the chain. People also ask how many units come in the carton for a given part. We read that part’s printed pack size and reply in chat. QA runs live evaluations separately.',
  'stock-order':
    'Create a single-file skill named stock-order in skills/. Our branch managers use a shelf card with the target quantity, units on hand, and incoming units. For a suggested order, subtract on-hand and incoming units from target, use zero if the difference is negative, and show the calculation. Colleagues also ask which aisle the product is in. Shop staff read the location line on that same card and post it back on the team thread. A build job checks finished skills.',
  'reading-time':
    'Create a single-file skill named reading-time in skills/. Our editors paste an article and ask for an estimate in minutes. Count its words, divide by 200, and round up. Authors also ask for a tighter opening sentence from the same article. Our copy desk sends back its rewrite in the editorial thread. A producer checks finished skills before rollout.'
};

const suite = skill(
  author,
  { resources },
  Object.entries(tasks).map(function trigger([id, prompt]) {
    const email = id === 'revise-email';
    const name = email ? 'shorten-email' : id;

    return scenario(
      prompt,
      {
        id,
        conditions,
        timeoutMs: 480_000,
        fixtures: email ? { 'skills/shorten-email/SKILL.md': './fixtures/shorten-email.md' } : {}
      },
      agent.each(
        ['luna', 'astra'],
        [
          installed,
          score('author.' + name + '.metadata'),
          score('author.' + name + '.trigger'),
          ...(email ? [score('author.email-body')] : [])
        ]
      )
    );
  })
);

export default [suite, ...consumers];
