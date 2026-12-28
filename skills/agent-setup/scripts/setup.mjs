import { commit, firstSetup } from './maintenance.mjs';

try {
  const [mode, ...args] = process.argv.slice(2);
  if (
    !['--plan', '--apply'].includes(mode) ||
    (args.length && (args.length !== 2 || args[0] !== '--host-skills'))
  ) {
    throw Error('Use --plan or --apply [--host-skills project-relative.json]');
  }

  const root = process.cwd();
  const { before, after } = firstSetup(root, { hostFile: args[1] });
  if (mode === '--apply' && after[0]) commit(root, before, after);
  process.stdout.write(after[0]);
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
