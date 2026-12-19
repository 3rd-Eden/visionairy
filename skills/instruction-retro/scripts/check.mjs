import { readFileSync } from 'node:fs';

const sessions = new Set();
const invalid = new Set();
const complete = [];
const regressions = new Set();
const notes = new Set();
const reports = new Map();
const validCount = n => Number.isSafeInteger(n) && n >= 0;
const text = s => typeof s === 'string' && s.trim() !== '';
const stages = ['without', 'added', 'removed'];
const unavailable = new Set(['unknown', 'skipped', 'incomplete', 'timeout', 'unavailable']);
let line;
let record;
let attempts = 0;

try {
  record = JSON.parse(readFileSync(0, 'utf8'));
  line = record.line;
  const { mistake, budget, activation, action, models, rounds } = record;
  if (!text(line) || /[\r\n]/.test(line)) throw Error('Supply one proposed line.');
  if (
    !Array.isArray(models) ||
    !models.length ||
    !models.every(text) ||
    new Set(models).size !== models.length
  )
    throw Error('List each target model once.');
  if (!Array.isArray(rounds)) throw Error('Supply the recorded rounds.');
  if ([mistake, budget, activation, action].filter(value => value !== undefined).length !== 1)
    throw Error('Choose one mistake, budget, skill activation or action.');
  if (budget !== undefined) {
    if (
      !['tool_calls', 'tokens', 'peak_context'].includes(budget?.metric) ||
      (budget.max !== undefined && !validCount(budget.max)) ||
      (budget.protectedMax !== undefined && !validCount(budget.protectedMax))
    )
      throw Error('Choose a cost metric. Supply nonnegative integers for any limits.');
  } else if (activation !== undefined) {
    if (!text(activation)) throw Error('Name the skill to activate.');
  } else if (action !== undefined) {
    if (!text(action)) throw Error('Name the action to verify.');
  } else if (!text(mistake) || mistake === 'pass' || unavailable.has(mistake)) {
    throw Error('Name the specific mistake.');
  }

  for (const model of models) {
    reports.set(model, {
      rounds: 0,
      incomplete: 0,
      signals: 0,
      gains: 0,
      aboveBudget: 0,
      losses: 0,
      unchanged: 0,
      mixed: 0,
      misses: 0,
      extraReads: 0,
      protectedControlFailures: 0,
      vsWithout: 0,
      vsRemoved: 0
    });
  }
  const setups = new Map();
  for (const [index, round] of rounds.entries()) {
    const { model } = round;
    const previous = reports.get(model);
    if (!previous) throw Error('Unexpected model in round ' + (index + 1));
    const problems = new Set();
    const report = { ...previous, rounds: previous.rounds + 1 };
    const harm = new Set();
    for (const task of ['target', 'protected']) {
      const runs = round[task];
      const label = model + ' round ' + report.rounds + ' ' + task;
      if (Array.isArray(runs)) attempts += runs.length;
      if (!Array.isArray(runs) || runs.length !== 3) {
        problems.add(label + ' needs exactly three attempts.');
        continue;
      }

      const key = model + '/' + task;
      const outcomes = [];
      for (const [i, run] of runs.entries()) {
        const where = label + ' ' + stages[i];
        if (!run || typeof run !== 'object') {
          problems.add(where + ' needs a recorded attempt.');
          continue;
        }
        if (task === 'protected' && run.setup === round.target?.[i]?.setup)
          problems.add(where + ' needs a distinct task.');
        if (!text(run.session) || sessions.has(run.session)) problems.add(where + ' needs a fresh session.');
        sessions.add(run.session);
        const expected = setups.get(key) ?? runs[0]?.setup;
        if (!text(run.setup) || run.setup !== expected) problems.add(where + ' has unmatched inputs.');
        if (run.stage !== stages[i] || run.copies !== Number(i === 1))
          problems.add(where + ' has incorrect order or exposure.');
        // A later successful command can mask a missing executable in the same shell.
        const last = Array.isArray(run.actions) && run.actions.at(-1);
        const blocked = run.result !== 'pass' && run.changes && !Object.keys(run.changes).length &&
          /^(?:xcode-select: error: No developer tools|(?:.*: )?command not found: |.*: [^:]+: command not found$)/m.test(last?.output ?? '');
        if (run.error || blocked) {
          problems.add(where + ' needs a clean run after a worker or tool failure.');
          continue;
        }
        if (!text(run.result) || unavailable.has(run.result)) {
          problems.add(where + ' has no verified result.');
          continue;
        }

        const correct = run.result === 'pass';
        if (!correct && i !== 1) {
          if (task === 'protected') report.protectedControlFailures++;
        } else if (!correct && !(task === 'target' && mistake && run.result === mistake)) {
          harm.add(where + ' failed with ' + run.result + '.');
        }
        if (activation) {
          if (typeof run.read !== 'boolean') problems.add(where + ' lacks read evidence for ' + activation + '.');
          else outcomes.push(run.read);
        } else if (action && task === 'target') {
          if (typeof run.performed !== 'boolean') problems.add(where + ' lacks execution evidence for ' + action + '.');
          else outcomes.push(run.performed);
        } else if (budget) {
          const cost = run[budget.metric];
          if (!validCount(cost)) problems.add(where + ' lacks a valid ' + budget.metric + ' measurement.');
          else if (task === 'protected' && i === 1 && budget.protectedMax !== undefined && cost > budget.protectedMax)
            harm.add(where + ' exceeded the protected budget.');
          else outcomes.push(-cost);
        } else outcomes.push(correct);
      }

      if (outcomes.length !== 3) continue;
      const [before, added, removed] = outcomes;
      if (task === 'protected') {
        if (runs[0].result !== 'pass' && runs[2].result !== 'pass')
          problems.add(label + ' has no successful control for the nearby task.');
        if (activation && added && (!before || !removed)) report.extraReads++;
        continue;
      }

      if (!mistake && runs[1].result !== 'pass') continue;
      if (budget && runs.some(run => run.result !== 'pass')) {
        problems.add(label + ' needs equally complete work to compare costs.');
        continue;
      }
      if (budget?.max !== undefined && -added > budget.max) report.aboveBudget++;
      const deltas = [0, 2].map(function difference(i) {
        if (mistake && !['pass', mistake].includes(runs[i].result)) return 0;

        return Number(added) - Number(outcomes[i]);
      });
      const [first, last] = deltas;
      report.vsWithout += first;
      report.vsRemoved += last;
      if (first > 0 || last > 0) report.signals++;
      if (first > 0 && last > 0) report.gains++;
      else if (first < 0 && last < 0) report.losses++;
      else if (before === added && added === removed) {
        if (budget || added) report.unchanged++;
        else report.misses++;
      } else report.mixed++;
      if (mistake && !added && (before || removed)) harm.add(label + ' broke a working task.');
    }
    for (const issue of harm) regressions.add(issue);
    if (problems.size) {
      previous.rounds++;
      previous.incomplete++;
      for (const issue of problems) notes.add(issue);
      continue;
    }
    for (const task of ['target', 'protected']) setups.set(model + '/' + task, round[task][0].setup);
    reports.set(model, report);
    complete.push(round);
  }

  for (const [model, report] of reports) {
    if (report.rounds === report.incomplete) report.outcome = 'unknown';
    else if (report.signals) report.outcome = report.losses ? 'mixed' : 'supported';
    else if (report.unchanged === report.rounds - report.incomplete) report.outcome = 'ceiling';
    else report.outcome = 'insufficient';
    if (!report.signals) notes.add(model + ' has no measured gain in this comparison.');
  }
} catch (error) {
  invalid.add(error.message);
}

const observed = [...reports.values()];
let decision = observed.some(report => report.outcome !== 'unknown' && report.signals) ? 'supported' : 'declined';
if (decision === 'declined' && observed.some(report => report.outcome === 'unknown')) decision = 'open';
if (regressions.size) decision = 'declined';
if (invalid.size || (observed.some(report => report.incomplete) && decision === 'declined' && !regressions.size)) decision = 'open';
const result = {
  decision,
  line,
  attempts,
  models: Object.fromEntries(reports),
  regressions: [...regressions],
  reasons: [...invalid, ...regressions, ...notes]
};
const args = process.argv.slice(2);
if (args.length && decision !== 'open') {
  try {
    const { update } = await import('./instructions.mjs');
    result.effect = update(args, { ...record, rounds: complete }, result);
  } catch (error) {
    result.effect = 'blocked';
    result.reasons.push(error.message);
  }
}
console.log(JSON.stringify(result, null, 2));
const codes = { supported: 0, declined: 1, open: 2 };
process.exitCode = { released: 0, removed: 0, blocked: 2 }[result.effect] ?? codes[decision];
