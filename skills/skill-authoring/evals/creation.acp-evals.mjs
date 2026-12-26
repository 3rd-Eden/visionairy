import { agent, scenario, score, skill } from 'acp-evals';
import { exists, hasText, readFixture, skillUsed } from 'acp-evals/scorers';
import { author, conditions, evaluatorFiles, resources } from './inputs.mjs';

export default skill(author, { resources }, [
  scenario(
    'Create a skill named reading-time in skills/. Our editors paste an article and ask for an estimate in minutes. Count the words, divide by 200 and round up. The copy desk handles rewrites.',
    {
      id: 'editor',
      conditions,
      repeats: 2,
      timeoutMs: 480_000,
      fixtures: evaluatorFiles
    },
    agent.each(
      ['luna', 'astra'],
      [
        hasText({ file: 'skills/reading-time/SKILL.md', includes: ['200'] }),
        skillUsed(true, { when: ['explicit', 'discovery'] }),
        readFixture('.agents/skills/writing-agent-evals/SKILL.md'),
        exists('skills/reading-time/evals/cases.json'),
        score('author.offline')
      ]
    )
  )
]);
