import { existsSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { spawnSync } from 'node:child_process';

const [command, ...args] = process.argv.slice(2);
const bin = join(import.meta.dirname, '../node_modules/.bin');
const adapters = join(import.meta.dirname, '../skills/adversarial/evals');
const env = { ...process.env, PATH: [bin, adapters, process.env.PATH].join(delimiter) };
const recording = ['record', 'run'].includes(command) && (env.HARNESS ?? 'codex') === 'codex';
const home = recording && mkdtempSync(join(tmpdir(), 'skill-profile-'));
try {
  if (home) {
    // Both ~/.agents/skills and CODEX_HOME can supply a second copy of the skill.
    const auth = join(env.CODEX_HOME ?? join(homedir(), '.codex'), 'auth.json');
    if (existsSync(auth)) symlinkSync(auth, join(home, 'auth.json'));
    writeFileSync(join(home, 'config.toml'), 'model_reasoning_effort = "high"\n');
    env.GROK_HOME ??= join(homedir(), '.grok');
    env.HOME = env.CODEX_HOME = home;
    // Keep searches for staged references inside this run's temporary directory.
    env.TMPDIR = mkdtempSync(join(home, 'tmp-'));
  }
  const run = spawnSync(join(bin, 'acp-evals'), [command, ...args], { env, stdio: 'inherit' });
  if (run.error) throw run.error;
  process.exitCode = run.status ?? 1;
} finally {
  if (home) rmSync(home, { recursive: true, force: true });
}
