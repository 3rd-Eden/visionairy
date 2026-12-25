import { createHash, randomUUID } from 'node:crypto';
import { lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const fields = ['host', 'model', 'discovery', 'task'];
const known = value => typeof value === 'string' && value.trim() && !/^(unknown|unavailable|unspecified)$/i.test(value.trim());
const identity = proof => JSON.stringify([...fields.map(key => proof[key]), proof.measure, proof.target, proof.protected]);
const fingerprint = id => createHash('sha256').update(id).digest('hex').slice(0, 32);

function read(path) {
  const stat = lstatSync(path, { throwIfNoEntry: false });
  if (!stat) return;
  if (!stat.isFile()) throw Error('Expected a regular file at ' + path);

  return readFileSync(path, 'utf8');
}

function save(path, before, after) {
  if (before === after) return;
  if (before === undefined) return writeFileSync(path, after, { flag: 'wx' });
  const temp = path + '.' + randomUUID();
  try {
    writeFileSync(temp, after, { flag: 'wx', mode: lstatSync(path).mode });
    if (read(path) !== before) throw Error('Concurrent edit to ' + path);
    renameSync(temp, path);
  } finally {
    rmSync(temp, { force: true });
  }
}

function history(raw) {
  if (raw === undefined) return { version: 1, entries: [] };
  const log = JSON.parse(raw);
  if (log.version !== 1 || !Array.isArray(log.entries)) throw Error('Unknown evidence format.');
  const seen = new Set();
  for (const { line, supporters } of log.entries) {
    if (!known(line) || seen.has(line) || !Array.isArray(supporters) || !supporters.length)
      throw Error('Invalid instruction record.');
    seen.add(line);
    for (const proof of supporters) {
      if (![...fields, 'measure', 'target', 'protected'].every(key => known(proof[key])) ||
          !Array.isArray(proof.sessions) || proof.sessions.length < 6 ||
          !proof.sessions.every(hash => /^[a-f0-9]{32}$/.test(hash)) || !(proof.signals > 0))
        throw Error('Incomplete evidence. Keep the existing file.');
    }
  }

  return log;
}

function evidence(data, model, report) {
  const profile = data.profiles?.[model];
  if (!fields.every(key => known(profile?.[key]))) throw Error('Missing host, model, discovery or task for ' + model);
  const rounds = data.rounds.filter(round => round.model === model);
  const runs = rounds.flatMap(round => [...round.target, ...round.protected]);
  const measure = data.budget ? 'budget:' + data.budget.metric :
    data.activation ? 'activation:' + data.activation : data.action ? 'action:' + data.action : 'mistake:' + data.mistake;
  const proof = {
    ...Object.fromEntries(fields.map(key => [key, profile[key]])),
    measure,
    target: rounds[0].target[0].setup,
    protected: rounds[0].protected[0].setup,
    signals: report.signals,
    gains: report.gains,
    sessions: runs.map(run => fingerprint(run.session))
  };
  const independent = !report.incomplete && runs.every(run => run.result === 'pass') &&
    rounds.every(round => round.target.every(run =>
      (!data.activation || run.read) && (!data.action || run.performed)));

  return { proof, independent };
}

// Only the same graded request may resume a partially written pair.
// Use a unique name so two retries cannot both claim a dead writer's ticket.
function acquire(directory, request) {
  const ticket = join(directory, process.pid + '-' + randomUUID());
  try {
    mkdirSync(directory, { mode: 0o700 });
  } catch (error) {
    if (error.code !== 'EEXIST' || !lstatSync(directory).isDirectory()) throw error;
    const files = readdirSync(directory);
    const match = /^([1-9]\d*)-[a-f0-9-]{36}$/.exec(files[0]);
    if (files.length !== 1 || !match) throw Error('Unknown update in ' + directory);
    const old = join(directory, files[0]);
    const journal = JSON.parse(read(old));
    if (journal.request !== request) throw Error('Retry with the original graded input for ' + directory);
    try {
      process.kill(Number(match[1]), 0);
      throw Error('Another writer is active.');
    } catch (err) {
      if (err.code !== 'ESRCH') throw err;
    }
    renameSync(old, ticket);

    return { ticket, journal };
  }
  const journal = { request };
  writeFileSync(ticket, JSON.stringify(journal), { flag: 'wx', mode: 0o600 });

  return { ticket, journal };
}

function reconcile(path, data, result, retire, transaction) {
  const { line } = data;
  const file = path + '.evals.json';
  const before = read(path);
  const raw = read(file);
  const { ticket, journal } = transaction;
  const originalTicket = JSON.stringify(journal);
  const state = fingerprint(JSON.stringify([before, raw]));
  const resume = journal.partial === state;
  if (journal.partial && !resume && journal.start !== state && journal.end !== state)
    throw Error('Interrupted update. Check intervening edits before retrying.');
  transaction.keep = resume;
  const log = history(raw);
  let entry = log.entries.find(item => item.line === line);
  const lines = (before ?? '').split(/(?<=\n)/);
  const matches = lines.filter(value => value.trim() === line.trim());
  if (!entry && (retire || matches.length) && !resume) return 'kept';
  if (resume && (entry || retire || matches.length !== 1)) throw Error('Cannot recover this instruction.');
  if (entry && (matches.length !== 1 || matches[0].replace(/\r?\n$/, '') !== line))
    throw Error('The recorded line is missing, edited or duplicated.');
  const profiles = Object.entries(result.models).filter(([, report]) => report.outcome !== 'unknown' && (retire || report.signals));
  const evidenceById = new Map();
  for (const [model, report] of profiles) {
    const item = evidence(data, model, report);
    const id = identity(item.proof);
    if (evidenceById.has(id)) throw Error('Use one alias per profile.');
    evidenceById.set(id, item);
  }
  let effect = 'recorded';
  let after = before;
  if (retire && result.decision !== 'supported') {
    const keep = entry.supporters.filter(function retain(old) {
      const current = evidenceById.get(identity(old));

      return !current?.independent || current.proof.signals > 0 ||
        current.proof.sessions.some(hash => old.sessions.includes(hash));
    });
    if (keep.length === entry.supporters.length) return 'kept';
    entry.supporters = keep;
    effect = 'released';
    if (!keep.length) {
      log.entries = log.entries.filter(item => item !== entry);
      lines.splice(lines.indexOf(matches[0]), 1);
      after = lines.join('');
      effect = 'removed';
    }
  } else {
    if (!entry) {
      entry = { line, supporters: [] };
      log.entries.push(entry);
      const eol = before?.includes('\r\n') ? '\r\n' : '\n';
      const last = before?.split(/^## /m).at(-1);
      const table = last?.startsWith('Choose a skill' + eol) && /\|\s*$/.test(last);
      const handoff = last?.startsWith('Handoffs and corrections' + eol);
      const separator = before && (!before.endsWith('\n') || /\|\r?\n$/.test(before) || handoff) ? eol : '';
      const heading = table || handoff ? '## Project rules' + eol + eol : '';
      if (!resume) after = (before ?? '') + separator + heading + line + eol;
      effect = resume ? 'recovered' : before === undefined ? 'created' : 'appended';
    }
    for (const [id, { proof }] of evidenceById) {
      const previous = entry.supporters.find(old => identity(old) === id);
      if (!proof.signals) continue;
      if (previous) previous.sessions = [...new Set([...previous.sessions, ...proof.sessions])];
      else entry.supporters.push(proof);
    }
  }
  const next = JSON.stringify(log, null, 2) + '\n';
  history(next);
  if (resume && journal.end !== fingerprint(JSON.stringify([before, next])))
    throw Error('The reconstructed evidence differs from the interrupted update.');
  if (effect === 'created' || effect === 'appended') {
    journal.start = state;
    journal.partial = fingerprint(JSON.stringify([after, raw]));
    journal.end = fingerprint(JSON.stringify([after, next]));
    save(ticket, originalTicket, JSON.stringify(journal));
    save(path, before, after);
    transaction.keep = true;
  }
  save(file, raw, next);
  transaction.keep = false;
  if (effect === 'removed') save(path, before, after);

  return effect;
}

/**
 * Apply a graded instruction or release support after a matching retest.
 * @param {string[]} args CLI mode and target AGENTS.md path
 * @param {object} data Graded comparison with profiles
 * @param {object} result Score for this comparison
 * @returns {string} Effect on the project files
 * @throws {Error} If ownership or evidence cannot be verified
 */
export function update(args, data, result) {
  const [mode, path] = args;
  if (args.length !== 2 || !['--apply', '--retire'].includes(mode) || basename(path) !== 'AGENTS.md')
    throw Error('Use --apply or --retire with a path to AGENTS.md.');
  if (mode === '--apply' && result.decision !== 'supported') return 'kept';
  if (result.regressions.length) return 'kept';
  const lock = path + '.evals.lock';
  const transaction = acquire(lock, fingerprint(JSON.stringify([mode, data])));
  transaction.keep = Boolean(transaction.journal.partial);
  try {
    return reconcile(path, data, result, mode === '--retire', transaction);
  } finally {
    if (!transaction.keep) {
      rmSync(transaction.ticket);
      rmdirSync(lock);
    }
  }
}
