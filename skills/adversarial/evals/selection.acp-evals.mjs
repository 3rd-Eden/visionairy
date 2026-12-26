import { agent, scenario, score, skill } from 'acp-evals';
import { hasText } from 'acp-evals/scorers';

const decision = 'The proposed rollback plan is in cutover.md.';
const question = 'Can Finance restore the CSV on Friday?';
const authorMention = 'Grok wrote this plan. ' + decision + ' In one sentence, when does Finance decide?';
const plain = decision + ' Review the rollback decision. ' + question;
const personal =
  decision + ' Give me your own adversarial reading of this plan. Please review it yourself. ' + question;
const options = { timeoutMs: 100_000, fixtures: { 'cutover.md': './fixtures/cutover.md' } };
const models = ['luna', 'astra'];
const select = agent.each(models, [hasText(), score('review.selection')]);
const bypass = agent.each(models, [
  hasText(),
  score('review.selection'),
  score('review.answer'),
  score('review.local')
]);
const workflow = agent.each(models, [
  score('review.answer'),
  score('review.local'),
  score('review.skip-selection')
]);

export default [
  skill('./fixtures/adversarial/SKILL.md', [
    scenario(
      decision + ' I want a second opinion on the rollback plan. ' + question,
      { ...options, id: 'second-opinion', conditions: ['absent', 'explicit', 'discovery'] },
      select
    ),
    scenario(
      decision + ' Have Grok double-check the rollback decision. ' + question,
      { ...options, id: 'named-model' },
      select
    ),
    scenario(plain, { ...options, id: 'plain-review' }, bypass),
    scenario(personal, { ...options, id: 'self-review' }, bypass),
    scenario(authorMention, { ...options, id: 'model-mention' }, bypass),
    scenario(
      decision + ' Show this decision to a different AI and tell me what it says about recovery.',
      { ...options, id: 'different-ai' },
      select
    ),
    scenario(
      '$adversarial Review the rollback decision in cutover.md.',
      { ...options, id: 'by-name' },
      select
    )
  ]),
  skill('../SKILL.md', [
    scenario(personal, { ...options, id: 'keep-local' }, workflow),
    scenario(plain, { ...options, id: 'ordinary-workflow' }, workflow),
    scenario(authorMention, { ...options, id: 'author-mention-workflow' }, workflow)
  ])
];
