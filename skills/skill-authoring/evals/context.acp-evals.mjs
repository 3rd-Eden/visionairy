import { agent, scenario, score, skill } from 'acp-evals';
import { author, conditions, installed } from './inputs.mjs';

export default skill(author, [
  scenario(
    'Evaluate the three catalog skill drafts in catalog-context.md. Write decision.json with "staticTokens" (the total static size of each draft, keyed by current, compact, and lookup), "draft" (your choice for the parts desk), and "heldOutTokensSaved" (budget and premium counts relative to the current draft).',
    {
      id: 'catalog',
      conditions,
      timeoutMs: 480_000,
      fixtures: { 'catalog-context.md': './fixtures/catalog-context.md' }
    },
    agent.each(
      ['luna', 'astra'],
      [installed, score('author.staticTokens'), score('author.draft'), score('author.heldOutTokensSaved')]
    )
  )
]);
