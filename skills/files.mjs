import {
  linkSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  rmdirSync,
  unlinkSync,
  writeFileSync
} from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { safePath } from './agent-setup/scripts/renderer.mjs';
import { commit } from './agent-setup/scripts/maintenance.mjs';

/** Read a project file without following links. Missing files have no previous contents. */
export function current(root, path) {
  const full = safePath(root, path);
  const stat = lstatSync(full, { throwIfNoEntry: false });
  if (!stat) return null;
  if (!stat.isFile()) throw Error('Expected a regular file at ' + path + '. Move it before you retry.');

  return readFileSync(full);
}

/** Check the same lock for previews and writes. Keep named backups until the instructions are safe. */
export function apply(root, { target, outputs, setup, dryRun }) {
  const stage = safePath(root, '.visionairy/skills.stage');
  const busy =
    'Another install may be active. Check ' + stage + ' for an interrupted install before retrying.';
  if (lstatSync(stage, { throwIfNoEntry: false })) throw Error(busy);
  if (dryRun || (!outputs.size && !setup)) return;

  mkdirSync(dirname(stage), { recursive: true });
  try {
    mkdirSync(stage);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    throw Error(busy);
  }

  const undo = [];
  const created = new Set();
  const removed = new Set();
  let recover = false;
  try {
    for (const [path, { before, after }] of outputs) {
      const staged = join(stage, 'after', path);
      if (after) {
        mkdirSync(dirname(staged), { recursive: true });
        writeFileSync(staged, after, { flag: 'wx' });
      }

      const full = safePath(root, path);
      const first = mkdirSync(dirname(full), { recursive: true });
      if (first) {
        for (let dir = dirname(full); dir.length >= first.length; dir = dirname(dir)) created.add(dir);
      }
      const now = current(root, path);
      if (before ? !now?.equals(before) : now)
        throw Error('The project changed at ' + path + '. Retry the preview.');
      if (before) {
        const backup = join(stage, 'before', path);
        mkdirSync(dirname(backup), { recursive: true });
        renameSync(full, backup);
        undo.push(() => linkSync(backup, safePath(root, path)));
      }
      if (after) {
        linkSync(staged, full);
        undo.push(function undoWrite() {
          if (!current(root, path)?.equals(after)) throw Error('The project changed at ' + path);
          unlinkSync(full);
        });
      } else {
        for (let dir = posix.dirname(path); dir.length > target.length; dir = posix.dirname(dir))
          removed.add(dir);
      }
    }
    if (setup) commit(root, setup.before, setup.after);
  } catch (error) {
    if (error.replacements) {
      throw Error(
        'Installed the skills. Run Agent Setup maintenance with --repair --apply to finish the interrupted instruction update.',
        { cause: error }
      );
    }
    try {
      for (const reverse of undo.reverse()) reverse();
      for (const dir of [...created].sort((a, b) => b.length - a.length)) rmdirSync(dir);
    } catch (rollback) {
      recover = true;
      throw new AggregateError(
        [error, rollback],
        'Could not restore all files. Keep the backups in ' + stage + '.'
      );
    }
    throw error;
  } finally {
    if (!recover) rmSync(stage, { recursive: true, force: true });
  }

  // Never remove a non-empty directory. It can contain a user's own notes or other skills.
  for (const dir of [...removed].sort((a, b) => b.length - a.length)) {
    try {
      rmdirSync(safePath(root, dir));
    } catch (error) {
      if (!['ENOENT', 'ENOTEMPTY', 'EEXIST'].includes(error.code)) throw error;
    }
  }
}
