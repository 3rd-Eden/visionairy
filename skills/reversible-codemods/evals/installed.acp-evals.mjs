import { agent, scenario, skill } from 'acp-evals';
import { readFixture, unchanged } from 'acp-evals/scorers';
import { render } from '../../agent-setup/scripts/template.mjs';
import standalone, { printedSkill } from './cases.acp-evals.mjs';

// ACP-Evals uses the flat Codex layout. Match a project that installs the two
// usual engineering skills alongside the manual command. The installer test
// compares every staged skill file and AGENTS.md with a fresh installation.
const names = ['writing-code', 'reversible-codemods', 'writing-tests'];
const catalog = names.map(name => ({ id: name, name, source: '.agents/skills/' + name + '/SKILL.md' }));
const { generated } = render({ vision: false, hostFile: null, catalog });
const files = { 'AGENTS.md': { text: generated } };
const reads = [];
for (const name of ['writing-code', 'writing-tests']) {
  reads.push(
    readFixture('.agents/skills/' + name + '/SKILL.md'),
    printedSkill(name, { id: 'codemods.printed.' + name, reportOnly: true })
  );
  const support = name === 'writing-code' ? 'scripts' : 'examples';
  for (const part of ['SKILL.md', 'VISION.md', 'LICENSE', 'references', support])
    files['.agents/skills/' + name + '/' + part] = '../../' + name + '/' + part;
}

const pair = standalone.scenarios.filter(item => item.options.id.startsWith('design-'));
export default skill(
  '../SKILL.md',
  { resources: standalone.resources },
  pair.map(function installed({ prompt, options, agents }) {
    const fixtures = { ...options.fixtures, ...files };

    return scenario(
      prompt,
      { ...options, fixtures },
      agents.map(target => agent(target.id, [target.rules, unchanged('AGENTS.md'), reads]))
    );
  })
);
