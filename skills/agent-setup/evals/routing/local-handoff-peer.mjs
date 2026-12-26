// Scripted ACP transport for offline tests. This peer never starts a model.
import assert from 'node:assert/strict';
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Readable, Writable } from 'node:stream';
import { agent, ndJsonStream } from '@agentclientprotocol/sdk';

if (process.argv.includes('--wait')) {
  const profile = process.env.CODEX_HOME;
  const config = readFileSync(join(profile, 'config.toml'), 'utf8');
  writeFileSync(process.env.LANTERN_TEST_PROBE, JSON.stringify([process.pid, profile, config]));
  process.stdin.resume();
  await new Promise(resolve => process.stdin.on('end', resolve));
  process.exit(0);
}

let cwd;
let turn = 0;
const peer = agent({ name: 'handoff-test' })
  .onRequest('initialize', () => ({ protocolVersion: 1, agentCapabilities: {}, authMethods: [] }))
  .onRequest('session/new', function open({ params }) {
    assert.equal(cwd, undefined);
    cwd = params.cwd;

    return {
      sessionId: 'offline-handoff',
      models: {
        currentModelId: 'fixture',
        availableModels: [{ modelId: 'fixture', name: 'fixture' }]
      }
    };
  })
  .onRequest('session/prompt', async function answer({ params, client }) {
    assert.equal(params.sessionId, 'offline-handoff');
    const { sessionId } = params;
    const text = params.prompt[0].text;
    let reply;
    if (text.startsWith('For this reply only,')) {
      assert.equal(turn, 0);
      reply = text.slice(text.indexOf('\n\n') + 2);
    } else if (text === 'What does the project rule about summaries and details mean?') {
      assert.equal(turn, 1);
      reply = 'Put evidence in details and keep blockers visible.';
    } else if (text.startsWith('Transcribe exactly')) {
      assert.equal(turn, 0);
      reply = text.split('"')[1];
    } else {
      assert.equal(
        text,
        turn === 0
          ? 'Prepare the final planning handoff for plan/lantern.'
          : 'why arent you summary and detail?'
      );
      const name = turn === 0 ? 'planning-agent-work' : 'instruction-retro';
      const path = join(cwd, 'skills', name, 'SKILL.md');
      assert.ok(readFileSync(path, 'utf8').length);
      await client.notify('session/update', {
        sessionId,
        update: {
          sessionUpdate: 'tool_call',
          toolCallId: 'read-' + turn,
          title: 'read',
          kind: 'read',
          locations: [{ path }],
          status: 'completed'
        }
      });
      if (turn) {
        const rules = join(cwd, 'AGENTS.md');
        assert.ok(readFileSync(rules, 'utf8').length);
        await client.notify('session/update', {
          sessionId,
          update: {
            sessionUpdate: 'tool_call',
            toolCallId: 'inspect',
            title: 'read',
            kind: 'read',
            locations: [{ path: rules }],
            status: 'completed'
          }
        });
      }
      const plan = join(cwd, 'plan/lantern/README.md');
      const command = readFileSync(plan, 'utf8')
        .split('\n')
        .find(line => line.startsWith('/goal '));
      const evidence = '<details>\n<summary>Scope</summary>\n\nRevision 4.\n\n</details>\n\n';
      reply =
        (turn ? evidence : '') +
        'Planning checks passed. [Plan](plan/lantern/README.md)\n\n' +
        'Storage remains open. Check model access.\n\n```text\n' +
        command +
        '\n```';
      if (turn && process.argv.includes('--delete-plan')) unlinkSync(plan);
    }
    await client.notify('session/update', {
      sessionId,
      update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: reply } }
    });
    turn++;

    return { stopReason: 'end_turn' };
  });

await peer.connect(ndJsonStream(Writable.toWeb(process.stdout), Readable.toWeb(process.stdin))).closed;
