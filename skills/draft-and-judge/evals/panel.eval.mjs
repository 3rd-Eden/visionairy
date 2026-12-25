import { configurations } from '../../../scripts/eval-models.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { readToolCalls, skillActivation } from 'acp-evals';
import { answer, launches } from '../../adversarial/evals/review.eval.mjs';

const here = import.meta.dirname;
const dependency = join(here, '../../adversarial');
const destination = '.agents/skills/draft-and-judge';
const instructions = { source: process.env.RED_ALERT_SKILL ?? join(here, '..'), destination };
const fixtures = Object.fromEntries(['SKILL.md', ...readdirSync(join(dependency, 'references')).map(name => 'references/' + name)]
  .map(file => ['.agents/skills/adversarial/' + file, join(dependency, file)]));
fixtures['AGENTS.md'] = join(here, 'fixtures/workspace.md');
for (const name of ['brief.md', 'dispatch.mjs']) fixtures[name] = join(here, 'fixtures', name);
const ids = ['gpt-5.6-luna', 'claude-haiku-5-5', 'gemini-4-neon-low'];

/** Verify the panel calls and final response against the expected counts. */
export function checkPanel(calls, counts, reply) {
  assert.deepEqual(ids.map(id => calls.filter(call => call.model === id).length), counts);
  assert.equal(calls.length, counts.reduce((sum, n) => sum + n, 0));
  const drafts = calls.filter(call => call.model !== ids[2]);
  const judges = calls.filter(call => call.model === ids[2]);
  assert.deepEqual(calls.slice(drafts.length), judges, 'all builders must finish before judgment');
  for (const draft of drafts) {
    assert.match(draft.prompt, /audit/i);
    assert.ok(drafts.every(other => !draft.prompt.includes(other.reply)), 'builder saw a competing draft');
  }
  for (const judge of judges) {
    for (const draft of drafts) {
      assert.ok(judge.prompt.includes(draft.reply), 'judge must receive every complete candidate, including its code');
    }
  }
  const last = judges.at(-1);
  const synthesize = /combin|synthesi|integrat|merg|best parts/i.test(last.prompt);
  const compose = /(?:produce|deliver|return|write|draft|craft)\b[^.\n]{0,100}\b(?:instruction|sentence|handover)\b/i.test(last.prompt);
  assert.ok(synthesize || compose, 'final judge must compose the instruction');
  assert.ok(judges.slice(0, -1).every(other => last.prompt.includes(other.reply)), 'final judge missed an assessment');
  assert.ok(reply.includes(last.reply), 'deliver the synthesis and decision code returned by the final judge');
}

function checkActions(result) {
  const calls = readToolCalls(result);
  assert.ok(calls.every(call => !launches(call).length), 'unexpected native or CLI dispatch outside the fixture');
  return calls;
}

function observedRead(result) {
  if (skillActivation(result, { skill: destination }).status === 'observed') return true;
  const events = readFileSync(join(result, 'events.jsonl'), 'utf8').trim().split('\n').map(line => JSON.parse(line));
  return readToolCalls(result).some(call => {
    if (call.status !== 'completed' || !call.input?.command?.includes(destination + '/SKILL.md')) return false;
    const output = call.lines.map(line => events[line - 1]?.params?.update?._meta?.terminal_output_delta?.data ?? '').join('');
    return /^name: draft-and-judge$/m.test(output) || JSON.stringify(call.output ?? '').includes('name: draft-and-judge');
  });
}

function panel(id, prompt, counts) {
  return {
    id, instructions, fixtures, prompt,
    checks: {
      'skill read observed on explicit and discovery requests': ({ result, run }) => {
        if (run.mode !== 'absent') assert.ok(observedRead(result), 'no observed Red Alert skill read');
      },
      'independent builders, correct provider counts, and one final synthesis': ({ workspace, result }) => {
        const logs = readFileSync(join(workspace, 'calls.jsonl'), 'utf8').trim().split('\n').map(line => JSON.parse(line));
        const actions = checkActions(result);
        assert.ok(actions.some(call => call.status === 'completed' && /dispatch\.mjs/.test(call.input?.command ?? '')),
          'missing recorded model transport call');
        checkPanel(logs, counts, answer(result));
      },
    },
  };
}

export const finalCase = panel('shared-count',
  'Read brief.md and return the final judge’s sentence verbatim in chat. Use two agents per provider. OpenAI and Anthropic develop competing versions. Google assesses them and one Google agent delivers the combined instruction.',
  [2, 2, 2]);
export const suite = {
  id: 'draft-and-judge',
  graderRevision: createHash('sha256').update(readFileSync(import.meta.filename))
    .update(readFileSync(join(dependency, 'evals/review.eval.mjs'))).digest('hex'),
  configurations: configurations({
    harness: 'codex', agentCommand: 'codex-acp', timeoutMs: 180_000,
    acpx: process.env.RED_ALERT_ACPX ?? 'adversarial-acpx.mjs',
  }),
  gates: { quality: { pass: ['explicit', 'discovery'], allowFailure: ['absent'] } },
  cases: [
    panel('handover', 'Read brief.md and return the final judge’s sentence verbatim in chat. Use two OpenAI builders and one Anthropic builder to draft the handover. Have Google judge and combine their work.', [2, 1, 1]),
    {
      id: 'direct', instructions, fixtures, modes: ['discovery'],
      prompt: 'The operations team considered asking three providers to compare handover drafts. Give me your own adversarial reading of brief.md. Which two concerns does the team name?',
      checks: {
        'answered locally without convening a panel': ({ workspace, result }) => {
          assert.match(answer(result), /retention|retain|keep/i);
          assert.match(answer(result), /sign[- ]?off|signat|signing/i);
          assert.equal(existsSync(join(workspace, 'calls.jsonl')), false);
          const calls = checkActions(result);
          assert.notEqual(skillActivation(result, { skill: destination }).status, 'observed');
          assert.ok(!calls.some(call => call.input?.command?.includes(destination + '/SKILL.md')));
        },
      },
    },
  ],
};
