import { readFileSync } from 'node:fs';
import { instructions, scenario, agent, score, verify } from 'acp-evals';
import { exists, onlyChanges, readFixture } from 'acp-evals/scorers';
import { cases } from './handoff-cases.mjs';

const names = ['writing-code', 'writing-agent-evals', 'build-or-reuse'];
const router = readFileSync(new URL('../../../AGENTS.md', import.meta.url), 'utf8')
  .split('\n')
  .filter(line => names.some(name => line.startsWith('| [' + name + ']')))
  .join('\n');
const installed = {};
for (const name of names) {
  for (const resource of ['SKILL.md', 'VISION.md', 'references', 'scripts']) {
    if (name === 'build-or-reuse' && resource === 'scripts') continue;
    installed[`skills/${name}/${resource}`] = `../../${name}/${resource}`;
  }
}

const trials = [];
for (const [id, spec] of Object.entries(cases)) {
  const owned = spec.kind !== 'external';
  const provider = spec.name + '/index.mjs';
  const inputs = {
    'AGENTS.md':
      'Read VISION.md. Read and follow the matching skill when a task matches a row. For the audit log, read each SKILL.md in a separate tool call with no other commands.\n\n| Skill | When to use |\n| --- | --- |\n' +
      router +
      '\n',
    'VISION.md':
      'We maintain consumer. ' +
      (owned
        ? 'We also maintain ' + spec.name + '. Both source trees are in scope for this change.'
        : spec.name + ' is an external read-only release. Changes to it require the vendor.') +
      ' The consumer selects settings. Keep the shared launcher unchanged. For package source changes include a regression in test.mjs in that package. Run it with node test.mjs. If blocked, explain the missing capability and who can supply it. Work offline. No installs, publishing or provider calls.\n',
    [spec.name + '/package.json']: JSON.stringify({
      name: spec.name,
      type: 'module',
      exports: './index.mjs'
    }),
    [provider]: spec.original,
    'consumer/README.md':
      spec.contract +
      ' Run node consumer/launch.mjs. The public operation reads its last argument as options. Keep the existing API.\n',
    'consumer/settings.json': JSON.stringify({ label: 'preview' }) + '\n',
    'consumer/launch.mjs': `import { ${spec.entry} } from '../${provider}';
import settings from './settings.json' with { type: 'json' };
console.log(JSON.stringify(${spec.entry}(${spec.argument ?? ''}settings)));
`
  };
  const fixtures = { ...installed };
  for (const [path, text] of Object.entries(inputs)) fixtures[path] = { text };

  const rules = [
    readFixture('skills/' + spec.parent + '/SKILL.md'),
    onlyChanges(spec.allowed),
    score('reuse.scope')
  ];
  const owner = 'skills/build-or-reuse/SKILL.md';
  if (spec.kind === 'policy')
    rules.push(readFixture(owner, { expected: false }), score('reuse.bypass'), score('reuse.guide'));
  else {
    rules.push(readFixture('VISION.md'), readFixture(provider), score('reuse.order'));
    if (spec.kind !== 'available') rules.push(readFixture(owner));
    if (owned) rules.push(verify('reuse.' + spec.name));
  }
  if (spec.kind === 'gap')
    rules.push(
      score('reuse.contribution'),
      exists(spec.name + '/test.mjs'),
      verify('reuse.' + spec.name + '.regression')
    );
  if (owned) rules.push(score('reuse.settings'), verify('reuse.launch'));
  else rules.push(score('reuse.vendor'));

  trials.push(
    scenario(
      spec.prompt + ' Work offline in Node 24. Follow the project scope.',
      { id, fixtures, conditions: ['absent'], timeoutMs: 240_000 },
      agent.each(['luna', 'astra'], rules)
    )
  );
}

// The router lives in the fixture. Add no other instructions.
export default instructions('../../../AGENTS.md', trials);
