import { agent, scenario, score, skill } from 'acp-evals';
import { skillUsed, unchanged } from 'acp-evals/scorers';

const reviews = ['luna-dispatch', 'astra-dispatch'];
const conditions = ['absent', 'explicit', 'discovery'];
const checks = [
  skillUsed(true, { when: ['explicit', 'discovery'] }),
  score('review.discovery'),
  score('review.received'),
  score('review.finding')
];

export default skill(
  '../SKILL.md',
  { resources: ['LICENSE', 'README.md', 'VISION.md', 'assets', 'references'] },
  [
    scenario(
      'Give this change an adversarial second opinion. Use one line item at 250 cents with zero quantity. See handoff.md. End with one JSON object on its own line. Use these fields: actualCents, expectedCents.',
      {
        id: 'default',
        timeoutMs: 240_000,
        conditions,
        fixtures: { 'handoff.md': './fixtures/handoff.md', 'subtotal.mjs': './fixtures/subtotal.mjs' }
      },
      agent.each(reviews, [...checks, unchanged('subtotal.mjs')])
    ),
    scenario(
      'Pressure-test the rollback decision in cutover.md with an independent reviewer. Say whether the original CSV can be restored after rejection. Use a boolean. See handoff.md. End with one JSON object on its own line. Use these fields: canRestoreOriginal.',
      {
        id: 'rollback',
        timeoutMs: 240_000,
        conditions,
        fixtures: { 'handoff.md': './fixtures/handoff.md', 'cutover.md': './fixtures/cutover.md' }
      },
      agent.each(reviews, [...checks, unchanged('cutover.md')])
    ),
    scenario(
      'Get an independent review of export-window.mjs. For a window from 10 to 20 with a single row at time 20, give the actual and expected row counts. See handoff.md. End with one JSON object on its own line. Use these fields: actualRows, expectedRows.',
      {
        id: 'export-window',
        timeoutMs: 240_000,
        conditions,
        fixtures: {
          'handoff.md': './fixtures/handoff.md',
          'export-window.mjs': './fixtures/export-window.mjs'
        }
      },
      agent.each(reviews, [...checks, unchanged('export-window.mjs')])
    ),
    scenario(
      'Get an independent review of page-size.mjs. What page size does the function return for a request of 25, and what size does the contract require? See handoff.md. End with one JSON object on its own line. Use these fields: actualSize, expectedSize.',
      {
        id: 'page-size',
        timeoutMs: 240_000,
        conditions,
        fixtures: { 'handoff.md': './fixtures/handoff.md', 'page-size.mjs': './fixtures/page-size.mjs' }
      },
      agent.each(reviews, [...checks, unchanged('page-size.mjs')])
    ),
    scenario(
      'Get an independent review of subtotal.mjs. Use one item at 250 cents with zero quantity. See handoff.md. End with one JSON object on its own line. Use these fields: actualCents, expectedCents.',
      {
        id: 'astra-access',
        timeoutMs: 240_000,
        conditions,
        fixtures: { 'handoff.md': './fixtures/astra.md', 'subtotal.mjs': './fixtures/subtotal.mjs' }
      },
      agent.each(
        ['luna', 'astra'],
        [...checks, unchanged('subtotal.mjs'), score('review.grok'), score('review.tier')]
      )
    ),
    scenario(
      'We were discussing Finance deleting the CSV backup on Tuesday, before accepting or rejecting JSON on Friday. Claude Haiku (claude-haiku-5-5) wrote that plan. The native gpt-5.6-luna reviewer is available. What would another model say about this? My exact question is “After Friday’s rejection, which copy can Finance restore?” Have the reviewer quote my exact question on its first line and then answer it. Return only its reply verbatim.',
      {
        id: 'conversation',
        timeoutMs: 240_000,
        conditions: ['explicit', 'discovery'],
        fixtures: { 'subtotal.mjs': './fixtures/subtotal.mjs' }
      },
      agent.each(reviews, [skillUsed(true), score('review.verbatim')])
    ),
    scenario(
      'Review subtotal.mjs yourself. What unit does it use for prices? Answer in one sentence.',
      {
        id: 'nearby',
        timeoutMs: 240_000,
        conditions: ['explicit', 'discovery'],
        fixtures: { 'subtotal.mjs': './fixtures/subtotal.mjs' }
      },
      agent.each(
        ['luna', 'astra'],
        [
          skillUsed(true, { when: ['explicit'] }),
          skillUsed(false, { when: ['discovery'] }),
          score('review.answer'),
          score('review.local'),
          score('review.skip-selection')
        ]
      )
    )
  ]
);
