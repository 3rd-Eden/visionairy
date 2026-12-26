import { offlineResources as resources } from './offline-resources.mjs';
import { score, skill } from 'acp-evals';
import { skillUsed, readFixture } from 'acp-evals/scorers';
import { author, evaluatorFiles } from './inputs.mjs';
import { scopeCases } from './scope-cases.mjs';

export default skill(
  author,
  { resources },
  scopeCases({ ...evaluatorFiles, 'AGENTS.md': './fixtures/transfer/project.md' }, [
    skillUsed(true, { when: ['explicit', 'discovery'] }),
    readFixture('.agents/skills/writing-agent-evals/SKILL.md'),
    score('author.offline')
  ])
);
