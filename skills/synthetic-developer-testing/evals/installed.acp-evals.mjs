import { agent, scenario, score, skill } from 'acp-evals';
import { hasText, onlyChanges, readFixture, skillUsed } from 'acp-evals/scorers';
import { render, routes } from '../../agent-setup/scripts/template.mjs';
import { requests } from '../../writing-agent-evals/scripts/requests.mjs';
import cases from './cases.json' with { type: 'json' };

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

const selected = requests(cases).filter(task => ['fit', 'marketing', 'counterexamples'].includes(task.id));
export default skill(
  '../SKILL.md',
  { resources: ['VISION.md', 'references', 'scripts'] },
  selected.map(function discovery(task) {
    const { id, prompt, activate, output, includes } = task;
    const vision = Object.hasOwn(task.files, 'VISION.md');
    const { generated } = render({ vision, hostFile: null, catalog });
    const fixtures = { ...installed, ...task.fixtures, 'AGENTS.md': { text: generated } };
    const rules = [
      skillUsed(activate),
      hasText({ file: output, includes, ignoreCase: true }),
      onlyChanges(output ? [output] : [])
    ];
    if (id === 'marketing') {
      rules.push(readFixture('.agents/skills/project-marketing/SKILL.md'), score('dx.guide'));
    } else rules.push(score('dx.study'));

    return scenario(prompt, { id, fixtures }, agent.each(['luna', 'astra'], rules));
  })
);
