import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { replaySuite } from 'acp-evals';
import { answer } from '../../adversarial/evals/review.eval.mjs';
import { availableNames } from '../scripts/availability.mjs';
import { suggestions, suite } from './names.eval.mjs';

const read = file => JSON.parse(readFileSync(file, 'utf8'));

// Two writers can give the same name different meanings. Preserve each distinct explanation.
const key = ({ name, story }) => JSON.stringify([name, story]);

/**
 * Apply the same live npm check to both arms before presenting or scoring a ballot.
 * @param {Array<object>} trials Private drafts from the recorded comparison.
 * @returns {Promise<Array<object>>} Eligible choices and counts of excluded drafts.
 * @throws {Error} If registry evidence is incomplete.
 */
export async function screen(trials) {
  const names = trials.flatMap(trial => trial.options?.map(option => option.name) ?? []);
  const eligible = await availableNames(names);

  return trials.map(function restrictOptions(trial) {
    if (!trial.options) return trial;
    const options = trial.options.filter(option => eligible.has(option.name));

    return { ...trial, options, excluded: trial.options.length - options.length };
  });
}

function candidates(trials) {
  return Array.from(Map.groupBy(trials, trial => trial.prompt), function uniqueChoices([prompt, group]) {
    const options = new Map();
    for (const trial of group) {
      for (const option of trial.options ?? []) options.set(key(option), option);
    }

    return { prompt, options };
  });
}

/**
 * Hide source and frequency when presenting the verified options for each brief.
 * @param {Array<object>} trials Results of screen().
 * @returns {Array<object>} Shuffled options with space for a reviewer decision.
 */
export function ballot(trials) {
  return candidates(trials).map(function anonymize({ prompt, options }) {
    const shuffled = Array.from(options.values(), option => [randomUUID(), option]).sort();

    return { prompt, options: shuffled.map(([, { name, story }]) => ({ name, story, keep: null })) };
  });
}

/**
 * Match votes to the verified lists and credit each list with a retained name.
 * @param {Array<object>} trials Results of screen().
 * @param {Array<object>} votes The reviewer's completed ballot.
 * @returns {Array<object>} Lists with decisions, including unresolved results.
 * @throws {Error} If the ballot changed or a vote is missing.
 */
export function reveal(trials, votes) {
  const groups = new Map(votes.map(({ prompt, options }) => [prompt, options]));
  const expected = candidates(trials);
  assert.equal(votes.length, expected.length, 'Changed brief count');
  for (const { prompt, options } of expected) {
    const choices = groups.get(prompt);
    assert.ok(choices, 'Missing brief');
    assert.deepEqual(choices.map(key).sort(), [...options.keys()].sort(), 'Changed choices');
    assert.ok(choices.every(c => [true, false, 'unsure'].includes(c.keep)), 'Incomplete review');
  }

  return trials.map(function creditList({ prompt, options, ...trial }) {
    const marks = options?.map(option => groups.get(prompt).find(c => key(c) === key(option)).keep);
    const kept = !marks ? null : marks.includes(true) ? true : marks.includes('unsure') ? null : false;

    return { ...trial, options, kept };
  });
}

/**
 * Count paired outcomes for each brief across repeats.
 * @param {Array<object>} lists Scored lists from reveal().
 * @returns {object} Outcome counts indexed by model and case ID.
 */
export function compare(lists) {
  const counts = {};
  for (const [id, group] of Map.groupBy(lists, list => list.model ? list.model + '/' + list.case_id : list.case_id)) {
    const totals = { both: 0, skillOnly: 0, withoutOnly: 0, neither: 0, unresolved: 0 };
    for (const pair of Map.groupBy(group, list => list.repeat).values()) {
      const withSkill = pair.find(list => list.mode === 'discovery')?.kept;
      const without = pair.find(list => list.mode === 'absent')?.kept;
      if (withSkill == null || without == null) totals.unresolved++;
      else if (withSkill && without) totals.both++;
      else if (withSkill) totals.skillOnly++;
      else if (without) totals.withoutOnly++;
      else totals.neither++;
    }
    counts[id] = totals;
  }

  return counts;
}

/**
 * Read private drafts from selected recordings and preserve missing results.
 * @param {string} recordings Directory with ACP results.
 * @param {object} [comparison] Suite that produced the recordings.
 * @param {object} [filter] Same selection used during capture.
 * @returns {Promise<Array<object>>} Drafts for the coordinator to screen.
 * @throws {Error} If the recording cannot be replayed.
 */
export async function collect(recordings, comparison = suite, filter) {
  const { rows } = await replaySuite(comparison, { recordings, filter });
  const trials = [];
  for (const row of rows) {
    if (!row.selected) continue;
    const { case_id, repeat, mode, evidence, status } = row;
    const prompt = comparison.cases.find(c => c.id === case_id).prompt;
    const result = evidence && join(recordings, evidence);
    const complete = status === 'completed' && result && row.graded && !row.grader_setup_errors && !row.failed &&
      read(join(result, 'run.json')).model_confirmed === row.model;
    trials.push({ model: row.model, case_id, repeat, mode, prompt, status, evidence, options: complete ? suggestions(answer(result)) : null });
  }

  return trials;
}

if (import.meta.main) {
  const [recordings, review] = process.argv.slice(2);
  const trials = await screen(await collect(recordings));
  const lists = review && reveal(trials, read(review));
  console.log(JSON.stringify(lists ? { counts: compare(lists), lists } : ballot(trials), null, 2));
}
