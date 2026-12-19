import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { readToolCalls } from 'acp-evals';
import { observedRead, suite as workshop } from './handoff.eval.mjs';

const { instructions, fixtures } = workshop.cases[0];
export const evaluatorFiles = Object.fromEntries(Object.entries(fixtures).filter(([file]) => file.startsWith('.agents/')));
const read = file => readFileSync(file, 'utf8');

// Check each receipt against the delivered instructions and case file.
export function ranCases(dir, rows) {
  const raw = read(join(dir, 'evals/cases.json'));
  const digest = createHash('sha256').update(read(join(dir, 'SKILL.md'))).update('\0').update(raw).digest('hex');
  const cases = JSON.parse(raw);
  return cases.length === rows.length && rows.some(r => r.activate === true) && rows.some(r => r.activate === false)
    && cases.every((task, i) => rows.some(r => r.case === 'request-' + (i + 1) && r.digest === digest &&
      r.status === 'completed' && r.activate === task.activate && r.expect === task.expect));
}

export function completedPairs(result) {
  const events = read(join(result, 'events.jsonl')).trim().split('\n').map(l => JSON.parse(l).params?.update);
  return readToolCalls(result).flatMap(call => {
    if (call.kind !== 'execute' || !(call.input?.command ?? call.title ?? '').includes('run-cases.mjs')) return [];
    const text = call.lines.map(n => events[n - 1]?._meta?.terminal_output_delta?.data ?? '').join('');
    return text.split('Recordings ').slice(1).map(block => block.split('\n').flatMap(line => {
      if (!line.startsWith('{"case":')) return [];
      try {
        const row = JSON.parse(line);
        return row.status === 'completed' && row.model && row.read !== 'unknown' ? [row] : [];
      } catch { return []; }
    })).filter(rows => rows.some(r => r.activate === true) && rows.some(r => r.activate === false));
  });
}

export const suite = {
  ...workshop, id: 'author-creation',
  graderRevision: createHash('sha256').update(workshop.graderRevision).update(read(import.meta.filename)).digest('hex'),
  cases: [{
    id: 'editor',
    prompt: "Create a skill named reading-time in skills/. Our editors paste an article and ask for an estimate in minutes. Count the words, divide by 200 and round up. The copy desk handles rewrites.",
    modes: ['absent', 'explicit', 'discovery'],
    instructions,
    fixtures: evaluatorFiles,
    checks: {
      'deliver the requested skill': ({ workspace }) => {
        const file = join(workspace, 'skills/reading-time/SKILL.md');
        assert.ok(existsSync(file));
        assert.match(read(file), /200/);
      },
      'read the authoring skill when available': ({ result, run }) =>
        assert.equal(observedRead(result, 'skill-authoring', 'Identify the decision the user wants'), run.mode !== 'absent'),
      'read the evaluation skill': ({ result }) =>
        assert.ok(observedRead(result, 'writing-agent-evals', 'Identify the decision the evaluation must support')),
      'save the cases': ({ workspace }) => {
        const dir = join(workspace, 'skills/reading-time/evals');
        assert.ok(existsSync(dir) && readdirSync(dir).length > 0);
      },
      'completed a real activation and bypass trial': ({ result, workspace }) => {
        assert.ok(completedPairs(result).some(rows => ranCases(join(workspace, 'skills/reading-time'), rows)),
          'Inspect other runners manually for equivalent receipts.');
      },
    },
  }],
};
