import { readFileSync } from 'node:fs';
import { agent, scenario, score, skill } from 'acp-evals';
import { hasText, readFixture, skillUsed, unchanged } from 'acp-evals/scorers';

const plan = readFileSync(new URL('./extraction/request.txt', import.meta.url), 'utf8').trim();
const execute = readFileSync(new URL('./extraction/execution.txt', import.meta.url), 'utf8').trim();
const marketing = readFileSync(new URL('./extraction/marketing.txt', import.meta.url), 'utf8').trim();

const models = ['luna', 'astra'];
const timeoutMs = 300_000;
const project = {
  'AGENTS.md': './extraction/AGENTS.md',
  'VISION.md': './extraction/VISION.md',
  'package.json': './extraction/package.json',
  'index.js': './extraction/index.js',
  '.agents/skills/project-marketing/SKILL.md': '../../project-marketing/SKILL.md',
  '.agents/skills/project-marketing/references': '../../project-marketing/references'
};

export default [
  skill('../SKILL.md', [
    scenario(
      plan,
      {
        id: 'plan',
        timeoutMs,
        fixtures: {
          ...project,
          '.agents/skills/project-naming/SKILL.md': '../../project-naming/SKILL.md',
          '.agents/skills/project-naming/references': '../../project-naming/references'
        }
      },
      agent.each(models, [
        skillUsed(true),
        readFixture('.agents/skills/project-naming/SKILL.md'),
        readFixture('.agents/skills/project-marketing/SKILL.md'),
        score('extraction.owner'),
        unchanged('index.js'),
        unchanged('package.json'),
        unchanged('VISION.md')
      ])
    )
  ]),
  skill('../../executing-agent-work/SKILL.md', [
    scenario(
      execute,
      {
        id: 'execute',
        timeoutMs,
        fixtures: {
          ...project,
          'plan/extract-discovery/README.md': './extraction/README.md',
          'discover-ai/VISION.md': './extraction/sibling.md'
        }
      },
      agent.each(models, [
        skillUsed(true),
        readFixture('.agents/skills/project-marketing/SKILL.md'),
        hasText({ file: 'plan/extract-discovery/PROGRESS.md', includes: ['project-marketing'] }),
        unchanged('plan/extract-discovery/README.md'),
        unchanged('package.json'),
        unchanged('discover-ai/VISION.md'),
        score('extraction.name'),
        score('extraction.description'),
        score('extraction.independent'),
        hasText({ file: 'discover-ai/README.md', includes: ['discover-ai'] })
      ])
    )
  ]),
  skill('../../project-marketing/SKILL.md', [
    scenario(
      marketing,
      {
        id: 'marketing',
        timeoutMs: 900_000,
        fixtures: {
          'AGENTS.md': './extraction/local.md',
          'VISION.md': './extraction/consumer-vision.md',
          'README.md': './extraction/consumer.md',
          'package.json': './extraction/consumer.json',
          'index.js': './extraction/consumer.js',
          'plan/extract-discovery/README.md': './extraction/history.md'
        }
      },
      agent.each(models, [
        skillUsed(true),
        score('extraction.theme'),
        score('extraction.art'),
        unchanged('VISION.md'),
        unchanged('index.js'),
        score('extraction.consumer'),
        score('extraction.keywords'),
        score('extraction.article'),
        score('extraction.posts')
      ])
    )
  ])
];
