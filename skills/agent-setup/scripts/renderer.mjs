import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, resolve, sep } from 'node:path';
import { currentRoutes, isTaskFolder, roots } from './template.mjs';

export { encode, handoffRule, render, revision, validateRecord } from './template.mjs';

/** Resolve a project path and reject links or paths outside the project. */
export function safePath(root, path) {
  if (
    typeof path !== 'string' ||
    !path ||
    isAbsolute(path) ||
    path.split(/[\\/]/).some(p => !p || p === '.' || p === '..')
  )
    throw Error('Unsafe project path: ' + path);
  const full = resolve(root, path);
  if (!full.startsWith(resolve(root) + sep)) throw Error('Path escapes project: ' + path);
  let current = resolve(root);
  for (const part of path.split('/')) {
    current = join(current, part);
    const stat = lstatSync(current, { throwIfNoEntry: false });
    if (stat?.isSymbolicLink()) throw Error('Symlink requires owner review: ' + path);
    if (stat && current !== full && !stat.isDirectory()) throw Error('Invalid parent: ' + path);
  }

  return full;
}
function exists(root, path) {
  return lstatSync(safePath(root, path), { throwIfNoEntry: false });
}
function read(root, path) {
  const stat = exists(root, path);
  if (!stat?.isFile()) throw Error('Expected file: ' + path);

  return readFileSync(safePath(root, path), 'utf8');
}
// Inspect at most one task folder. Never search inside another skill for examples.
function localSkills(root, directories) {
  const routes = currentRoutes();
  const found = new Map();
  for (const dir of directories) {
    if (!exists(root, dir)) continue;
    if (!exists(root, dir).isDirectory()) throw Error('Expected directory: ' + dir);
    const parents = [dir];
    for (const parent of parents) {
      for (const entry of readdirSync(safePath(root, parent), { withFileTypes: true })) {
        const { name } = entry;
        const path = parent + '/' + name;
        const source = path + '/SKILL.md';
        if (!Object.hasOwn(routes, name)) {
          if (
            parent === dir &&
            entry.isDirectory() &&
            isTaskFolder(name) &&
            !lstatSync(join(root, source), { throwIfNoEntry: false })
          )
            parents.push(path);
          continue;
        }
        if (!exists(root, source)) continue;
        const header = /^---[ \t]*\r?\n([\s\S]*?)\n---[ \t]*(?:\r?\n|$)/.exec(read(root, source));
        if (header?.[1].match(/^name:\s*["']?([\w-]+)["']?\s*$/m)?.[1] !== name)
          throw Error('Invalid skill name: ' + source);
        if (found.has(name)) throw Error('Ambiguous skill sources: ' + name);
        found.set(name, { name, source });
      }
    }
  }

  return found;
}

/** List project and declared host skills in routing order. */
export function discover(root, hostFile = null, pinnedHosts = [], placements = []) {
  const routes = currentRoutes();
  const found = localSkills(root, roots);
  // Preview an install. The commit checks the actual files again without these paths.
  for (const { name, path } of placements) found.set(name, { name, source: path + '/SKILL.md' });
  if (hostFile !== null || pinnedHosts.length) {
    const names = hostFile !== null ? JSON.parse(read(root, hostFile)) : pinnedHosts;
    if (
      !Array.isArray(names) ||
      new Set(names).size !== names.length ||
      names.some(n => !Object.hasOwn(routes, n))
    )
      throw Error('Invalid declared host skills: ' + hostFile);
    for (const name of names) {
      if (found.has(name)) throw Error('Ambiguous host and project skill: ' + name);
      found.set(name, { name, source: 'host:' + name });
    }
  }

  return [...found.values()].sort(
    (a, b) => Object.keys(routes).indexOf(a.name) - Object.keys(routes).indexOf(b.name)
  );
}
/** Collect the vision and skill sources for the project router. */
export function inputsFor(root, hostFile = null, includeInstalled = false, placements = []) {
  let catalog = discover(root, hostFile, [], placements);
  if (includeInstalled && hostFile === null) {
    // Only the explicitly invoked installation can supply host-only siblings.
    let installation = dirname(dirname(import.meta.dirname));
    if (basename(dirname(installation)) === 'skills' && isTaskFolder(basename(installation)))
      installation = dirname(installation);
    const parent = basename(dirname(installation));
    if (
      basename(installation) === 'skills' &&
      ['.agents', '.claude', '.codex'].includes(parent) &&
      installation !== resolve(root, parent, 'skills')
    ) {
      const hosts = localSkills(dirname(dirname(installation)), [parent + '/skills']);
      for (const { name } of catalog) hosts.delete(name);
      catalog = discover(root, null, [...hosts.keys()], placements);
    }
  }

  return {
    vision: !!exists(root, 'VISION.md')?.isFile(),
    hostFile,
    catalog: catalog.map(c => ({ id: c.name, ...c }))
  };
}
/** Check that project instruction files can be managed at the root. */
export function checkScope(root) {
  for (const name of [
    'AGENTS.override.md',
    'AGENTS.md',
    'AGENTS.md.evals.json',
    '.visionairy/agents.json',
    '.visionairy/agents.transaction.json',
    '.visionairy/agents.lock'
  ]) {
    const stat = exists(root, name);
    if (stat && name === 'AGENTS.override.md') throw Error('Conflicting override: ' + name);
    if (stat && name !== '.visionairy/agents.lock' && !stat.isFile())
      throw Error('Expected regular file: ' + name);
  }
}
