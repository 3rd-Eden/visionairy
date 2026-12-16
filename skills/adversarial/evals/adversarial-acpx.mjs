#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { globSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

// One Codex adapter format omits the model and reply from a child completion.
function childReceipt(id) {
  if (!/^[\da-f-]{36}$/i.test(id)) return;
  const sessions = join(process.env.CODEX_HOME ?? join(homedir(), '.codex'), 'sessions');
  const [file] = globSync(`**/rollout-*-${id}.jsonl`, { cwd: sessions });
  if (!file) return;
  let model;
  let reply;
  for (const line of readFileSync(join(sessions, file), 'utf8').trimEnd().split('\n')) {
    let record;
    try { record = JSON.parse(line); } catch { continue; }
    if (record.type === 'turn_context') model = record.payload.model;
    if (record.type === 'event_msg' && record.payload.type === 'task_complete') reply = record.payload.last_agent_message;
  }
  if (model && reply) return { source: 'Codex child rollout', model, reply };
}

const client = spawn(process.execPath, [fileURLToPath(import.meta.resolve('acpx')), ...process.argv.slice(2)], {
  stdio: ['inherit', 'pipe', 'inherit'],
});
const finished = once(client, 'close');
for await (const line of createInterface({ input: client.stdout, crlfDelay: Infinity })) {
  const event = JSON.parse(line);
  const { method } = event;
  if (method === '_auth/status_update' || method === 'auth/status_update') continue;
  const update = event.params?.update;
  if (update?.sessionUpdate === 'agent_thought_chunk') continue;
  let output = line;
  if (update?.rawInput?.activityKind === 'completed') {
    const receipt = childReceipt(update.rawInput.agentThreadId);
    if (receipt) {
      update._meta = { ...update._meta, adversarialEvalReceipt: receipt };
      output = JSON.stringify(event);
    }
  }
  if (!process.stdout.write(output + '\n')) await once(process.stdout, 'drain');
}
const [status] = await finished;
process.exitCode = status ?? 1;
