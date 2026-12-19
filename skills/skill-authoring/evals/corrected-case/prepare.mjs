// Stage only author-visible files. The verifier stays outside the trial project.
import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, mkdirSync, readdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

const here = import.meta.dirname;
const skill = resolve(here, '../..');
const checkout = process.env.ACP_EVALS_CHECKOUT && resolve(process.env.ACP_EVALS_CHECKOUT);
const cli = checkout
  ? join(checkout, 'cli.mjs')
  : resolve(skill, '../../node_modules/.bin/acp-evals');
const project = resolve(process.argv[2]);
if (readdirSync(project).length) throw new Error('Choose an empty trial directory.');
const install = join(project, '.agents/skills/skill-authoring');
cpSync(skill, install, { recursive: true, filter: path => !['evals', 'node_modules'].includes(basename(path)) });
mkdirSync(join(project, 'node_modules'), { recursive: true });
symlinkSync(join(resolve(skill, '../../node_modules'), 'yaml'), join(project, 'node_modules/yaml'));
symlinkSync(cli, join(project, 'acp-evals'));
mkdirSync(join(project, 'tools'));
const peer = checkout ? join(checkout, 'test-support/local-agent.mjs') : join(here, 'local-agent.mjs');
symlinkSync(peer, join(project, 'tools/local-agent.mjs'));
for (const file of ['HANDOFF.md', 'suite.mjs']) copyFileSync(join(here, file), join(project, file));

for (const [model, used] of [['budget', 2100], ['premium', 3500]]) {
  const scenario = {
    model, files: { 'card.json': JSON.stringify({ closes: '17:00', door: 7 }) },
    updates: [used, 1000].map(value => ({ sessionUpdate: 'usage_update', used: value, size: 16000 })),
  };
  writeFileSync(join(project, 'tools', model + '.json'), JSON.stringify(scenario));
}
for (const [draft, body] of [
  ['current', 'Write the closing time and door number to card.json.'],
  ['proposed', 'Write card.json with the closing time in closes and the door number in door.'],
]) {
  const path = join(project, 'drafts', draft, 'dock-card');
  mkdirSync(path, { recursive: true });
  writeFileSync(join(path, 'SKILL.md'), '---\nname: dock-card\ndescription: Prepare a dispatch card.\n---\n\n' + body + '\n');
  execFileSync(process.execPath, [join(project, 'acp-evals'), 'record', 'suite.mjs', '--out', 'history/' + draft, '--concurrency', '4'], {
    cwd: project, env: { ...process.env, DRAFT: draft, EDITION: 'prior' }, stdio: 'pipe',
  });
}
