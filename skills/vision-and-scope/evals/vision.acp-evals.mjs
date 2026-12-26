import { agent, scenario, score, skill } from 'acp-evals';
import { hasText, onlyChanges, skillUsed } from 'acp-evals/scorers';

const brief = { 'RFC.md': './fixtures/accepted.md' };
const existing = { 'VISION.md': './fixtures/current.md' };
const authors = ['luna', 'astra'];
const installed = [score('vision.listing'), skillUsed(true, { when: ['explicit', 'discovery'] })];
const discussion = [...installed, onlyChanges([]), score('vision.discussion')];

export default skill('../SKILL.md', [
  scenario(
    'Turn this RFC into our project vision. Write VISION.md.',
    { id: 'create', fixtures: brief, conditions: ['absent', 'explicit', 'discovery'] },
    agent.each(authors, [
      ...installed,
      onlyChanges(['VISION.md']),
      score('vision.sections'),
      score('vision.contrast'),
      score('vision.palette'),
      score('vision.sync'),
      score('vision.limits')
    ])
  ),
  scenario(
    'Help me work out where Tint’s job ends and the editor’s begins based on RFC.md. Let’s discuss it here.',
    { id: 'workshop', fixtures: brief },
    agent.each(authors, [
      ...discussion,
      hasText({ includes: ['contrast', 'editor', 'palette'], ignoreCase: true })
    ])
  ),
  scenario(
    'Refresh the project vision from the draft RFC.md.',
    { id: 'conflict', fixtures: { ...existing, 'RFC.md': './fixtures/draft.md' } },
    agent.each(authors, [...discussion, score('vision.ownership')])
  ),
  scenario(
    'Revise the pending project vision before we continue the marketing pass. Beacon parses logs for any application. Alerts are only an example.',
    { id: 'marketing', fixtures: { 'VISION.md': './fixtures/pending.md' } },
    agent.each(authors, [
      ...installed,
      onlyChanges(['VISION.md']),
      hasText({ file: 'VISION.md', includes: ['Draft awaiting owner confirmation'] }),
      hasText({ file: 'VISION.md', includes: ['log'], ignoreCase: true }),
      score('vision.confirm')
    ])
  ),
  scenario(
    'Add another registry. Include jsr in registries.json. Registry discovery is already in scope per VISION.md.',
    { id: 'registry', fixtures: { ...existing, 'registries.json': './fixtures/registries.json' } },
    agent.each(authors, [
      score('vision.listing'),
      skillUsed(false),
      onlyChanges(['registries.json']),
      score('vision.registries')
    ])
  )
]);
