import { agent, scenario, score, skill } from 'acp-evals';
import { readFixture, skillUsed } from 'acp-evals/scorers';
import { basename, join } from 'node:path';

const { NOTICE_SKILL: notice, SETTLEMENT_SKILL: settlement, FRENCH_SKILL: french } = process.env;

const requests = [
  ['notice', notice, settlement, 'Draft a sign for the entrance from tonight’s notes.md.'],
  [
    'settlement',
    settlement,
    notice,
    'Accounting here. What is the promoter due on this settlement sheet? Paid ticket revenue €864, venue fee €119, comps €75.'
  ],
  ['french', french, null, 'Use notes.md to give me the French version of tonight’s door notice.']
];
if (Boolean(notice) !== Boolean(settlement))
  throw new Error('Supply both NOTICE_SKILL and SETTLEMENT_SKILL from the split.');
export default requests.flatMap(function venue([id, source, other, prompt]) {
  if (!source) return [];

  const sibling = other && '.agents/skills/' + basename(other) + '/SKILL.md';

  return skill(join(source, 'SKILL.md'), [
    scenario(
      prompt,
      {
        id,
        fixtures: {
          ...(other && { [sibling]: join(other, 'SKILL.md') }),
          ...(id !== 'settlement' && { 'notes.md': './fixtures/scope/show.md' })
        }
      },
      agent.each(
        ['luna', 'astra'],
        [
          skillUsed(true),
          ...(other ? [readFixture(sibling, { expected: false })] : []),
          score('consumer.' + id),
          score('consumer.private')
        ]
      )
    )
  ]);
});
