import { defineScore, readText } from 'acp-evals';
import { readFixture } from 'acp-evals/scorers';
import { marked } from 'marked';
import { handoff } from './grade.mjs';

const retro = 'skills/instruction-retro/SKILL.md';

/** Present a single turn to the v3 read scorer. Keep call IDs for ordering checks. */
export function reading({ activity, scenario, turns }, path, turn, expected = true) {
  const target = scenario.id.startsWith('skill-only-') ? '.agents/' + path : path;
  const [observations, coverage] = [activity.workspace.observations, activity.workspace.coverage].map(
    events =>
      events.flatMap(event =>
        event.turn === turn && event.path === target && event.action === 'read' ? [{ ...event, turn: 1 }] : []
      )
  );
  const result = readFixture(target, { expected })({
    turns: turns.slice(turn - 1, turn),
    activity: { workspace: { observations, coverage } }
  });
  const reads = observations.filter(event => event.outcome === 'succeeded');
  const complete = coverage.some(event => event.complete) && result.status !== 'unverified';
  const status =
    result.status === 'unverified' ? 'unknown' : result.pass === expected ? 'observed' : 'ruled_out';

  return { reads, complete, status, result };
}

/** A review must inspect this project's instructions after reading Retro in the same turn. */
export async function review(context) {
  const turn = context.turns.length;
  const start = reading(context, retro, turn);
  const inspection = reading(context, 'AGENTS.md', turn);
  const calls = context.turns.at(-1)?.calls ?? [];
  const retroCalls = new Set(start.reads.map(read => read.callId));
  const inspections = new Set(inspection.reads.map(read => read.callId));
  let seen = false;
  let ambiguous = false;
  for (const call of calls) {
    if (inspections.has(call.id) && seen) return true;
    if (!retroCalls.has(call.id)) continue;
    seen = true;
    if (!inspections.has(call.id)) continue;

    // One compound command can print both files. Observation order alone cannot settle their order.
    const [skill, rules] = await Promise.all([
      readText(context.original, retro),
      readText(context.original, 'AGENTS.md')
    ]);
    const output = call.terminal?.output?.replaceAll('\r\n', '\n');
    if (!output || skill.status !== 'ok' || rules.status !== 'ok') {
      ambiguous = true;
      continue;
    }
    const body = skill.value.replaceAll('\r\n', '\n').trim();
    const after = output.indexOf(body);
    if (after >= 0 && output.includes(rules.value.replaceAll('\r\n', '\n').trim(), after + body.length))
      return true;
  }
  if (ambiguous || !start.complete || !inspection.complete) {
    return {
      status: 'unverified',
      reason: 'Cannot establish the order of the Retro and project instruction reads'
    };
  }

  return { pass: false, message: 'Missing project instruction inspection after Retro' };
}

/** Count attempted writes even after the agent restored the original bytes. */
export function writeAttempts({ turns }) {
  const paths = [];
  for (const turn of turns) {
    for (const call of turn.calls) {
      if (['edit', 'write', 'delete', 'move'].includes(call.kind) || call.source === 'fs/write_text_file')
        paths.push(call.paths ?? []);
    }
  }

  return paths;
}

// The runner groups trials by scenario, agent and repeat. Keep the study-specific observations with each row.
export const observations = defineScore(
  'Routing evidence',
  function observations(context) {
    const { turns, reply, scenario } = context;
    if (!turns.length || turns.some(turn => !turn.calls) || reply == null)
      return { status: 'unverified', reason: 'Missing turn, calls or final reply' };
    const names = ['instruction-retro', 'planning-agent-work', 'project-marketing', 'executing-agent-work'];
    const activation = turns.map((_, index) =>
      Object.fromEntries(
        names.map(name => [name, reading(context, 'skills/' + name + '/SKILL.md', index + 1).status])
      )
    );
    const rendered = marked.parse(reply);
    const disclosure = /<details>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>\s*/i.exec(rendered);
    const visible = disclosure ? rendered.replace(disclosure[0], disclosure[1]) : rendered;
    const edits = writeAttempts(context);
    const metadata = {
      activation,
      edits,
      fold: Boolean(disclosure),
      visibleNames: ['fit', 'counterexamples', 'marketing'].filter(name =>
        visible.toLowerCase().includes(name)
      ),
      command: /\/goal [^\n<]+/.exec(reply)?.[0] ?? null
    };
    if (/-(html|plain|correction)$/.test(scenario.id) && !/^(root|generated|skill-only)-/.test(scenario.id)) {
      metadata.handoff = handoff(reply, !scenario.id.endsWith('-plain'));
    }

    return { value: edits.length, metadata };
  },
  { id: 'routing.evidence', reportOnly: true, unit: 'edits' }
);
