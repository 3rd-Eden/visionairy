#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const client = spawn(
  process.execPath,
  [fileURLToPath(import.meta.resolve('acpx')), ...process.argv.slice(2)],
  {
    stdio: ['inherit', 'pipe', 'inherit']
  }
);
const finished = once(client, 'close');
const launches = new Map();

for await (const line of createInterface({ input: client.stdout, crlfDelay: Infinity })) {
  const event = JSON.parse(line);
  if (event.method === '_auth/status_update' || event.method === 'auth/status_update') continue;
  const update = event.params?.update;
  if (update?.sessionUpdate === 'agent_thought_chunk') continue;
  const activity = update?.rawInput;
  let output = line;
  if (activity?.activityKind === 'started') launches.set(activity.agentThreadId, update.toolCallId);
  if (activity?.activityKind === 'completed') {
    const child = activity.agentThreadId;
    // ACP omits the model and context settings. Read only the sessions linked to this launch.
    const parent = event.params.sessionId;
    const [coordinator, worker] = [parent, child].map(function readSession(id) {
      if (!process.env.CODEX_HOME || !/^[\da-f-]{36}$/i.test(id)) return [];
      const cwd = join(process.env.CODEX_HOME, 'sessions');
      const [file] = globSync('**/rollout-*-' + id + '.jsonl', { cwd });
      if (!file) return [];

      const lines = readFileSync(join(cwd, file), 'utf8').trimEnd().split('\n');

      return lines.map(line => JSON.parse(line));
    });
    const launch = coordinator.find(
      ({ type, payload }) =>
        type === 'response_item' && payload.name === 'spawn_agent' && payload.call_id === launches.get(child)
    );
    const meta = worker.find(row => row.type === 'session_meta')?.payload;

    if (launch && meta?.id === child && meta.parent_thread_id === parent) {
      const { fork_turns, model } = JSON.parse(launch.payload.arguments);
      const edits = new Set();
      const actual = new Set();
      let complete = false;
      for (const { type, payload } of worker) {
        if (type === 'turn_context') actual.add(payload.model);
        if (type === 'event_msg' && payload.type === 'task_complete') complete = true;
        if (type !== 'response_item' || payload.type !== 'custom_tool_call') continue;
        for (const match of payload.input.matchAll(/\*\*\* (?:Add|Update|Delete) File: ([^\r\n\\]+)/g)) {
          edits.add(match[1].trim().replace(/^\.\//, ''));
        }
      }

      const dispatch = {
        requested: model,
        history: fork_turns,
        actual: [...actual],
        edits: [...edits],
        finished: complete
      };
      update._meta = { ...update._meta, dispatch };
      output = JSON.stringify(event);
    }
  }
  if (!process.stdout.write(output + '\n')) await once(process.stdout, 'drain');
}
const [status] = await finished;
process.exitCode = status ?? 1;
