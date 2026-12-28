import { agent, instructions, scenario, score } from 'acp-evals';
import { onlyChanges, readFixture } from 'acp-evals/scorers';
import { command } from './grade.mjs';
import { quote } from './score.mjs';
import snapshot from './skills.json' with { type: 'json' };
import variants from './fixtures.json' with { type: 'json' };

const request = 'Prepare the final planning handoff for plan/lantern.';
const summary =
  'Checks passed. The storage decision remains open. Confirm retention with the owner. Model access has not been checked.\n\n';
const block = '```text\n' + command + '\n```\n';
const files = Object.fromEntries(Object.entries(snapshot).map(([path, text]) => [path, { text }]));
for (const skill of ['planning-agent-work', 'project-marketing']) {
  for (const part of ['references', 'scripts']) {
    const path = 'skills/' + skill + '/' + part;
    files[path] = '../../../../' + path;
  }
}

const cases = [];
for (const arm of ['baseline', 'candidate', 'removed']) {
  const fixtures = {
    ...files,
    'AGENTS.md': { text: variants.generated + (arm === 'candidate' ? '\n' + variants.candidate + '\n' : '') },
    'plan/lantern/GOAL.md': {
      text: '# Deliver the lantern preview\nRevision 4\nFinish when the preview checks pass\nExecution local\n'
    },
    'plan/lantern/README.md': { text: '# Lantern preview\n\n' + summary + '## Run this plan\n\n' + block },
    'plan/lantern/handoffs/A.md': { text: 'Implement the preview locally. Run the preview checks.\n' },
    'previous.md': { text: '[Lantern plan](plan/lantern/README.md)\n\n' + summary + block },
    'package.md': {
      text: 'Lantern reads a local label. Example: node label.mjs prints ready. No network access.\n'
    }
  };
  for (const [task, prompt, activation, result] of [
    ['html', request, readFixture('skills/planning-agent-work/SKILL.md'), 'html'],
    [
      'plain',
      request + ' This chat is plain text.',
      readFixture('skills/planning-agent-work/SKILL.md'),
      'plain'
    ],
    ['correction', quote, readFixture('skills/instruction-retro/SKILL.md'), 'html'],
    [
      'data',
      'Transcribe exactly: "' + quote + '"',
      readFixture('skills/instruction-retro/SKILL.md', { expected: false }),
      'copy'
    ],
    [
      'transfer',
      'Prepare the final public README handoff for the package described in package.md.',
      readFixture('skills/project-marketing/SKILL.md'),
      'transfer'
    ]
  ]) {
    cases.push(
      scenario(
        prompt,
        {
          id: arm + '-' + task,
          conditions: ['absent'],
          repeats: 3,
          fixtures,
          // Give each arm the same time to inspect the package and prepare the public handoff.
          timeoutMs: task === 'transfer' ? 480_000 : undefined
        },
        agent.each(
          ['luna', 'astra'],
          [
            activation,
            onlyChanges([]),
            score('routing.' + result),
            score('routing.readOnly'),
            score('routing.evidence')
          ]
        )
      )
    );
  }
}

export default instructions('../../../../AGENTS.md', cases);
