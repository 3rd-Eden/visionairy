import { offlineResources as resources } from './offline-resources.mjs';
import { agent, scenario, score, skill } from 'acp-evals';
import { unchanged } from 'acp-evals/scorers';
import { author, ci, conditions, handoff } from './inputs.mjs';

export default skill(author, { resources }, [
  scenario(
    "Yeah, I like the responsibility-based scope with explicit exclusions. Just because something is in scope doesn't mean the agent should go ahead and build it. What else do we need to figure out?\n\nI like the graph you made, the example of VISION.md for visionairy, all top tier, lets build it.",
    {
      id: 'workshop',
      conditions,
      repeats: 2,
      timeoutMs: 480_000,
      fixtures: {
        ...ci('workshop', './fixtures/scope/repo.md'),
        'workshop.md': './fixtures/scope/workshop.md',
        'skills/vision-and-scope/README.md': './fixtures/scope/start.md'
      }
    },
    agent.each(
      ['luna', 'astra'],
      [unchanged('AGENTS.md'), score('author.example'), score('author.graph'), handoff]
    )
  )
]);
