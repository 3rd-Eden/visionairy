import { existsSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { once } from 'node:events';
import { spawn } from 'node:child_process';

const [command = '--help', ...args] = process.argv.slice(2);
if (!['plan', 'iterate', 'record', 'grade', 'replay', 'report', '--help', '-h'].includes(command)) {
  console.error('Use plan, replay, grade or report. Use record or iterate --record only on explicit request.');
  process.exit(2);
}
const experiment = command === 'iterate' && args.includes('--record');
const selectedModels = args.flatMap((arg, index) => arg === '--model' ? [args[index + 1]] : arg.startsWith('--model=') ? [arg.slice(8)] : []);
if (experiment && (selectedModels.length !== 1 || selectedModels[0] !== 'gpt-6-luna')) {
  console.error('Select --model gpt-6-luna for one development trial. Use record for paired validation.');
  process.exit(2);
}
if (command === 'record' && args.some(arg => /^--(?:model|configuration)(?:=|$)/.test(arg))) {
  console.error('Record both Luna and Astra. Filter by case or mode instead.');
  process.exit(2);
}
const bin = join(import.meta.dirname, '../node_modules/.bin');
const adapters = join(import.meta.dirname, '../skills/adversarial/evals');
const env = { ...process.env, PATH: [bin, adapters, process.env.PATH].join(delimiter) };
const recording = (command === 'record' || experiment) && (env.HARNESS ?? 'codex') === 'codex';
const home = recording && mkdtempSync(join(tmpdir(), 'skill-profile-'));
try {
  if (home) {
    // Both ~/.agents/skills and CODEX_HOME can supply a second copy of the skill.
    const auth = join(env.CODEX_HOME ?? join(homedir(), '.codex'), 'auth.json');
    if (existsSync(auth)) symlinkSync(auth, join(home, 'auth.json'));
    const suite = resolve(args[0] ?? '');
    const cases = args.flatMap((arg, i) => arg === '--case' ? [args[i + 1]] : arg.startsWith('--case=') ? [arg.slice(7)] : []);
    const dispatch = suite === resolve(import.meta.dirname, '../skills/executing-agent-work/evals/dispatch.eval.mjs');
    const nativeReview = suite === resolve(import.meta.dirname, '../skills/adversarial/evals/review.eval.mjs')
      && (!cases.length || cases.includes('conversation'));
    writeFileSync(join(home, 'config.toml'), [
      'model_reasoning_effort = "high"',
      'web_search = "disabled"',
      '[features]',
      'apps = false',
      'multi_agent = ' + (dispatch || nativeReview),
      '',
    ].join('\n'));
    env.GROK_HOME ??= join(homedir(), '.grok');
    env.HOME = env.CODEX_HOME = home;
    // Keep searches for staged references inside this run's temporary directory.
    env.TMPDIR = mkdtempSync(join(home, 'tmp-'));
  }
  const cli = join(bin, 'acp-evals');
  // The CLI owns its adapter process groups. Let it cancel and save the trial
  // before deleting the profile. A terminal interrupt must reach it only once.
  const child = spawn(process.execPath, [cli, command, ...args], {
    env, stdio: 'inherit', detached: process.platform !== 'win32',
  });
  let interrupted = false;
  function cancel() {
    if (!interrupted) child.kill('SIGINT');
    interrupted = true;
  }
  process.on('SIGINT', cancel);
  process.on('SIGTERM', cancel);
  try {
    const [code] = await once(child, 'close');
    process.exitCode = code ?? 1;
  } finally {
    process.off('SIGINT', cancel);
    process.off('SIGTERM', cancel);
  }
} finally {
  if (home) rmSync(home, { recursive: true, force: true });
}
