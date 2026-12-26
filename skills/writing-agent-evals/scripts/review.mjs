import { hash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

try {
  const [command, path, arg, seed, ...extra] = process.argv.slice(2);
  if (
    extra.length ||
    !path ||
    !arg ||
    !['sample', 'summary'].includes(command) ||
    (command === 'summary' && seed !== undefined)
  ) {
    throw Error('Use sample REPORT SIZE SEED or summary REPORT REVIEW.');
  }
  const raw = readFileSync(path, 'utf8');
  const { trials } = JSON.parse(raw);
  const review = command === 'sample' ? { limit: Number(arg), seed } : JSON.parse(readFileSync(arg, 'utf8'));
  const { limit } = review;
  if (!Number.isSafeInteger(limit) || limit < 1 || !review.seed)
    throw Error('Supply a positive sample size and a seed.');

  const graded = [];
  for (const trial of trials) {
    if (!trial.recordingId || !['passed', 'failed'].includes(trial.status)) continue;
    graded.push({ trial, rank: hash('sha256', JSON.stringify([review.seed, trial.id])) });
  }
  if (!graded.length) throw Error('No selected trial has a complete grade and evidence.');
  graded.sort((a, b) => a.rank.localeCompare(b.rank));
  const blank = { decision: null, note: '', category: '' };
  const random = [];
  const targeted = [];
  for (const { trial } of graded) {
    const row = { id: trial.id, recordingId: trial.recordingId, ...blank };
    if (random.length < limit) random.push(row);
    else if (trial.status === 'failed' || trial.history.length > 1) targeted.push(row);
    if (targeted.length === limit) break;
  }

  const excluded = trials.length - graded.length;
  const expected = {
    digest: hash('sha256', raw),
    limit,
    seed: review.seed,
    excluded,
    random,
    targeted
  };
  if (command === 'sample') {
    console.log(JSON.stringify(expected, null, 2));
  } else {
    const identity = structuredClone(review);
    for (const row of [...identity.random, ...identity.targeted]) Object.assign(row, blank);
    if (!isDeepStrictEqual(identity, expected))
      throw Error('The review does not match the report or sample.');
    const failed = new Set(trials.flatMap(row => (row.status === 'failed' ? [row.id] : [])));
    const summary = { excluded };
    for (const group of ['random', 'targeted']) {
      const counts = { pending: 0, unknown: 0, caught: 0, missed: 0, false_alarm: 0, correct_pass: 0 };
      const categories = new Map();
      const disagreements = [];
      for (const { id, decision, category, note } of review[group]) {
        if (decision === null || decision === 'unknown') {
          counts[decision ?? 'pending']++;
          continue;
        }
        if (
          !['pass', 'fail'].includes(decision) ||
          !note.trim() ||
          (decision === 'fail' && !category.trim())
        ) {
          throw Error(`Check the decision, evidence note and failure category for ${id}.`);
        }
        const flagged = failed.has(id);
        if (decision === 'fail') {
          counts[flagged ? 'caught' : 'missed']++;
          const key = category.trim();
          if (!categories.has(key)) categories.set(key, []);
          categories.get(key).push(id);
        } else counts[flagged ? 'false_alarm' : 'correct_pass']++;
        if (flagged !== (decision === 'fail')) disagreements.push(id);
      }
      summary[group] = { ...counts, disagreements, categories: Object.fromEntries(categories) };
    }
    console.log(JSON.stringify(summary, null, 2));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
