import { isUtf8 } from 'node:buffer';
import { closeSync, existsSync, fsyncSync, linkSync, lstatSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync, chmodSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { checkScope, discover, encode, inputsFor, render, safePath, validateRecord } from './renderer.mjs';

export const statePath = '.visionairy/agents.json';
const agents = 'AGENTS.md', evidence = 'AGENTS.md.evals.json';
const journal = '.visionairy/agents.transaction.json';
const read = (root, path) => {
  const full = safePath(root, path);
  const stat = lstatSync(full, { throwIfNoEntry: false });
  if (!stat) return null;
  if (!stat.isFile()) throw Error('Expected regular file: ' + path);
  const bytes = readFileSync(full);
  if (!isUtf8(bytes)) throw Error(path + ' contains invalid UTF-8. Preserve the original and check its encoding.');
  return bytes.toString('utf8');
};
function writeNew(file, content, mode = 0o600) {
  const fd = openSync(file, 'wx', mode);
  try {
    try {
      writeFileSync(fd, content);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
  } catch (error) {
    // Only the writer that created this journal or staging file can discard it.
    remove(file);
    throw error;
  }
}
const remove = file => { try { unlinkSync(file); } catch (e) { if (e.code !== 'ENOENT') throw e; } };
const snapshot = root => [read(root, agents), read(root, statePath), read(root, evidence)];
const linesOf = text => (text ?? '').match(/[^\n]*\n|[^\n]+$/g) ?? [];
const plain = line => line.replace(/\r?\n$/, '');
const rowName = line => plain(line).match(/^\s*\|?\s*(?:\[([a-z0-9-]+)\]\([^\n)]*\)|`([a-z0-9-]+)`|([a-z0-9-]+))\s*\|/)?.slice(1).find(Boolean);
function tableBounds(lines) {
  const headings = lines.flatMap((l, i) => plain(l) === '## Choose a skill' ? [i] : []);
  if (headings.length > 1) throw Error('Ambiguous skill router');
  if (!headings.length) return null;
  let end = headings[0] + 1;
  while (end < lines.length && !/^#{1,6}\s/.test(plain(lines[end]))) end++;
  const headers = [];
  for (let i = headings[0] + 1; i < end - 1; i++) {
    if (plain(lines[i]) === '| Skill | When to use |' && plain(lines[i + 1]) === '| --- | --- |') headers.push(i);
  }
  if (headers.length > 1) throw Error('Ambiguous skill table');
  if (!headers.length) return null;
  const start = headers[0] + 2;
  let stop = start;
  while (stop < end && (/^\s*\|/.test(plain(lines[stop])) || rowName(lines[stop]))) stop++;
  return { start, end: stop };
}
function locate(lines, unit, other) {
  if (unit.id.startsWith('row:')) {
    const names = new Set([unit.name, other?.name].filter(Boolean));
    const table = tableBounds(lines);
    const hits = table ? lines.flatMap((line, i) => i >= table.start && i < table.end && names.has(rowName(line)) ? [i] : []) : [];
    if (hits.length > 1) throw Error('Ambiguous duplicate row: ' + unit.id);
    return hits.length ? { start: hits[0], end: hits[0] + 1, text: plain(lines[hits[0]]) } : null;
  }
  for (const candidate of [unit, other].filter(Boolean)) {
    const wanted = candidate.text.split('\n');
    const hits = [];
    for (let i = 0; i <= lines.length - wanted.length; i++) {
      if (wanted.every((line, n) => plain(lines[i + n]) === line)) hits.push(i);
    }
    if (hits.length > 1) throw Error('Ambiguous duplicate section: ' + unit.id);
    if (hits.length) return { start: hits[0], end: hits[0] + wanted.length, text: candidate.text };
  }
  return null;
}
function enrich(record) {
  return new Map(record.units.map(u => [u.id, {
    ...u, name: u.id.startsWith('row:') ? record.inputs.catalog.find(c => c.id === u.id.slice(4)).name : undefined
  }]));
}
function protectedLines(bytes) {
  if (bytes === null) return { lines: [], note: 'No evaluation evidence file' };
  const doc = JSON.parse(bytes);
  if (!Array.isArray(doc.entries) || doc.entries.some(e => typeof e.line !== 'string' || !e.line || /[\r\n]/.test(e.line))) throw Error('Invalid evaluation evidence');
  return { lines: doc.entries.map(e => e.line), note: null };
}
/** Preview route changes and conflicts while preserving local instructions. */
export function merge(base, target, local, evidenceBytes = null) {
  if (local === null) {
    if (base.generated === target.generated) return { result: null, entries: [{ path: agents, id: 'file', status: 'retained', reason: 'Local deletion kept' }] };
    return { result: local, entries: [{ path: agents, id: 'file', reason: 'Local deletion conflicts with generated ownership', status: 'conflict' }] };
  }
  const lines = linesOf(local), old = enrich(base), next = enrich(target);
  const entries = [], edits = [];
  const report = (id, status, reason, before, after) => entries.push({ path: agents, id, status, reason, ...(before === undefined ? {} : { before, after }) });
  const protect = protectedLines(evidenceBytes);
  for (const line of protect.lines) {
    const count = lines.filter(l => plain(l) === line).length;
    if (count !== 1) report('evidence', 'note', 'Missing or stale measured line');
  }
  if (protect.note) report('evidence', 'note', protect.note);
  const names = new Map();
  const table = tableBounds(lines);
  for (const line of table ? lines.slice(table.start, table.end) : []) {
    const name = rowName(line);
    if (name) names.set(name, (names.get(name) ?? 0) + 1);
  }
  for (const [name, count] of names) if (count > 1) throw Error('Ambiguous duplicate row: ' + name);
  const positions = new Map();
  for (const [id, u] of old) positions.set(id, locate(lines, u, next.get(id)));
  for (const [id, u] of next) if (!positions.has(id)) positions.set(id, locate(lines, u, null));
  const newline = local.includes('\r\n') ? '\r\n' : '\n';
  const format = (text, end) => text.split('\n').join(newline) + (end ? newline : '');
  function edit(id, pos, replacement) {
    if (pos && lines.slice(pos.start, pos.end).some(l => protect.lines.includes(plain(l)))) {
      report(id, 'conflict', 'Measured guidance is protected');
      return;
    }
    edits.push({ start: pos?.start ?? 0, end: pos?.end ?? 0, text: replacement, id });
  }
  const bundled = !old.has('router') && next.has('router') && !positions.get('router');
  if (bundled) {
    if (lines.some(l => plain(l) === '## Choose a skill') || [...next.values()].some(u => u.id.startsWith('row:') && positions.get(u.id))) {
      report('router', 'conflict', 'Existing local router or row requires owner review');
    } else {
      const text = target.units.filter(u => u.id === 'router' || u.id.startsWith('row:'))
        .map(u => u.text).join('\n');
      const prefix = lines.length ? (lines.at(-1).endsWith('\n') ? newline : newline + newline) : '';
      edit('router', { start: lines.length, end: lines.length }, prefix + format(text, true));
      report('router', 'drift', 'Add generated router and rows', null, text);
    }
  }
  const all = new Set([...old.keys(), ...next.keys()]);
  for (const id of all) {
    if (bundled && (id === 'router' || id.startsWith('row:'))) continue;
    const a = old.get(id), b = next.get(id), pos = positions.get(id);
    const current = pos?.text ?? null, before = a?.text ?? null, after = b?.text ?? null;
    if (before === after) {
      if (current !== before) report(id, 'retained', 'Local change or deletion kept');
      continue;
    }
    if (current === after) { report(id, 'reconciled', 'Local text already matches target', before, after); continue; }
    if (before === null && current === null) {
        if (id === 'handoffs' && lines.some(line => plain(line).trim() === after.split('\n')[0])) {
          report(id, 'conflict', 'Existing local handoff section requires owner review');
          continue;
        }
        if (id.startsWith('row:')) {
          const router = positions.get('router');
          if (!table || !next.has('router')) { report(id, 'conflict', 'No unambiguous router for new row'); continue; }
          const at = table.end;
          const prefix = at > 0 && !lines[at - 1].endsWith('\n') ? newline : '';
          edit(id, { start: at, end: at }, prefix + format(after, true));
        } else {
          const following = [...next.keys()].slice([...next.keys()].indexOf(id) + 1)
            .map(key => positions.get(key)).find(Boolean);
          const at = following?.start ?? lines.length;
          const prefix = at > 0 ? (lines[at - 1].endsWith('\n') ? newline : newline + newline) : '';
          edit(id, { start: at, end: at }, prefix + format(after, true) + newline);
        }
        report(id, 'drift', 'Add generated guidance', before, after);
      continue;
    }
    if (current !== before) {
      report(id, 'conflict', 'Generated and local changes overlap', before, after);
      continue;
    }
    if (!pos) { report(id, 'conflict', 'Cannot locate generated text', before, after); continue; }
    if (id === 'router' && after === null) {
      let at = pos.end;
      const owned = new Set([...old.values()].filter(u => u.id.startsWith('row:')).map(u => u.name));
      while (at < lines.length && /^\|/.test(lines[at])) {
        if (!owned.has(rowName(lines[at]))) { report(id, 'conflict', 'Router contains a local row'); break; }
        at++;
      }
      if (at < lines.length && /^\|/.test(lines[at])) continue;
    }
    const ending = line => line.endsWith('\r\n') ? '\r\n' : line.endsWith('\n') ? '\n' : '';
    const original = lines.slice(pos.start, pos.end);
    const replacement = after === null ? '' : after.split('\n').map((line, i) =>
      line + (original[i] ? ending(original[i]) : newline)).join('');
    edit(id, pos, replacement);
    report(id, 'drift', after === null ? 'Remove confirmed generated text' : 'Update generated text', before, after);
  }
  // The insertion order of units at a shared position is the target order.
  for (const e of edits.sort((a, b) => b.start - a.start || b.end - a.end || edits.indexOf(b) - edits.indexOf(a))) {
    lines.splice(e.start, e.end - e.start, e.text);
  }
  return { result: lines.join(''), entries };
}
/** Prepare the first project instructions. Only the standalone command includes host skills. */
export function firstSetup(root, { hostFile = null, placements } = {}) {
  checkScope(root);
  for (const name of [agents, statePath, evidence, journal]) {
    if (lstatSync(safePath(root, name), { throwIfNoEntry: false })) {
      throw Error(name + ' exists. Use instruction-retro for review or maintain.mjs for a verified baseline.');
    }
  }
  const record = render(inputsFor(root, hostFile, placements === undefined, placements));

  return { before: [null, null, null], after: [record.generated, encode(record), null] };
}

/** Compare the current instructions with the saved and installed routes. */
export function plan(root, options = {}, placements = []) {
  checkScope(root);
  if (read(root, journal) !== null) throw Error('Interrupted transaction. Run --repair --apply to recover');
  const before = snapshot(root);
  if (before[1] === null) throw Error('Unknown ownership: ' + agents + ' has no ' + statePath);
  const base = validateRecord(before[1]);
  const hostFile = options.hostFile ?? base.inputs.hostFile;
  const pinned = hostFile === null ? base.inputs.catalog.filter(c => c.source.startsWith('host:')).map(c => c.name) : [];
  const discovered = discover(root, hostFile, pinned, placements);
  if (base.inputs.vision && !lstatSync(safePath(root, 'VISION.md'), { throwIfNoEntry: false })) throw Error('Missing VISION.md; review ownership before repair');
  const removed = new Set(options.remove ?? []), renamed = new Map();
  for (const pair of options.rename ?? []) {
    const [from, to, extra] = pair.split(':');
    if (!from || !to || extra || renamed.has(from)) throw Error('Invalid rename: ' + pair);
    renamed.set(from, to);
  }
  const catalog = [], consumed = new Set();
  for (const old of base.inputs.catalog) {
    const name = renamed.get(old.name) ?? old.name;
    const found = discovered.find(c => c.name === name);
    if (removed.has(old.name)) {
      if (renamed.has(old.name) || discovered.some(c => c.name === old.name)) throw Error('Removal requires an absent skill: ' + old.name);
      removed.delete(old.name);
      continue;
    }
    const moved = placements.some(item => item.name === old.name && item.from + '/SKILL.md' === old.source);
    if (!found || (found.source !== old.source && !renamed.has(old.name) && !moved)) throw Error('Missing or changed skill source: ' + old.name + '; confirm removal or rename');
    if (renamed.has(old.name)) {
      if (name !== old.name && discovered.some(c => c.name === old.name)) throw Error('Rename source is still present: ' + old.name);
      renamed.delete(old.name);
    }
    if (consumed.has(name)) throw Error('Ambiguous rename destination: ' + name);
    consumed.add(name);
    catalog.push({ id: old.id, ...found });
  }
  if (removed.size || renamed.size) throw Error('Unknown confirmed identity');
  for (const item of discovered) if (!consumed.has(item.name)) {
    if (catalog.some(c => c.id === item.name)) throw Error('Reused identity: ' + item.name);
    catalog.push({ id: item.name, ...item });
  }
  const target = render({ vision: !!lstatSync(safePath(root, 'VISION.md'), { throwIfNoEntry: false })?.isFile(), hostFile, catalog });
  const merged = merge(base, target, before[0], before[2]);
  const unsafe = merged.entries.some(e => e.status === 'conflict');
  const equivalent = JSON.stringify(base.inputs) === JSON.stringify(target.inputs) && base.generated === target.generated;
  const state = equivalent || merged.result === null ? before[1] : encode(target);
  const changed = merged.result !== before[0] || state !== before[1];
  if (!unsafe && changed && !merged.entries.some(e => ['drift', 'reconciled'].includes(e.status))) {
    merged.entries.push({ path: statePath, id: 'record', status: 'drift', reason: 'Update generated baseline inputs' });
  }
  const status = unsafe ? 2 : changed ? 1 : 0;
  return { before, after: [merged.result, state, before[2]], report: { status, entries: merged.entries }, options };
}
function alive(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 0) return true;
  try { process.kill(pid, 0); return true; } catch (e) { return e.code !== 'ESRCH'; }
}
function checkSnapshot(root, expected) {
  checkScope(root);
  const actual = snapshot(root);
  if (actual.some((v, i) => v !== expected[i])) throw Error('Concurrent edit detected; files kept intact');
}
function stage(root, path, text) {
  const full = safePath(root, path);
  mkdirSync(dirname(full), { recursive: true });
  const temp = full + '.tmp-' + randomUUID();
  const stat = lstatSync(full, { throwIfNoEntry: false });
  writeNew(temp, text, stat?.mode ? stat.mode & 0o777 : 0o600);
  return temp;
}
function replace(root, path, temp, was) {
  const full = safePath(root, path);
  if (was === null) { linkSync(temp, full); remove(temp); }
  else renameSync(temp, full);
}
function checkInputs(root, bytes) {
  const record = validateRecord(bytes);
  const pinned = record.inputs.hostFile === null ? record.inputs.catalog.filter(c => c.source.startsWith('host:')).map(c => c.name) : [];
  const discovered = discover(root, record.inputs.hostFile, pinned);
  const vision = !!lstatSync(safePath(root, 'VISION.md'), { throwIfNoEntry: false })?.isFile();
  if (vision !== record.inputs.vision || discovered.length !== record.inputs.catalog.length ||
      discovered.some(c => !record.inputs.catalog.some(s => s.name === c.name && s.source === c.source))) {
    throw Error('Project inputs changed; review before replacing files');
  }
}
function validateTransition(before, after) {
  if (!Array.isArray(before) || !Array.isArray(after) || before.length !== 3 || after.length !== 3 || before[2] !== after[2]) throw Error('Invalid transaction');
  const next = validateRecord(after[1]);
  if (![2, 3, 4].includes(next.revision)) throw Error('Unsupported transaction target revision');
  if (before[0] === null && before[1] === null) {
    if (after[0] !== next.generated) throw Error('Invalid creation transaction');
  } else {
    const base = validateRecord(before[1]);
    const merged = merge(base, next, before[0], before[2]);
    if (merged.entries.some(e => e.status === 'conflict') || merged.result !== after[0]) throw Error('Invalid repair transaction');
  }
}
function finish(root, before, after, failAfter = 0) {
  let expected = [...before], count = 0;
  const temps = [];
  try {
    for (let i = 0; i < 2; i++) if (before[i] !== after[i]) temps[i] = stage(root, [agents, statePath][i], after[i]);
    checkSnapshot(root, expected);
    checkInputs(root, after[1]);
    for (let i = 0; i < 2; i++) {
      if (!temps[i]) continue;
      checkInputs(root, after[1]);
      checkSnapshot(root, expected);
      replace(root, [agents, statePath][i], temps[i], expected[i]);
      expected[i] = after[i];
      if (++count === failAfter) throw Error('Injected interruption after replacement');
    }
    checkSnapshot(root, after);
  } catch (error) {
    error.replacements = count;
    throw error;
  } finally { for (const temp of temps) if (temp) remove(temp); }
}
/** Apply a verified change if the project still matches its snapshot. */
export function commit(root, before, after, { beforeRecheck, failAfter = 0 } = {}) {
  validateTransition(before, after);
  checkSnapshot(root, before);
  checkInputs(root, after[1]);
  const path = safePath(root, journal);
  mkdirSync(dirname(path), { recursive: true });
  const transaction = { pid: process.pid, before, after };
  writeNew(path, JSON.stringify(transaction));
  try {
    beforeRecheck?.();
    checkSnapshot(root, before);
    finish(root, before, after, failAfter);
    remove(path);
  } catch (error) {
    if (!error.replacements) remove(path);
    throw error;
  }
}
/** Resume an interrupted update from its transaction record. */
export function recover(root) {
  checkScope(root);
  const bytes = read(root, journal);
  if (bytes === null) return false;
  const t = JSON.parse(bytes);
  if (alive(t.pid)) throw Error('Transaction is active or process identity is ambiguous');
  validateTransition(t.before, t.after);
  checkInputs(root, t.after[1]);
  const current = snapshot(root);
  if (current[2] !== t.before[2] || current.slice(0, 2).some((v, i) => v !== t.before[i] && v !== t.after[i])) throw Error('Recovery conflicts with local edits; keep transaction for owner review');
  finish(root, current, t.after);
  remove(safePath(root, journal));
  return true;
}
