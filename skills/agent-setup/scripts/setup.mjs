import { lstatSync } from 'node:fs';
import { checkScope, encode, inputsFor, render, safePath } from './renderer.mjs';
import { commit, statePath } from './maintenance.mjs';

try {
  const args = process.argv.slice(2);
  const mode = args.shift();
  let hostFile = null;
  if (args.length === 2 && args[0] === '--host-skills') hostFile = args[1];
  else if (args.length) throw Error('Use --plan or --apply [--host-skills project-relative.json]');
  if (!['--plan', '--apply'].includes(mode)) throw Error('Use --plan or --apply [--host-skills project-relative.json]');
  const root = process.cwd();
  checkScope(root);
  for (const name of ['AGENTS.md', statePath, 'AGENTS.md.evals.json', '.visionairy/agents.transaction.json']) {
    if (lstatSync(safePath(root, name), { throwIfNoEntry: false })) throw Error(name + ' exists. Use instruction-retro for review or maintain.mjs for a verified baseline.');
  }
  const record = render(inputsFor(root, hostFile, true));
  if (mode === '--apply' && record.generated) commit(root, [null, null, null], [record.generated, encode(record), null]);
  process.stdout.write(record.generated);
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
