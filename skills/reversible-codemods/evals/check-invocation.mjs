// Check the input assembled by codex-acp. The local HTTP fixture returns no model output.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtempDisposable, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable, Writable } from 'node:stream';
import { json } from 'node:stream/consumers';
import test from 'node:test';
import { client, ndJsonStream, PROTOCOL_VERSION } from '@agentclientprotocol/sdk';
import { install } from '@visionairy/skills';
import { useLocalSkills } from '../../../scripts/skill-repository.mjs';
import suite from './cases.acp-evals.mjs';

useLocalSkills();

for (const [label, options] of [
  ['standalone', { flat: true, skills: ['reversible-codemods'] }],
  ['full installation', { instructions: true }],
  [
    'flat installation',
    { flat: true, instructions: true, skills: ['writing-code', 'reversible-codemods', 'writing-tests'] }
  ]
]) {
  test('Codex includes only explicit requests · ' + label, { timeout: 60000 }, async function manual(t) {
    const temp = await mkdtempDisposable(join(tmpdir(), 'codemod-invocation-'));
    t.after(() => temp.remove());
    const home = join(temp.path, 'home');
    const cwd = join(temp.path, 'project');
    await Promise.all([mkdir(home), mkdir(cwd)]);
    const result = await install({ cwd, ...options });
    const skill = result.skills.find(item => item.name === 'reversible-codemods');
    const body = (await readFile(join(cwd, skill.path, 'SKILL.md'), 'utf8')).trim();
    const router = options.instructions ? (await readFile(join(cwd, 'AGENTS.md'), 'utf8')).trim() : '';
    const shown = new Map();
    const endpoint = createServer(async function capture(req, res) {
      if (req.method !== 'POST' || req.url !== '/v1/responses') {
        res.writeHead(404);
        res.end();

        return;
      }
      const { input } = /** @type {{input: Array<{content?: Array<{text?: string}>}>}} */ (await json(req));
      // Title requests also contain fragments of a prompt. Match the complete user item.
      const texts = input.flatMap(item => item.content?.map(part => part.text) ?? []);
      for (const { prompt } of suite.scenarios) {
        if (!texts.includes(prompt)) continue;
        const full = texts.some(text => text?.includes(body));
        // A manual route links to the file in AGENTS.md. A separate catalog entry is a leak.
        const routed = texts.some(text => router && text?.includes(router));
        const path = texts.some(text => text?.replace(router, '').includes('reversible-codemods/SKILL.md'));
        shown.set(prompt, { full, path, routed });
      }
      res.writeHead(200, { 'Content-Type': 'text/event-stream', Connection: 'close' });
      for (const status of ['created', 'completed']) {
        const type = 'response.' + status;
        const response = { id: 'local', object: 'response', status, output: [] };
        res.write('event: ' + type + '\ndata: ' + JSON.stringify({ type, response }) + '\n\n');
      }
      res.end();
    });
    endpoint.listen(0, '127.0.0.1');
    await once(endpoint, 'listening');
    t.after(() => endpoint.close());
    const address = endpoint.address();
    assert.ok(address && typeof address === 'object');
    const url = 'http://127.0.0.1:' + address.port + '/v1';
    await writeFile(
      join(home, 'config.toml'),
      `model_provider = "fixture"
model = "local-test"
analytics.enabled = false
check_for_update_on_startup = false
[model_providers.fixture]
name = "Fixture"
base_url = "${url}"
wire_api = "responses"
request_max_retries = 0
stream_max_retries = 0
supports_websockets = false
`
    );

    // A new home contains no login, personal skills, provider keys or inherited instructions.
    const adapter = spawn('codex-acp', [], {
      cwd,
      timeout: 55000,
      env: { PATH: process.env.PATH, HOME: home, CODEX_HOME: home, OPENAI_BASE_URL: url, NO_BROWSER: '1' }
    });
    adapter.stderr.resume();
    await once(adapter, 'spawn');
    const connection = client()
      .onNotification('session/update', () => undefined)
      .connect(ndJsonStream(Writable.toWeb(adapter.stdin), Readable.toWeb(adapter.stdout)));
    try {
      const { agent } = connection;
      await agent.request('initialize', { protocolVersion: PROTOCOL_VERSION, clientCapabilities: {} });
      for (const { prompt, options } of suite.scenarios) {
        const result = await agent.buildSession(cwd).withSession(session => session.prompt(prompt));
        assert.equal(result.stopReason, 'end_turn', options.id);
        const explicit = prompt.startsWith('$reversible-codemods ');
        assert.deepEqual(
          shown.get(prompt),
          { full: explicit, path: explicit, routed: Boolean(router) },
          options.id
        );
        t.diagnostic(options.id + (explicit ? ' · included' : ' · omitted'));
      }
    } finally {
      connection.close();
      if (adapter.exitCode === null && adapter.signalCode === null) {
        const closed = once(adapter, 'close');
        const stop = setTimeout(() => adapter.kill(), 2500);
        adapter.stdin.end();
        await closed;
        clearTimeout(stop);
      }
    }
  });
}
