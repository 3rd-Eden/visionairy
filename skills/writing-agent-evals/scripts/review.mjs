import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

const hash = value => createHash('sha256').update(value).digest('hex');

function sample(report, limit, seed) {
  if (!Number.isSafeInteger(limit) || limit < 1 || !seed) throw Error('Supply a positive sample size and a seed.');
  const selected = report.rows.filter(row => row.selected);
  const complete = selected.filter(row => row.status === 'completed' && row.graded &&
    row.grader_setup_errors === 0 && row.total > 0 && row.evidence);
  if (!complete.length) throw Error('No selected trial has a complete grade and evidence.');
  const rank = row => hash(JSON.stringify([seed, row.id]));
  complete.sort((a, b) => rank(a).localeCompare(rank(b)));
  const random = complete.slice(0, limit);
  const targeted = complete.slice(limit).filter(row => row.failed || row.attempts.length > 1).slice(0, limit);
  return { limit, seed, excluded: selected.length - complete.length,
    random: random.map(blank), targeted: targeted.map(blank) };
}

function blank({ id, evidence }) {
  return { id, evidence, decision: null, note: '', category: '' };
}

function summarize(batch, rows) {
  const counts = { pending: 0, unknown: 0, caught: 0, missed: 0, false_alarm: 0, correct_pass: 0 };
  const categories = new Map();
  const disagreements = [];
  for (const { id, decision, category, note } of batch) {
    if (decision === null || decision === 'unknown') {
      counts[decision ?? 'pending']++;
      continue;
    }
    if (!['pass', 'fail'].includes(decision) || !note.trim() || (decision === 'fail' && !category.trim())) {
      throw Error(`Check the decision, evidence note and failure category for ${id}.`);
    }
    const flagged = rows.get(id).failed > 0;
    if (decision === 'fail') {
      counts[flagged ? 'caught' : 'missed']++;
      const key = category.trim();
      if (!categories.has(key)) categories.set(key, []);
      categories.get(key).push(id);
    } else counts[flagged ? 'false_alarm' : 'correct_pass']++;
    if (flagged !== (decision === 'fail')) disagreements.push(id);
  }
  return { ...counts, disagreements, categories: Object.fromEntries(categories) };
}

try {
  const [command, path, arg, seed, ...extra] = process.argv.slice(2);
  if (extra.length || !path || !arg || !(['sample', 'summary'].includes(command)) ||
      (command === 'summary' && seed !== undefined)) {
    throw Error('Use sample REPORT SIZE SEED or summary REPORT REVIEW.');
  }
  const raw = readFileSync(path, 'utf8');
  const report = JSON.parse(raw);
  const digest = hash(raw);
  const review = command === 'sample' ? { limit: Number(arg), seed } : JSON.parse(readFileSync(arg, 'utf8'));
  const expected = { digest, ...sample(report, review.limit, review.seed) };
  if (command === 'sample') {
    console.log(JSON.stringify(expected, null, 2));
  } else {
    const identity = { ...review, random: review.random.map(blank), targeted: review.targeted.map(blank) };
    if (!isDeepStrictEqual(identity, expected)) throw Error('The review does not match the report or sample.');
    const rows = new Map(report.rows.map(row => [row.id, row]));
    console.log(JSON.stringify({ excluded: review.excluded,
      random: summarize(review.random, rows), targeted: summarize(review.targeted, rows) }, null, 2));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
