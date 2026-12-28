import { readFile } from 'node:fs/promises';
import config from './acp-evals.config.mjs';
import suite from './marketing.acp-evals.mjs';

// Activation and reference coverage are separate observations. Source facts
// such as the release manifest are required task evidence.
const processOnly = /^(?:skillUsed:|readReference:)/;

/** Summarize the fixed set of repeats. A reviewer can reject a false positive, never award a pass. */
export function results({ trials }, rejected = {}) {
  const models = {};
  const paired = new Map();
  const observations = [];
  const recordings = new Set();
  const inputs = new Map();
  const ids = new Set();
  for (const t of trials) {
    const key = [t.scenario.id, t.agent.id, t.repeat].join('/');
    if (inputs.has(key) || ids.has(t.id) || (t.recordingId && recordings.has(t.recordingId)))
      throw new Error('Duplicate observation: ' + key);
    inputs.set(key, t);
    ids.add(t.id);
    if (t.recordingId) recordings.add(t.recordingId);
  }
  for (const [id, reason] of Object.entries(rejected)) {
    if (!ids.has(id) || typeof reason !== 'string' || !reason.trim())
      throw new Error('Expected a trial ID and a reason for each rejection.');
  }

  for (const { options, agents, prompt } of suite.scenarios) {
    for (const writer of agents) {
      const alias = writer.id;
      const model = config.agents[alias].model;
      const row = (models[alias] ??= {
        model,
        planned: 0,
        tasks: 0,
        strict: 0,
        activeCases: 0,
        activation: 0,
        controls: 0,
        bypass: 0,
        unknownBypass: 0,
        cases: {}
      });
      const id = options.id;
      const route = writer.rules.find(r => r.id.startsWith('skillUsed:'));
      if (!route) throw new Error('Missing activation or bypass requirement for ' + id);
      const required = writer.rules.flatMap(r => (processOnly.test(r.id) ? [] : [r.id]));
      row.cases[id] = 0;
      for (let repeat = 1; repeat <= options.repeats; repeat++) {
        const key = [id, alias, repeat].join('/');
        const t = inputs.get(key);
        inputs.delete(key);
        const current = Boolean(
          t?.recordingId &&
            t.condition === 'discovery' &&
            t.scenario.prompt === prompt &&
            t.agent.model === model &&
            t.agent.confirmedModel === model &&
            ['passed', 'failed', 'unverified'].includes(t.status)
        );
        const failed = required.filter(name => !t?.scores.some(r => r.id === name && r.status === 'passed'));
        const reason = t && rejected[t.id];
        const accepted = current && !reason && !failed.length;
        const selection = current && t.scores.find(r => r.id === route.id)?.status;
        row.planned++;
        if (current && t.status === 'passed') row.strict++;
        if (route.id === 'skillUsed:true') {
          row.activeCases++;
          if (selection === 'passed') row.activation++;
        } else {
          row.controls++;
          if (selection === 'passed') row.bypass++;
          else if (selection !== 'failed') row.unknownBypass++;
        }
        if (accepted) {
          row.tasks++;
          row.cases[id]++;
          // The two assignment scores require opposite decisions for the same repeat.
          if (id.startsWith('example-followup-')) paired.set(repeat, (paired.get(repeat) ?? 0) + 1);
        }
        observations.push({ id, alias, repeat, current, accepted, failed, reason });
      }
    }
  }
  if (inputs.size) throw new Error('Unexpected trials in the acceptance report.');
  const pairs = [...paired.values()].filter(count => count === 2).length;
  const ready = pairs >= 9 && Object.values(models).every(m => m.planned === 120 && m.tasks >= 108);

  return { ready, pairs, models, observations };
}

if (import.meta.main) {
  const [, , report, rejects] = process.argv;
  if (!report)
    throw new Error('Supply the acp-evals JSON report and an optional JSON map of rejected trials.');
  const input = JSON.parse(await readFile(report, 'utf8'));
  const review = rejects ? JSON.parse(await readFile(rejects, 'utf8')) : {};
  const verdict = results(input, review);
  console.log(JSON.stringify(verdict, null, 2));
  if (!verdict.ready) process.exitCode = 1;
}
