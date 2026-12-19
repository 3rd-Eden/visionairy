import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readToolCalls, skillActivation } from 'acp-evals';

export const destination = '.agents/skills/vision-and-scope';

export function shellRead(calls, updates, body) {
  return calls.find(call => {
    if (call.status !== 'completed' || call.kind !== 'execute') return false;
    if (!(call.input?.command ?? call.title ?? '').includes(destination + '/SKILL.md')) return false;
    const output = call.lines.map(line => updates[line - 1]?._meta?.terminal_output_delta?.data ?? '').join('');
    return output.replaceAll('\r', '').includes(body.trim());
  });
}

export function evidence(result) {
  const updates = readFileSync(join(result, 'events.jsonl'), 'utf8').trim().split('\n')
    .map(line => JSON.parse(line).params?.update);
  const listed = updates.some(event => event?.availableCommands?.some(command => command.name === '$vision-and-scope'));
  const calls = readToolCalls(result);
  const native = skillActivation(result, { skill: destination });
  const body = readFileSync(join(import.meta.dirname, '../SKILL.md'), 'utf8').split(/\n---\r?\n/)[1];
  const shell = shellRead(calls, updates, body);
  const line = native.event?.line ?? shell?.lines.at(-1);
  return { listed, line, status: line ? 'observed' : native.status };
}
