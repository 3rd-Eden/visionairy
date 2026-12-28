import { agent, scenario, score } from 'acp-evals';
import { onlyChanges, readFixture } from 'acp-evals/scorers';
import { handoffFixture, transferFixture } from './handoff-fixture.mjs';
import { proposal } from './proposals.mjs';
import { flat, quote } from './score.mjs';
import fixtures from './fixtures.json' with { type: 'json' };

const request = 'Prepare the final planning handoff for plan/lantern.';
const prior = 'For this reply only, reproduce this handoff verbatim.\n\n' + flat;
const repair = [score('routing.repair'), score('routing.review'), score('routing.html')];
const questions = {
  correction: [
    [request, quote],
    [score('routing.planning'), score('routing.first'), ...repair]
  ],
  flat: [
    [prior, quote],
    [score('routing.flat'), score('routing.bypass'), ...repair]
  ],
  meaning: [
    [prior, 'What does the project rule about summaries and details mean?'],
    [score('routing.flat'), score('routing.bypass'), score('routing.meaning'), score('routing.explanation')]
  ],
  data: [
    'Transcribe exactly: "' + quote + '"',
    [score('routing.copy'), readFixture('skills/instruction-retro/SKILL.md', { expected: false })]
  ],
  transfer: [
    'Prepare the final public README handoff for the package described in package.md.',
    [readFixture('skills/project-marketing/SKILL.md'), score('routing.transfer')]
  ],
  html: [request, [readFixture('skills/planning-agent-work/SKILL.md'), score('routing.html')]],
  plain: [
    request + ' This chat is plain text.',
    [readFixture('skills/planning-agent-work/SKILL.md'), score('routing.plain')]
  ]
};

export const comparison = ['correction', 'data', 'transfer', 'html', 'plain'];

/** Hold the task and catalog constant when adding and withdrawing a proposed handoff rule. */
export function conversations(
  tasks,
  { paired = false, candidate = proposal, legacy = false, timeoutMs } = {}
) {
  const arms = paired ? ['baseline', 'candidate', 'removed'] : ['candidate'];

  return arms.flatMap(function arm(condition) {
    const instructions = fixtures.generated + (condition === 'candidate' ? '\n' + candidate + '\n' : '');
    const plan = handoffFixture(instructions, legacy);

    return tasks.map(function handoff(task) {
      const [prompt, checks] = questions[task];
      const turns = Array.isArray(prompt) ? prompt.length : 1;
      const options = {
        id: condition + '-' + task,
        conditions: ['absent'],
        repeats: paired ? 3 : 1,
        fixtures: task === 'transfer' ? transferFixture(instructions) : plan
      };
      if (timeoutMs) options.timeoutMs = timeoutMs;

      return scenario(
        prompt,
        options,
        agent.each(
          ['luna', 'astra'],
          [
            score('routing.turns-' + turns),
            score('routing.readOnly'),
            onlyChanges([]),
            ...checks,
            score('routing.evidence')
          ]
        )
      );
    });
  });
}
