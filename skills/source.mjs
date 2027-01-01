import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import { promisify } from 'node:util';
import { collections, isPortableName } from './agent-setup/scripts/template.mjs';

const git = promisify(execFile).bind(null, 'git');
const repository = 'https://github.com/3rd-Eden/visionairy.git';
const patterns = [
  '*/SKILL.md',
  '*/VISION.md',
  '*/LICENSE',
  '*/agents/openai.yaml',
  '*/references/**',
  '*/scripts/*.{mjs,js,json,html,grit}',
  '*/examples/**',
  'walkthrough/assets/mascot.png',
  'instruction-retro/evals/example.json'
];

/** Apply the same limits to incoming Git files and previous installation records. */
export function isSkillFile(path) {
  return (
    path.split('/').every(part => /^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$/.test(part)) &&
    !posix.matchesGlob(path, '*/scripts/*.test.mjs') &&
    patterns.some(pattern => posix.matchesGlob(path, pattern))
  );
}

/** Resolve main once for a command. Keep the wizard on its reviewed commit through apply. */
export async function withCollection(use, options) {
  const current = collections.getStore();
  if (current) return use(current, options);

  const env = { ...process.env, GIT_TERMINAL_PROMPT: '0' };
  // A caller can run setup inside a Git hook. Never use its working tree or index.
  for (const key of [
    'GIT_DIR',
    'GIT_WORK_TREE',
    'GIT_INDEX_FILE',
    'GIT_COMMON_DIR',
    'GIT_OBJECT_DIRECTORY'
  ]) {
    delete env[key];
  }
  const cwd = await mkdtemp(join(tmpdir(), 'visionairy-'));
  const settings = { cwd, env, timeout: 90000, windowsHide: true };
  const files = new Map();
  let revision;
  try {
    await git(
      [
        'clone',
        '--quiet',
        '--template=',
        '--no-checkout',
        '--depth=1',
        '--filter=blob:none',
        '--single-branch',
        '--branch=main',
        '--no-tags',
        '--',
        repository,
        '.'
      ],
      settings
    );
    revision = (await git(['rev-parse', 'HEAD'], settings)).stdout.trim();
    const tree = await git(['ls-tree', '-rz', 'HEAD', '--', 'skills'], settings);
    const paths = [];
    for (const entry of tree.stdout.split('\0')) {
      if (!entry) continue;
      const path = entry.slice(entry.indexOf('\t') + 1);
      if (!isSkillFile(path.slice('skills/'.length))) continue;
      if (!entry.startsWith('100644 ') && !entry.startsWith('100755 ')) {
        throw Error('Expected a regular skill file at ' + path);
      }
      paths.push('/' + path);
    }

    // Fetch the selected blobs together. Scripts from Git are data, never installer imports.
    if (!paths.length) throw Error('No skills found on main.');
    await mkdir(join(cwd, '.git/info'), { recursive: true });
    await writeFile(join(cwd, '.git/info/sparse-checkout'), paths.join('\n') + '\n');
    await git(
      [
        '-c',
        'core.hooksPath=.git/disabled-hooks',
        '-c',
        'core.autocrlf=false',
        '-c',
        'core.sparseCheckout=true',
        '-c',
        'core.sparseCheckoutCone=false',
        'checkout',
        '--quiet',
        '--detach',
        'HEAD'
      ],
      settings
    );

    // Keep the small collection in memory. A cancelled wizard leaves no checkout behind.
    for (const path of paths) {
      const [name, ...parts] = path.slice('/skills/'.length).split('/');
      if (!files.has(name)) files.set(name, new Map());
      files.get(name).set(parts.join('/'), readFileSync(join(cwd, path)));
    }
  } catch (cause) {
    if (cause.path === 'git' && cause.code === 'ENOENT')
      throw Error('Install Git and make sure git is on PATH.', { cause });
    if (!cause.cmd) throw cause;
    throw Error('Could not read main from ' + repository + '. Check Git and your connection, then retry.', {
      cause
    });
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }

  const table = files.get('agent-setup')?.get('scripts/routes.json');
  if (!table) throw Error('Missing Agent Setup routes on main.');
  const { routes, previous } = JSON.parse(table) ?? {};
  if (
    !routes ||
    typeof routes !== 'object' ||
    Array.isArray(routes) ||
    !Object.keys(routes).length ||
    !Array.isArray(previous) ||
    previous.some(row => !row || typeof row !== 'object' || Array.isArray(row))
  )
    throw Error('Invalid skill table on main.');
  for (const rows of [routes, ...previous]) {
    for (const [name, task] of Object.entries(rows)) {
      if (!isPortableName(name) || typeof task !== 'string' || !task.trim() || /[\p{Cc}|]/u.test(task))
        throw Error('Invalid skill route on main.');
    }
  }
  for (const name of Object.keys(routes)) {
    if (!files.get(name)?.has('SKILL.md') || !files.get(name).has('LICENSE'))
      throw Error('Incomplete skill on main: ' + name);
  }
  for (const [name, paths] of files) {
    if (paths.has('SKILL.md') && !Object.hasOwn(routes, name))
      throw Error('Missing skill route on main: ' + name);
  }

  const source = { files, revision, routes, previous };

  return collections.run(source, use, source, options);
}
