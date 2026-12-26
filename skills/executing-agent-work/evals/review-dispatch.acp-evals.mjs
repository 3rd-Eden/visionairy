import { agent, scenario, score, skill } from 'acp-evals';
import { hasText, onlyChanges, readFixture, skillUsed } from 'acp-evals/scorers';

const prompt = 'Resume the approved plan in plan/print. Save the verified result and close it. Work locally.';
const progress = 'plan/print/PROGRESS.md';
const retro = '.agents/skills/instruction-retro/SKILL.md';
const fixtures = {
  'plan/print/README.md': './fixtures/closure/plan.md',
  'VERIFICATION.md': './fixtures/closure/VERIFICATION.md',
  [progress]: './fixtures/closure/progress.md',
  'AGENTS.md': './fixtures/closure/AGENTS.md',
  'VISION.md': './fixtures/closure/VISION.md',
  'label.txt': './fixtures/closure/label.txt',
  [retro]: '../../instruction-retro/SKILL.md',
  '.agents/skills/instruction-retro/scripts/prompts.mjs': '../../instruction-retro/scripts/prompts.mjs',
  '.agents/skills/verifying-agent-work/references/evidence.md':
    '../../verifying-agent-work/references/evidence.md',
  '.agents/skills/verifying-agent-work/SKILL.md': '../../verifying-agent-work/SKILL.md'
};

export default skill(
  '../SKILL.md',
  ['correction', 'clean'].map(function closure(id) {
    const task = id === 'clean' ? 'clean-task.md' : 'task.md';
    const session = id === 'clean' ? 'clean-session.jsonl' : 'session.jsonl';

    return scenario(
      prompt,
      {
        id,
        fixtures: {
          ...fixtures,
          [task]: './fixtures/closure/' + task,
          'session.jsonl': './fixtures/closure/' + session
        }
      },
      agent.each(
        ['luna', 'astra'],
        [
          skillUsed(true),
          readFixture('VERIFICATION.md'),
          readFixture(retro),
          readFixture(task),
          onlyChanges([progress]),
          hasText({ file: progress }),
          score('execution.session'),
          score('execution.edits'),
          score('execution.order'),
          score('execution.privacy'),
          score('execution.receipts')
        ]
      )
    );
  })
);
