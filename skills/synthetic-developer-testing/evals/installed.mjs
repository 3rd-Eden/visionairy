import { review } from './discovery.mjs';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, join } from 'node:path';

const skills = join(import.meta.dirname, '../..');
const target = 'synthetic-developer-testing';
const selected = ['fit', 'marketing', 'counterexamples'];
const cases = JSON.parse(readFileSync(join(import.meta.dirname, 'cases.json')));
const [mode, ...rest] = process.argv.slice(2);
assert.ok(!mode || (mode === '--plan' && !rest.length) ||
  (['--record', '--recordings'].includes(mode) && rest.length === 1 && rest[0] && !rest[0].startsWith('-')),
  'Use --plan, --record NEW_DIR or --recordings DIR');
const home = mkdtempSync(join(tmpdir(), 'discovery-'));
const installed = join(home, '.agents/skills');
const project = join(home, 'project');
const source = join(project, '.agents/skills', target);
const env = { ...process.env, HOME: home, CODEX_HOME: home };

try {
  writeFileSync(
    join(home, 'config.toml'),
    '[features]\nplugins = false\nremote_plugin = false\napps = false\nmemories = false\nhooks = false\n'
  );

  // Keep the target local and expose the other skills through the user catalog.
  for (const name of readdirSync(skills)) {
    const dir = join(skills, name);
    if (!existsSync(join(dir, 'SKILL.md'))) continue;
    const dest = name === target ? source : join(installed, name);
    for (const part of ['SKILL.md', 'VISION.md', 'references', 'scripts']) {
      const file = join(dir, part);
      if (existsSync(file))
        cpSync(file, join(dest, part), {
          recursive: true,
          filter: path => basename(path) !== 'node_modules'
        });
    }
  }

  const setup = join(installed, 'agent-setup/scripts/setup.mjs');
  const tasks = selected.map(function prepare(id) {
    const task = cases.find(entry => entry.id === id);
    assert.ok(task, 'Missing case ' + id);
    const vision = join(project, 'VISION.md');
    if (task.files['VISION.md']) writeFileSync(vision, task.files['VISION.md']);
    const instructions = execFileSync(process.execPath, [setup, '--plan'], {
      cwd: project,
      env,
      encoding: 'utf8'
    });
    rmSync(vision, { force: true });

    return { ...task, files: { ...task.files, 'AGENTS.md': instructions } };
  });
  if (mode === '--plan') console.log(JSON.stringify(tasks));
  else {
    if (mode === '--record') {
      const auth = join(process.env.CODEX_HOME ?? join(homedir(), '.codex'), 'auth.json');
      if (existsSync(auth)) symlinkSync(auth, join(home, 'auth.json'));
    }
    // The runner excludes evals from each participant's copy.
    mkdirSync(join(source, 'evals'));
    writeFileSync(join(source, 'evals/cases.json'), JSON.stringify(tasks));
    const runner = join(skills, 'writing-agent-evals/scripts/run-cases.mjs');
    console.log('Case order', selected.join(', '));
    const cache = join('.cache', 'visionairy', 'discovery');
    const args = mode ? [mode, ...rest] : existsSync(cache) ? ['--recordings', cache] : ['--ci-only'];
    const result = spawnSync(process.execPath, [runner, source, ...args], {
      env,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit']
    });
    if (result.error) throw result.error;
    process.stdout.write(result.stdout);
    process.exitCode = result.status ?? 1;
    if (result.status === 0) {
      for (const [, root] of result.stdout.matchAll(/^Recordings (.+)$/gm)) review(root, tasks);
    }
  }
} finally {
  rmSync(home, { recursive: true, force: true });
}
