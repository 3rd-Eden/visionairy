import { lstatSync, readFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { roots, routes } from './template.mjs';

export { encode, handoffRule, render, revision, validateRecord } from './template.mjs';

/** Resolve a project path and reject links or paths outside the project. */
export function safePath(root, path) {
  if (typeof path !== 'string' || !path || isAbsolute(path) || path.split(/[\\/]/).some(p => !p || p === '.' || p === '..')) throw Error('Unsafe project path: ' + path);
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
// An explicitly invoked host installation can supply its known sibling catalog.
function installedHosts(root) {
  const installation = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
  const parent = basename(dirname(installation));
  if (basename(installation) !== 'skills' || !['.agents', '.claude', '.codex'].includes(parent)) return [];
  const local = resolve(installation) === resolve(root, parent, 'skills');
  if (local) return [];
  return Object.keys(routes).filter(name => {
    const file = join(installation, name, 'SKILL.md');
    const stat = lstatSync(file, { throwIfNoEntry: false });
    if (!stat?.isFile()) return false;
    return readFileSync(file, 'utf8').match(/^name:\s*["']?([\w-]+)["']?\s*$/m)?.[1] === name;
  });
}
/** List project and declared host skills in routing order. */
export function discover(root, hostFile = null, pinnedHosts = []) {
  const found = new Map();
  for (const dir of roots) {
    if (!exists(root, dir)) continue;
    if (!exists(root, dir).isDirectory()) throw Error('Expected directory: ' + dir);
    for (const name of Object.keys(routes)) {
      const source = dir + '/' + name + '/SKILL.md';
      if (!exists(root, source)) continue;
      const body = read(root, source);
      if (!/^---\s*\n[\s\S]*?^name:\s*["']?([\w-]+)["']?\s*$/m.test(body) ||
          body.match(/^name:\s*["']?([\w-]+)["']?\s*$/m)?.[1] !== name) throw Error('Invalid skill name: ' + source);
      if (found.has(name)) throw Error('Ambiguous skill sources: ' + name);
      found.set(name, { name, source });
    }
  }
  if (hostFile !== null || pinnedHosts.length) {
    const names = hostFile !== null ? JSON.parse(read(root, hostFile)) : pinnedHosts;
    if (!Array.isArray(names) || new Set(names).size !== names.length || names.some(n => !Object.hasOwn(routes, n))) throw Error('Invalid declared host skills: ' + hostFile);
    for (const name of names) {
      if (found.has(name)) throw Error('Ambiguous host and project skill: ' + name);
      found.set(name, { name, source: 'host:' + name });
    }
  }
  return [...found.values()].sort((a, b) => Object.keys(routes).indexOf(a.name) - Object.keys(routes).indexOf(b.name));
}
/** Collect the vision and skill sources for the project router. */
export function inputsFor(root, hostFile = null, includeInstalled = false) {
  const local = discover(root, hostFile);
  const names = new Set(local.map(c => c.name));
  const hosts = includeInstalled && hostFile === null ? installedHosts(root).filter(n => !names.has(n)) : [];
  return { vision: !!exists(root, 'VISION.md')?.isFile(), hostFile,
    catalog: discover(root, hostFile, hosts).map(c => ({ id: c.name, ...c })) };
}
/** Check that project instruction files can be managed at the root. */
export function checkScope(root) {
  for (const name of ['AGENTS.override.md', 'AGENTS.md', 'AGENTS.md.evals.json', '.visionairy/agents.json', '.visionairy/agents.transaction.json', '.visionairy/agents.lock']) {
    const stat = exists(root, name);
    if (stat && name === 'AGENTS.override.md') throw Error('Conflicting override: ' + name);
    if (stat && name !== '.visionairy/agents.lock' && !stat.isFile()) throw Error('Expected regular file: ' + name);
  }
}
