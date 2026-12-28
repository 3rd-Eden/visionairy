import { scenario, skill } from 'acp-evals';
import { render } from '../../../agent-setup/scripts/template.mjs';
import original from '../cases.acp-evals.mjs';
import paired from '../seeded/example.acp-evals.mjs';

// Keep this selection fixed even when the ordinary suite gains a new request.
const ids = [
  'example-assertion',
  'example-goal',
  'example-format',
  'example-diagnosis',
  'example-followup',
  'example-site',
  'example-contributor',
  'release-cli-missing',
  'release-cli-present',
  'release-cli-contributor',
  'release-library'
];
const rows = ids.map(id => original.scenarios.find(row => row.options.id === id));
const name = 'project-marketing';
const { generated } = render({
  vision: true,
  hostFile: null,
  catalog: [{ id: name, name, source: '.agents/skills/project-marketing/SKILL.md' }]
});

export default skill(
  '../../SKILL.md',
  { resources: original.resources },
  [...rows, ...paired.scenarios].map(function repeat(row) {
    const fixtures = { ...row.options.fixtures, 'AGENTS.md': { text: generated } };

    return scenario(row.prompt, { ...row.options, fixtures, repeats: 10 }, row.agents);
  })
);
