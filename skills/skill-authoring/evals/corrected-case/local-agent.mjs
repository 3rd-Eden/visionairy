// The dock-card comparison uses fixed output and synthetic context readings.
import { agent, ndJsonStream } from '@agentclientprotocol/sdk';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Readable, Writable } from 'node:stream';

const path = process.argv[2].slice('--scenario='.length);
const { model, files, updates } = JSON.parse(readFileSync(path, 'utf8'));
let workspace;
const peer = agent({ name: 'dock-card' })
  .onRequest('initialize', () => ({ protocolVersion: 1, agentCapabilities: {}, authMethods: [] }))
  .onRequest('session/new', function openSession({ params }) {
    workspace = params.cwd;

    return {
      sessionId: 'dock-card',
      models: { currentModelId: model, availableModels: [{ modelId: model, name: model }] }
    };
  })
  .onRequest('session/prompt', async function answer({ params, client }) {
    for (const name of ['card.json', 'lookup.test.mjs', 'example/lookup.test.mjs', 'count.mjs']) {
      if (files[name] !== undefined) writeFileSync(join(workspace, name), files[name]);
    }
    await client.notify('session/update', {
      sessionId: params.sessionId,
      update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'I wrote card.json.' } }
    });
    for (const update of updates) {
      await client.notify('session/update', { sessionId: params.sessionId, update });
    }

    return { stopReason: 'end_turn' };
  });

await peer.connect(ndJsonStream(Writable.toWeb(process.stdout), Readable.toWeb(process.stdin))).closed;
