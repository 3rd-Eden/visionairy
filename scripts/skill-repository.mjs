import { execFile } from 'node:child_process';
import { cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { after, before } from 'node:test';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const root = resolve(import.meta.dirname, '..');
const upstream = 'https://github.com/3rd-Eden/visionairy.git';

/** Direct Git to the local repository and prohibit network access. */
export function mirror(directory) {
  return {
    GIT_ALLOW_PROTOCOL: 'file',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: join(directory, 'no-global-config'),
    GIT_CONFIG_COUNT: '1',
    GIT_CONFIG_KEY_0: 'url.' + pathToFileURL(directory).href + '.insteadOf',
    GIT_CONFIG_VALUE_0: upstream
  };
}

/** Commit the test skills and return the revision for the installation check. */
export async function saveSkills(cwd) {
  const options = { cwd, env: { PATH: process.env.PATH, ...mirror(cwd) } };
  await exec('git', ['add', '--force', 'skills'], options);
  await exec(
    'git',
    [
      '-c',
      'user.name=Installer test',
      '-c',
      'user.email=test@example.org',
      'commit',
      '-qm',
      'Update the skills'
    ],
    options
  );

  return (await exec('git', ['rev-parse', 'HEAD'], options)).stdout.trim();
}

/** Create a local main branch with the skills from this checkout. */
export async function repository(directory) {
  const options = { cwd: directory, env: { PATH: process.env.PATH, ...mirror(directory) } };
  await exec('git', ['init', '--quiet', '--template=', '--initial-branch=main'], options);
  await exec('git', ['config', 'uploadpack.allowFilter', 'true'], options);
  await cp(join(root, 'skills'), join(directory, 'skills'), {
    recursive: true,
    filter: path => !['node_modules', '.acp-evals'].includes(basename(path))
  });

  return saveSkills(directory);
}

/** Use a local repository for the installer and its child processes during this suite. */
export function useLocalSkills() {
  const previous = { ...process.env };
  let directory;
  let settings;
  before(async function localGit() {
    directory = await mkdtemp(join(tmpdir(), 'Visionairy Git '));
    settings = mirror(directory);
    Object.assign(process.env, settings);
    await repository(directory);
  });
  after(async function cleanup() {
    if (!directory) return;
    for (const key of Object.keys(settings)) {
      if (key in previous) process.env[key] = previous[key];
      else delete process.env[key];
    }
    await rm(directory, { recursive: true, force: true });
  });
}
