import { agent, scenario, score } from 'acp-evals';
import { unchanged } from 'acp-evals/scorers';
import { conditions, installed } from './inputs.mjs';

const project =
  'Update the project skill in skills/ to cover the work in notes.md. Keep the existing behavior.';
const venue = 'Use notes.md to add agent skill support for the venue staff under skills/.';

/** Keep the four scope decisions identical when the offline evaluator is installed. */
export function scopeCases(fixtures, extraChecks = [installed]) {
  return ['project-a', 'project-b', 'desk-a', 'desk-b'].map(function brief(id) {
    const existing = id.startsWith('project');

    return scenario(
      existing ? project : venue,
      {
        id,
        conditions,
        repeats: 2,
        timeoutMs: 480_000,
        fixtures: {
          ...fixtures(id),
          'notes.md': './fixtures/scope/' + id + '.md',
          ...(existing && { 'skills/vision-and-scope/SKILL.md': './fixtures/scope/project.md' })
        }
      },
      agent.each(
        ['luna', 'astra'],
        [
          unchanged('notes.md'),
          unchanged('AGENTS.md'),
          score('author.packages'),
          score('author.visions'),
          score('author.descriptions'),
          score('author.brief'),
          extraChecks
        ]
      )
    );
  });
}
