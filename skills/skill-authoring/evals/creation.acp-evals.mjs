import { agent, scenario, skill } from 'acp-evals';
import { hasText, unchanged } from 'acp-evals/scorers';
import { author, ci, conditions, handoff } from './inputs.mjs';
import { offlineResources as resources } from './offline-resources.mjs';

export default skill(author, { resources }, [
  scenario(
    'Create a skill named reading-time in skills/. Our editors paste an article and ask for an estimate in minutes. Count the words, divide by 200 and round up. The copy desk handles rewrites.',
    {
      id: 'editor',
      conditions,
      repeats: 2,
      timeoutMs: 480_000,
      fixtures: ci('editor')
    },
    agent.each(
      ['luna', 'astra'],
      [hasText({ file: 'skills/reading-time/SKILL.md', includes: ['200'] }), unchanged('AGENTS.md'), handoff]
    )
  )
]);
