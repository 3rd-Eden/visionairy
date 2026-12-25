import { commit, plan, recover } from './maintenance.mjs';

try {
  const args = process.argv.slice(2);
  const mode = args.shift();
  if (!['--check', '--repair'].includes(mode)) throw Error('Use --check or --repair [--apply] [--remove name] [--rename old:new]');
  const options = { remove: [], rename: [] };
  let apply = false;
  while (args.length) {
    const arg = args.shift();
    if (arg === '--apply' && mode === '--repair' && !apply) apply = true;
    else if (arg === '--host-skills' && args[0] && !args[0].startsWith('--') && !options.hostFile) options.hostFile = args.shift();
    else if (['--remove', '--rename'].includes(arg) && args[0] && !args[0].startsWith('--')) {
      options[arg.slice(2)].push(args.shift());
    } else throw Error('Invalid option: ' + arg);
  }
  const root = process.cwd();
  if (apply && recover(root)) {
    const recovered = plan(root);
    if (recovered.report.status !== 0) throw Error('Recovered the interrupted update. Run --check to review remaining changes.');
    console.log(JSON.stringify({ status: 0, entries: [], recovered: true }, null, 2));
  } else {
    const result = plan(root, options);
    if (apply && result.report.status === 1) {
      commit(root, result.before, result.after);
      const verified = plan(root);
      if (verified.report.status !== 0) throw Error('Post-repair check failed. Review the project before retrying.');
      console.log(JSON.stringify({ ...result.report, applied: true, status: 0 }, null, 2));
    } else {
      console.log(JSON.stringify(result.report, null, 2));
      process.exitCode = result.report.status;
    }
  }
} catch (error) {
  console.log(JSON.stringify({ status: 2, entries: [{ path: '.visionairy/agents.json', id: 'ownership', status: 'conflict', reason: error.message }] }, null, 2));
  process.exitCode = 2;
}
