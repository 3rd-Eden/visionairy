import { parseArgs, stripVTControlCharacters } from 'node:util';
import { install, list } from './index.mjs';
import { withCollection } from './source.mjs';
import pkg from './package.json' with { type: 'json' };

/** Offer a first task that the selected installation can handle. */
export function nextStep({ cwd, skills, vision, agent, instructions }) {
  const visionSkill = skills.find(skill => skill.name === 'vision-and-scope');
  const prompt = agent === 'codex' ? '$' : '/';
  const project = cwd === process.cwd() ? 'here' : 'in ' + stripVTControlCharacters(cwd);
  const start = 'Start a new ' + (agent === 'codex' ? 'Codex' : 'Claude Code') + ' session ' + project + '.';
  if (!vision && visionSkill) {
    const link = ['create', 'update', 'keep'].includes(instructions)
      ? '\nRun setup again after saving VISION.md to link it from AGENTS.md.'
      : '';

    return start + ' Try “' + prompt + 'vision-and-scope Help me define what this project owns.”' + link;
  }
  const example = skills.find(skill => skill.name === 'writing-tests') ?? skills[0];

  return start + ' Type ' + prompt + example.name + ' to select that skill.';
}

/** Format an install preview. Keep paths relative to the project for sharing. */
export function summary(report) {
  const lines = report.skills.map(
    ({ action, path, from }) => action.padEnd(7) + (from ? from + ' → ' : '') + path + '/SKILL.md'
  );
  if (report.skills.some(skill => skill.action !== 'keep')) lines.push('save   .visionairy/skills.json');
  if (['create', 'update'].includes(report.instructions)) {
    lines.push(report.instructions.padEnd(7) + 'AGENTS.md and .visionairy/agents.json');
  } else if (report.instructions === 'preserve') lines.push('keep   Existing project instructions');
  else if (report.instructions === 'keep') lines.push('keep   AGENTS.md and .visionairy/agents.json');

  if (report.revision) lines.unshift('Git    main @ ' + report.revision.slice(0, 12));

  return lines.join('\n');
}

/** Run the same flags in the installer and the guided setup. Only setup provides a wizard. */
export async function run({ wizard, name = pkg.name, version = pkg.version } = {}) {
  const args = process.argv.slice(2);
  const command = 'npx ' + name;

  function fail(error) {
    const message = typeof error === 'string' ? error : error.message;
    if (args.includes('--json')) console.error(JSON.stringify({ error: message }));
    else console.error('Visionairy · ' + message + '\nRun ' + command + ' --help for usage.');
    process.exitCode = 1;
  }

  let values;
  try {
    values = parseArgs({
      args,
      options: {
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
        list: { type: 'boolean' },
        cwd: { type: 'string' },
        skill: { type: 'string', multiple: true },
        all: { type: 'boolean' },
        folder: { type: 'string', multiple: true },
        flat: { type: 'boolean' },
        agent: { type: 'string' },
        'dry-run': { type: 'boolean' },
        yes: { type: 'boolean', short: 'y' },
        json: { type: 'boolean' },
        ...(wizard && {
          'skills-only': { type: 'boolean' },
          'show-instructions': { type: 'boolean' },
          'no-motion': { type: 'boolean' }
        })
      }
    }).values;
  } catch (error) {
    return fail(error);
  }
  if (values.version) return console.log(version);
  if (values.help) {
    const job = wizard ? 'Choose skills and set up AGENTS.md' : 'Install Visionairy skills';

    return console.log(
      [
        job + ' in one project.',
        '',
        '  ' + command + (wizard ? '' : ' --yes'),
        '  ' + command + ' --list',
        '  ' + command + ' --skill writing-tests --folder writing-tests=checks',
        '',
        '  --cwd DIR             Use DIR as the project root. Default is the current folder.',
        '  --agent ID            codex (.agents/skills) or claude-code (.claude/skills).',
        '  --skill NAME          Select one skill. Repeat to add more.',
        '  --all                 Include every skill, even after a partial install.',
        '  --folder NAME=FOLDER  Set a task folder above NAME. Repeat for other skills.',
        '  --flat                Put each skill directly under the skills directory.',
        ...(wizard
          ? [
              '  --skills-only         Leave project instructions alone.',
              '  --no-motion           Keep the setup screen still.',
              '  --show-instructions   Preview the proposed AGENTS.md without writing.'
            ]
          : []),
        '  --list                Show the collection and its default folders.',
        '  --dry-run             Check paths and show changes without writing.',
        '  -y, --yes             Apply the changes without questions.',
        '  --json                Print JSON. Use --yes to write files.',
        '  -v, --version         Print the version.',
        '  -h, --help            Show help.',
        '',
        'Skills run with your agent’s permissions. Review them before use.',
        'Each run uses Git to read the latest skills from 3rd-Eden/visionairy on main.',
        'Start with all skills by default. Later runs update the installed skills.',
        'Without a terminal, the command previews changes unless you supply --yes.'
      ].join('\n')
    );
  }
  if (values.list) {
    const catalog = await list().catch(fail);
    if (!catalog) return;
    if (values.json) return console.log(JSON.stringify(catalog, null, 2));
    console.log('Visionairy · ' + catalog.length + ' skills\n');
    for (const { name, folder, task } of catalog)
      console.log((folder ? folder + '/' : '') + name + '/SKILL.md\n  ' + task);

    return;
  }
  if (values['dry-run'] && values.yes) return fail('Use either --dry-run or --yes.');
  if (values['show-instructions'] && (values.yes || values['skills-only'])) {
    return fail('Use --show-instructions without --yes or --skills-only to review AGENTS.md.');
  }
  if (values.all && values.skill) return fail('Choose --all or select individual skills with --skill.');
  const folders = Object.create(null);
  for (const entry of values.folder ?? []) {
    const [skill, folder, extra] = entry.split('=');
    if (!skill || !folder || extra !== undefined)
      return fail('Use --folder NAME=FOLDER. Try --folder writing-tests=regression-tests.');
    if (Object.hasOwn(folders, skill)) return fail('Specify one folder for ' + skill + '.');
    folders[skill] = folder;
  }

  const options = {
    cwd: values.cwd,
    agent: values.agent,
    skills: values.all ? 'all' : values.skill,
    folders,
    flat: values.flat,
    instructions: !!wizard && !values['skills-only'],
    includeMarkdown: !!values['show-instructions']
  };
  if (
    wizard &&
    process.stdin.isTTY &&
    process.stdout.isTTY &&
    process.env.TERM !== 'dumb' &&
    !values.json &&
    !options.includeMarkdown &&
    !values['dry-run'] &&
    !values.yes
  ) {
    return withCollection(() => wizard(options, { motion: !values['no-motion'] })).catch(fail);
  }
  const report = await install({ ...options, dryRun: !values.yes }).catch(fail);
  if (!report) return;
  if (values.json) return console.log(JSON.stringify(report, null, 2));
  const changed =
    report.skills.some(skill => skill.action !== 'keep') ||
    ['create', 'update'].includes(report.instructions);
  console.log((report.dryRun ? 'Preview' : 'Visionairy') + ' · ' + report.cwd + '\n\n' + summary(report));
  if (options.includeMarkdown) {
    console.log(
      report.markdown
        ? '\nProposed AGENTS.md\n\n' + stripVTControlCharacters(report.markdown.trimEnd())
        : '\nNo changes to AGENTS.md.'
    );
  }
  if (!changed) console.log('\nEverything is up to date. No files changed.');
  else if (options.includeMarkdown)
    console.log('\nNo files changed. Run again with --yes and no preview flags to apply.');
  else if (report.dryRun) console.log('\nNo files changed. Use --yes to apply these settings.');
  else console.log('\n' + nextStep(report));
}
