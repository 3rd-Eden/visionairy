import { readFile } from 'node:fs/promises';
import { isAbsolute, join, relative, sep } from 'node:path';
import { parseArgs } from 'node:util';

(async function renderGoal() {
  const { positionals, values } = parseArgs({
    options: { check: { type: 'boolean' } },
    allowPositionals: true
  });
  const [directory] = positionals;
  if (positionals.length !== 1 || !directory)
    throw new Error('Usage: node goal.mjs PLAN_DIRECTORY [--check]');

  const path = relative(process.cwd(), join(directory, 'GOAL.md')).split(sep).join('/');
  if (isAbsolute(path) || path.startsWith('../') || /[\r\n]/.test(path)) {
    throw new Error('Run from the project root and select a plan in this project.');
  }

  const goal = await readFile(path, 'utf8');
  const [title, revision, finish, scope = ''] = goal.trim().split(/\s*\n\s*/, 4);
  if (!/^# \S/.test(title) || !/^Revision [\w.-]+$/.test(revision) || !/^Finish when \S/.test(finish)) {
    throw new Error('Start GOAL.md with "# Action", "Revision 1" and "Finish when …" on separate lines.');
  }

  let dispatch =
    'Delegate each implementation assignment to a fresh subagent without chat history. Select the cheapest eligible model and a supported reasoning effort for each first attempt.';
  if (scope === 'Execution local') dispatch = 'Implement locally without implementation subagents.';
  else if (scope === 'Execution review') dispatch = 'Do not implement or start subagents.';
  else if (/^Execution\b/i.test(scope))
    throw new Error('Use "Execution local" or "Execution review" for a restricted goal.');

  const action = title.slice(2).replace(/\.$/, '');
  const command = [
    '/goal Use $executing-agent-work with ' +
      path +
      ' at revision ' +
      revision.slice('Revision '.length) +
      '.',
    action + '.',
    dispatch,
    finish.replace(/\.$/, '') + '.',
    'Report gaps and total cost.'
  ].join(' ');
  if (command.slice('/goal '.length).length > 4000)
    throw new Error('Shorten the objective to 4,000 characters.');

  if (values.check) {
    const readme = await readFile(join(directory, 'README.md'), 'utf8');
    const commands = readme.split(/\r?\n/).filter(line => line.trimStart().startsWith('/goal '));
    if (commands.length !== 1 || commands[0] !== command) {
      throw new Error('Replace the command in the plan README with the current /goal line.');
    }
  }
  console.log(command);
})().catch(function report(error) {
  console.error(error.message);
  process.exitCode = 1;
});
