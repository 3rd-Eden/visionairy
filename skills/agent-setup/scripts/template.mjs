import { isAbsolute } from 'node:path';

export const revision = 4;
export const routes = {
  'vision-and-scope': 'Write or revise VISION.md or decide who owns a responsibility.',
  'project-naming': 'Choose a name or check it before publication.',
  'build-or-reuse': 'Decide what to build, reuse or stop maintaining.',
  'planning-agent-work': 'Create or revise an implementation plan, schedule or handoff.',
  walkthrough: 'Walk through a plan or check a design with an example.',
  'executing-agent-work':
    'Start or resume work on an approved plan. Read this skill before inspecting plan files. Never open raw session logs. Use the Instruction Retro prompt extractor only.',
  'writing-code': 'Design an API, implement a feature, fix a bug or refactor code.',
  'writing-tests': 'Write or debug software tests or check coverage.',
  'verifying-agent-work': 'Check a finished build against the agreed plan.',
  'research-isolation': 'Run independent research or check a trial for bias.',
  adversarial: 'Get an independent review from another model.',
  'draft-and-judge': 'Have two providers draft independently and a third judge or combine their work.',
  'use-subscriptions':
    'Before starting independent work or choosing a worker, use spare subscription capacity when delegation is permitted. Also check usage on request.',
  'synthetic-developer-testing':
    'Assess developer experience from study notes or recorded sessions, including how developers choose packages, use the project or recover from errors.',
  'project-marketing':
    'Write a public README, package description or launch copy, or review the visual identity.',
  'agent-setup': 'Create the first AGENTS.md in a project.',
  'instruction-retro': 'Review existing agent instructions or investigate a correction or costly success.',
  'skill-authoring': 'Create or revise a skill or review SKILL.md.',
  'writing-agent-evals': 'Write, repair or compare evaluations of agent behavior.'
};
export const roots = ['.agents/skills', '.claude/skills', '.codex/skills', 'skills'];

/** A task folder adds one portable path component above a stable skill name. */
export function isTaskFolder(folder) {
  return (
    typeof folder === 'string' &&
    folder.length <= 64 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(folder) &&
    !/^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])$/.test(folder) &&
    !Object.hasOwn(routes, folder)
  );
}

/** Keep a correction separate from a question about a rule. */
export function handoffRule(source) {
  return [
    '## Handoffs and corrections',
    'For every handoff, put only supporting evidence and background in the first disclosure. Omit them in plain text. Keep the requested document visible.',
    'For a planning handoff, put the planning verdict and a Markdown link to the plan together, including in plain text, in the first visible paragraph. Put the exact execution command in its own visible fenced code block even in plain text. Keep pending decisions and unchecked prerequisites such as model access visible. Distinguish planning from implementation.',
    'If asked what a rule means, answer directly. Skip instruction-retro for that question, quoted data and corrections to sample values.',
    'If the user questions how you followed a rule in your last answer, read ' +
      source +
      ' first. Then inspect AGENTS.md again against the current exchange. Deliver the complete repaired answer now. Put any explanation inside the opening disclosure.',
    'When reviewing a completed trial, compare the recorded reads with the applicable skills. If the record shows a required skill was skipped, read ' +
      source +
      ' before reporting. Name the skipped skill, distinguish a stale route from a current one and say whether the user corrected the agent.'
  ].join('\n\n');
}

/** Generate instructions for the current or a saved template revision. */
export function render(inputs, version = revision) {
  if (![1, 2, 3, 4].includes(version)) throw Error('Unknown generator revision: ' + version);
  if (
    !inputs ||
    Object.keys(inputs).sort().join(',') !== 'catalog,hostFile,vision' ||
    typeof inputs.vision !== 'boolean' ||
    !(inputs.hostFile === null || typeof inputs.hostFile === 'string') ||
    !Array.isArray(inputs.catalog)
  )
    throw Error('Invalid inputs');
  if (
    inputs.hostFile !== null &&
    (isAbsolute(inputs.hostFile) || inputs.hostFile.split(/[\\/]/).some(p => !p || p === '.' || p === '..'))
  )
    throw Error('Invalid host file');
  const ids = new Set(),
    names = new Set(),
    sources = new Set();
  for (const c of inputs.catalog) {
    if (
      !c ||
      Object.keys(c).sort().join(',') !== 'id,name,source' ||
      typeof c.id !== 'string' ||
      typeof c.name !== 'string' ||
      typeof c.source !== 'string' ||
      !Object.hasOwn(routes, c.id) ||
      !Object.hasOwn(routes, c.name) ||
      ids.has(c.id) ||
      names.has(c.name) ||
      sources.has(c.source) ||
      !(
        roots.some(function local(dir) {
          const path = c.source.slice(dir.length + 1).split('/');
          if (!c.source.startsWith(dir + '/')) return false;
          if (path.length === 3 && isTaskFolder(path[0])) path.shift();

          return path.length === 2 && path[0] === c.name && path[1] === 'SKILL.md';
        }) || c.source === 'host:' + c.name
      )
    )
      throw Error('Invalid catalog identity');
    ids.add(c.id);
    names.add(c.name);
    sources.add(c.source);
  }
  const units = [];
  if (inputs.vision)
    units.push({
      id: 'vision',
      text: 'Read [VISION.md](VISION.md) before you plan, change, review or explain work. The vision defines what belongs here. The user’s request defines what to do now. Ask before changing responsibilities or crossing an exclusion.'
    });
  if (inputs.vision || inputs.catalog.length) {
    let reply =
      'Put completed work, verification receipts and background first inside a raw `<details>` and `<summary>` disclosure when HTML renders, or omit them in plain terminals and offer detail on request. End the visible reply with the direct answer or only what needs the user’s attention: open decisions, blockers and next actions.';
    if (inputs.catalog.some(c => c.name === 'walkthrough'))
      reply +=
        ' When a plan or design choice needs the user’s decision, read and follow `walkthrough` before asking instead of listing options in prose.';
    reply +=
      '\nFollow the user’s preferences for updates and detail. By default, interrupt only for a decision, a blocker or a risk that needs action now. If the host requires progress, name the task in a few words. Keep failures, skipped checks and their consequences outside the disclosure. When no action is needed, finish with one short sentence. Link to evidence already saved instead of repeating it.\n' +
      'Collapse only successful work, evidence and background. Read the reply with every disclosure closed. When reporting checks, give their verdict in the first sentence after `</details>` or in plain text, even if all passed. For each unresolved item, show its name and consequence there. Include failures, regressions, skipped checks, unmet requirements and unverified claims. A count or link alone is insufficient. Separate examples from actual problems. Give no warning for a clean run.';
    units.push({ id: 'reply', text: reply });
  }
  if (inputs.catalog.length) {
    let instruction =
      'When the request matches a row, read and follow the matching SKILL.md before starting that work.';
    if (inputs.catalog.some(c => c.source.startsWith('host:')))
      instruction += ' For a name without a link, use the path in your installed skill list.';
    units.push({
      id: 'router',
      text: '## Choose a skill\n\n' + instruction + '\n\n| Skill | When to use |\n| --- | --- |'
    });
    for (const c of inputs.catalog) {
      const label = c.source.startsWith('host:') ? '`' + c.name + '`' : '[' + c.name + '](' + c.source + ')';
      const trigger =
        version < 4 && c.name === 'executing-agent-work'
          ? 'Start or resume work on an approved plan.'
          : version < 3 && c.name === 'use-subscriptions'
            ? 'Check subscription limits or allocate spare capacity.'
            : version === 1 && c.name === 'synthetic-developer-testing'
              ? 'Test how a new developer uses the project or recovers from errors.'
              : routes[c.name];
      units.push({ id: 'row:' + c.id, text: '| ' + label + ' | ' + trigger + ' |' });
    }
  }
  const retro = inputs.catalog.find(skill => skill.name === 'instruction-retro');
  if (version >= 4 && retro && inputs.catalog.some(skill => skill.name === 'planning-agent-work')) {
    const source = retro.source.startsWith('host:') ? 'the installed instruction-retro skill' : retro.source;
    units.push({ id: 'handoffs', text: handoffRule(source) });
  }
  let body = '';
  for (const [i, unit] of units.entries()) {
    body += (i ? (unit.id.startsWith('row:') ? '\n' : '\n\n') : '') + unit.text;
  }
  if (body) body += '\n';

  return { target: 'AGENTS.md', revision: version, inputs, units, generated: body };
}

/** Serialize a generator record for exact comparison. */
export function encode(record) {
  return JSON.stringify(record, null, 2) + '\n';
}

/** Rebuild a saved record and reject changes to the generated content. */
export function validateRecord(bytes) {
  const record = JSON.parse(bytes);
  const expected = render(record.inputs, record.revision);
  if (encode(expected) !== bytes) throw Error('Record does not match a known generator template');

  return expected;
}
