import { lstatSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// A names-only host cannot supply these distinctions. Keep the table in request language.
const routes = {
  'vision-and-scope': 'Write or revise VISION.md or decide who owns a responsibility.',
  'project-naming': 'Choose a name or check it before publication.',
  'build-or-reuse': 'Decide what to build, reuse or stop maintaining.',
  'planning-agent-work': 'Create or revise an implementation plan, schedule or handoff.',
  walkthrough: 'Walk through a plan or check a design with an example.',
  'executing-agent-work': 'Start or resume work on an approved plan.',
  'writing-code': 'Design an API, implement a feature, fix a bug or refactor code.',
  'writing-tests': 'Write or debug software tests or check coverage.',
  'verifying-agent-work': 'Check a finished build against the agreed plan.',
  'research-isolation': 'Run independent research or check a trial for bias.',
  adversarial: 'Get an independent review from another model.',
  'draft-and-judge': 'Have two providers draft independently and a third judge or combine their work.',
  'use-subscriptions': 'Before starting independent work or choosing a worker, use spare subscription capacity when delegation is permitted. Also check usage on request.',
  'synthetic-developer-testing': 'Assess developer experience from study notes or recorded sessions, including how developers choose packages, use the project or recover from errors.',
  'project-marketing': 'Write a public README, package description or launch copy, or review the visual identity.',
  'agent-setup': 'Create the first AGENTS.md in a project.',
  'instruction-retro': 'Review existing agent instructions or investigate a correction or costly success.',
  'skill-authoring': 'Create or revise a skill or review SKILL.md.',
  'writing-agent-evals': 'Write, repair or compare evaluations of agent behavior.'
};
const [mode, ...rest] = process.argv.slice(2);
if (!['--plan', '--apply'].includes(mode) || rest.length) throw Error('Use --plan or --apply from the target root.');
for (const name of ['AGENTS.md', 'AGENTS.override.md', 'AGENTS.md.evals.json']) {
  if (lstatSync(name, { throwIfNoEntry: false })) throw Error(name + ' exists. Use instruction-retro for review.');
}

const blocks = [];
if (statSync('VISION.md', { throwIfNoEntry: false })?.isFile()) {
  blocks.push('Read [VISION.md](VISION.md) before you plan, change, review or explain work. The vision defines what belongs here. The user’s request defines what to do now. Ask before changing responsibilities or crossing an exclusion.');
}

const installed = [fileURLToPath(new URL('../../', import.meta.url)), join(homedir(), '.agents/skills')];
const rows = [];
let catalog = false;
let walkthrough = false;
for (const [name, trigger] of Object.entries(routes)) {
  const local = ['.agents/skills', '.claude/skills', '.codex/skills', 'skills']
    .map(root => root + '/' + name + '/SKILL.md').find(matches);
  if (!local && !installed.some(root => matches(join(root, name, 'SKILL.md')))) continue;
  if (!local) catalog = true;
  if (name === 'walkthrough') walkthrough = true;
  const label = local ? '[' + name + '](' + local + ')' : '`' + name + '`';
  rows.push('| ' + label + ' | ' + trigger + ' |');

  function matches(file) {
    try {
      if (!statSync(file, { throwIfNoEntry: false })?.isFile()) return false;
      const header = readFileSync(file, 'utf8').split(/^---\s*$/m, 2);

      return header[0] === '' && header[1]?.match(/^name:\s*["']?([\w-]+)["']?\s*$/m)?.[1] === name;
    } catch (error) {
      if (!['EACCES', 'EPERM', 'ENOTDIR'].includes(error.code)) throw error;

      return false;
    }
  }
}
if (blocks.length || rows.length) {
  let reply = 'Put completed work, verification receipts and background first inside a raw `<details>` and `<summary>` disclosure when HTML renders, or omit them in plain terminals and offer detail on request. End the visible reply with the direct answer or only what needs the user’s attention: open decisions, blockers and next actions.';
  if (walkthrough) {
    reply += ' When a plan or design choice needs the user’s decision, read and follow `walkthrough` before asking instead of listing options in prose.';
  }
  blocks.push(reply + '\n' +
    'Follow the user’s preferences for updates and detail. By default, interrupt only for a decision, a blocker or a risk that needs action now. If the host requires progress, name the task in a few words. Keep failures, skipped checks and their consequences outside the disclosure. When no action is needed, finish with one short sentence. Link to evidence already saved instead of repeating it.\n' +
    'Collapse only successful work, evidence and background. Read the reply with every disclosure closed. When reporting checks, give their verdict in the first sentence after `</details>` or in plain text, even if all passed. For each unresolved item, show its name and consequence there. Include failures, regressions, skipped checks, unmet requirements and unverified claims. A count or link alone is insufficient. Separate examples from actual problems. Give no warning for a clean run.');
}
if (rows.length) {
  blocks.push('## Choose a skill');
  let instruction = 'When the request matches a row, read and follow the matching SKILL.md before starting that work.';
  if (catalog) instruction += ' For a name without a link, use the path in your installed skill list.';
  blocks.push(instruction);
  blocks.push(['| Skill | When to use |', '| --- | --- |', ...rows].join('\n'));
}

if (blocks.length) {
  const body = blocks.join('\n\n') + '\n';
  if (mode === '--apply') writeFileSync('AGENTS.md', body, { flag: 'wx' });
  process.stdout.write(body);
}
