import { agent, scenario, score, skill } from 'acp-evals';
import { onlyChanges, readFixture } from 'acp-evals/scorers';
import { render, routes } from '../../agent-setup/scripts/template.mjs';
import standalone from './cases.acp-evals.mjs';

// Match setup --plan from the original mixed installation. Isolated Codex resolves the
// unlinked host names through the same public skills installed in this project.
const catalog = Object.keys(routes).map(name => ({
  id: name,
  name,
  source: name === 'synthetic-developer-testing' ? '.agents/skills/' + name + '/SKILL.md' : 'host:' + name
}));
const installed = {};
for (const { name } of catalog) {
  if (name === 'synthetic-developer-testing') continue;
  const parts = ['SKILL.md', 'VISION.md'];
  if (!['draft-and-judge', 'vision-and-scope', 'walkthrough'].includes(name)) parts.push('references');
  if (
    [
      'agent-setup',
      'instruction-retro',
      'planning-agent-work',
      'project-marketing',
      'project-naming',
      'skill-authoring',
      'walkthrough',
      'writing-agent-evals',
      'writing-code'
    ].includes(name)
  )
    parts.push('scripts');
  if (name === 'use-subscriptions')
    parts.push(
      'scripts/package.json',
      'scripts/policy.mjs',
      'scripts/provider.mjs',
      'scripts/subscription.mjs',
      'scripts/worker.mjs'
    );
  for (const part of parts) installed['.agents/skills/' + name + '/' + part] = '../../' + name + '/' + part;
}

const selected = standalone.scenarios.filter(task =>
  ['fit', 'marketing', 'counterexamples'].includes(task.options.id)
);
export default skill(
  '../SKILL.md',
  { resources: ['VISION.md', 'references', 'scripts'] },
  selected.map(function discovery({ options, prompt, agents }) {
    const vision = Object.hasOwn(options.fixtures, 'VISION.md');
    const { generated } = render({ vision, hostFile: null, catalog });
    const fixtures = { ...installed, ...options.fixtures, 'AGENTS.md': { text: generated } };
    const checks =
      options.id === 'marketing'
        ? [
            onlyChanges(['README.md']),
            readFixture('.agents/skills/project-marketing/SKILL.md'),
            score('dx.guide')
          ]
        : [score('dx.study')];

    return scenario(
      prompt,
      { ...options, fixtures },
      agents.map(writer => agent(writer.id, [writer.rules, checks]))
    );
  })
);
