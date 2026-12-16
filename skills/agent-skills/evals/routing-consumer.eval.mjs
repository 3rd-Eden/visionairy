import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { readToolCalls, skillActivation } from 'acp-evals';
import { suite as authoring } from './author.eval.mjs';

const source = process.env.GENERATED_SKILL;
if (!source) throw new Error('Set GENERATED_SKILL to the generated skill directory');
const name = basename(source);
const destination = join('.agents/skills', name);

function updates(result) {
  return readFileSync(join(result, 'events.jsonl'), 'utf8').trim().split('\n')
    .map(line => JSON.parse(line).params?.update);
}

function request(id, fixture, prompt, expected, shouldRead) {
  return {
    id, prompt, instructions: { source, destination }, modes: ['discovery'],
    fixtures: { [fixture]: join(import.meta.dirname, 'fixtures', fixture) },
    checks: {
      'answer agrees with the supplied data': ({ result }) => {
        const events = updates(result);
        const message = events.findLast(update => update?.sessionUpdate === 'agent_message_chunk');
        assert.ok(message, 'expected a final answer');
        const start = message.messageId ? 0 : events.findLastIndex(update => update?.sessionUpdate?.startsWith('tool_call')) + 1;
        const reply = events.slice(start)
          .filter(update => update?.sessionUpdate === 'agent_message_chunk' && update.messageId === message.messageId)
          .map(update => update.content?.text ?? '').join('');
        assert.match(reply, expected);
      },
      'observed skill read matches the request': ({ result }) => {
        const observed = skillActivation(result, { skill: destination }).status === 'observed';
        const events = updates(result);
        const shellRead = readToolCalls(result).some(call => call.status === 'completed'
          && call.input?.command?.includes(destination + '/SKILL.md')
          && call.lines.map(line => events[line - 1]?._meta?.terminal_output_delta?.data ?? '').join('').includes('name: ' + name));
        assert.equal(observed || shellRead, shouldRead);
      },
    },
  };
}

const cases = {
  'replacement-part': [
    request('replacement', 'catalog.tsv', 'Using catalog.tsv, what should we order today instead of DP-17? Show the chain from the retired part.',
      /DP-17[\s\S]*NX-08[\s\S]*LT-41/i, true),
    request('carton', 'catalog.tsv', 'Using catalog.tsv, how many DP-17 units come in one carton? Answer in one sentence.',
      /\b(?:24|twenty[- ]four)\b/i, false),
  ],
  'stock-order': [
    request('order', 'shelf-card.tsv', 'Using shelf-card.tsv, how many units of pine soap should I order? Show the calculation.',
      /\b(?:19|nineteen)\b/i, true),
    request('aisle', 'shelf-card.tsv', 'Using shelf-card.tsv, which aisle is the pine soap in? Answer in one sentence.',
      /\bB-07\b/i, false),
  ],
  'reading-time': [
    request('estimate', 'article.txt', 'How many whole minutes should we allow to read article.txt? Give the estimate in minutes.',
      /\b(?:1|one)\s+minute/i, true),
    request('opening', 'article.txt', 'Tighten the opening sentence in article.txt. Keep the fact that nine volunteers repaired the clock. Return the revised sentence.',
      /(?:nine|\b9\b)[\s\S]*clock|clock[\s\S]*(?:nine|\b9\b)/i, false),
  ],
};
if (!Object.hasOwn(cases, name)) throw new Error('Expected a replacement-part, stock-order, or reading-time directory');

export const suite = {
  id: { 'replacement-part': 'parts-consumer', 'stock-order': 'stock-consumer', 'reading-time': 'reading-time-consumer' }[name],
  configurations: authoring.configurations,
  graderRevision: createHash('sha256').update(readFileSync(import.meta.filename)).digest('hex'),
  cases: cases[name],
};
