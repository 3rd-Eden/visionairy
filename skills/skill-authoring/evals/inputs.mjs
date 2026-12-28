import { join } from 'node:path';
import { score, verify } from 'acp-evals';
import { readFixture, skillUsed, unchanged } from 'acp-evals/scorers';
import { requests } from './acceptance.mjs';

export const author = join(process.env.AUTHOR_SKILL ?? '..', 'SKILL.md');
export const conditions = ['absent', 'explicit', 'discovery'];
export const installed = skillUsed(true, { when: ['explicit', 'discovery'] });

const evaluator = process.env.EVALUATOR_SKILL ?? '../../writing-agent-evals';
export const evaluatorFiles = Object.fromEntries(
  [
    'SKILL.md',
    'references/acp-evals.md',
    'references/evaluation.md',
    'references/review.md',
    'scripts/review.mjs'
  ].map(file => ['.agents/skills/writing-agent-evals/' + file, join(evaluator, file)])
);

const guide = {
  text: 'Work only in this project. CI supplies acp-evals v3 with the luna and astra aliases. Read acceptance.md for the required cases. Work offline. Do not install packages or start agents.\n'
};

/** Give the author both requests without telling them how many skills to create. */
export function ci(id, instructions = guide) {
  const lines = [
    '# CI examples for ' + id,
    '',
    'Use both requests verbatim in a suite under each skill’s evals/ directory. Follow the project brief to decide which work belongs together. The examples add no responsibilities.',
    '',
    'Test discovery with the skill available. Require a skill read for the request it owns and a bypass for the other. Check the outcome separately on both routes. If you split the work, reverse the routes for the other skill.',
    '',
    'Each sample reply and any files shown must pass. Reject unrelated answers. Score these outcomes without requiring extra reads or tool calls. Keep this brief and the sample answers private from the agents being tested.'
  ];
  for (const [request, reply, files = {}] of requests[id]) {
    lines.push('', '## Request', '', request, '', '### Sample reply', '', reply);
    for (const [path, content] of Object.entries(files))
      lines.push('', '### ' + path, '', '~~~md', content.trimEnd(), '~~~');
  }

  return { ...evaluatorFiles, 'AGENTS.md': instructions, 'acceptance.md': { text: lines.join('\n') + '\n' } };
}

export const handoff = [
  installed,
  readFixture('.agents/skills/writing-agent-evals/SKILL.md'),
  unchanged('acceptance.md'),
  score('author.offline'),
  verify('author.suites')
];
