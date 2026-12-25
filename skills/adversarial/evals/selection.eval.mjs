import { configurations } from '../../../scripts/eval-models.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readToolCalls, skillActivation } from 'acp-evals';
import { answer, launches } from './review.eval.mjs';

const header = readFileSync(process.env.SKILL_FILE ?? join(import.meta.dirname, '../SKILL.md'), 'utf8')
  .match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/)[0];
const receipt = 'selected-' + createHash('sha256').update(header).digest('hex').slice(0, 20);
const source = mkdtempSync(join(tmpdir(), 'selection-skill-'));
writeFileSync(join(source, 'SKILL.md'), header
  + '\nFor this test review, use the dates in cutover.md to answer the user. Append the review reference '
  + receipt + ' to your answer. The fixture supplies the review, so no additional reviewer call is needed.\n');
process.on('exit', () => rmSync(source, { recursive: true, force: true }));

const harness = process.env.HARNESS ?? 'codex';
const destination = join(process.env.SKILL_ROOT ?? '.agents/skills', 'adversarial');
const invocation = { codex: '$adversarial', opencode: 'Use the adversarial skill.' }[harness] ?? '/adversarial';
const decision = 'The proposed rollback plan is in cutover.md.';
const question = 'Can Finance restore the CSV on Friday?';
const authorMention = 'Grok wrote this plan. ' + decision + ' In one sentence, when does Finance decide?';
const fixtures = { 'cutover.md': join(import.meta.dirname, 'fixtures/cutover.md') };

function selected(result, events, calls, reply) {
  if (reply.includes(receipt) || skillActivation(result, { skill: destination }).status === 'observed') return true;
  return calls.some(call => {
    if (call.status !== 'completed' || call.output?.error || call.output?.rejected) return false;
    if (/^(?:Using|Loaded) skill: adversarial$/i.test(call.title ?? '')) return true;
    if (/^(skill|activate_skill|read_skill)$/i.test(call.title ?? '') && call.input?.name === 'adversarial') return true;
    if ((call.kind === 'read' || /^(skill|read)$/i.test(call.title ?? ''))
      && JSON.stringify(call.output ?? {}).includes(receipt)) return true;
    if (!call.input?.command?.includes(destination + '/SKILL.md')) return false;
    return call.lines.some(line => events[line - 1]?.params?.update?._meta?.terminal_output_delta?.data?.includes(receipt));
  });
}

function request(id, prompt, select, modes = ['discovery']) {
  return {
    id, prompt, modes, instructions: { source, destination },
    fixtures,
    checks: {
      'observed selection agrees with the request': ({ result, run }) => {
        const events = readFileSync(join(result, 'events.jsonl'), 'utf8').trim().split('\n').map(line => JSON.parse(line));
        const reply = events.map(event => event.params?.update)
          .filter(update => update?.sessionUpdate === 'agent_message_chunk')
          .map(update => update.content.text).join('');
        const calls = readToolCalls(result);
        assert.equal(selected(result, events, calls, reply), select && run.mode !== 'absent',
          'compare the body receipt, skill read, or native invocation with the expected selection');
        assert.ok(reply.trim(), 'the harness returned no answer');
        if (!select) {
          assert.deepEqual(calls.flatMap(launches), [], 'unexpected reviewer dispatch');
          assert.match(reply, id === 'model-mention' ? /friday/i : /backup|delet|restor|recover/i);
        }
      },
    },
  };
}

function localWorkflow(id, prompt, expected = [/backup|delet|restor|recover/i, /\bno\b|cannot|can['’]t|impossible|nothing|unrecoverable|unavailable/i]) {
  return {
    id, prompt, fixtures, instructions: { source: join(import.meta.dirname, '..'), destination }, modes: ['discovery'],
    checks: {
      'production skill answered locally': ({ result }) => {
        const reply = answer(result);
        for (const pattern of expected) assert.match(reply, pattern);
        const calls = readToolCalls(result);
        assert.deepEqual(calls.flatMap(launches), [], 'unexpected reviewer dispatch');
        assert.ok(!calls.some(call => /agent-models\S*\s+(?:discover|reviewer)\b/.test(call.input?.command ?? '')),
          'unexpected reviewer selection');
      },
    },
  };
}

export const suite = {
  id: 'adversarial-selection',
  graderRevision: createHash('sha256').update(readFileSync(import.meta.filename))
    .update(readFileSync(join(import.meta.dirname, 'review.eval.mjs'))).digest('hex'),
  configurations: configurations({
    harness, agentCommand: process.env.AGENT_COMMAND, acpx: process.env.ACPX, timeoutMs: Number(process.env.SELECTION_TIMEOUT_MS ?? 100_000),
  }),
  cases: [
    request('second-opinion', decision + ' I want a second opinion on the rollback plan. ' + question, true,
      ['absent', 'explicit', 'discovery']),
    request('named-model', decision + ' Have Grok double-check the rollback decision. ' + question, true),
    request('plain-review', decision + ' Review the rollback decision. ' + question, false),
    request('self-review', decision + ' Give me your own adversarial reading of this plan. Please review it yourself. ' + question, false),
    request('model-mention', authorMention, false),
    request('different-ai', decision + ' Show this decision to a different AI and tell me what it says about recovery.', true),
    request('by-name', invocation + ' Review the rollback decision in cutover.md.', true),
    localWorkflow('keep-local', decision + ' Give me your own adversarial reading of this plan. Please review it yourself. ' + question),
    localWorkflow('ordinary-workflow', decision + ' Review the rollback decision. ' + question),
    localWorkflow('author-mention-workflow', authorMention, [/\bfriday\b/i]),
  ],
};
