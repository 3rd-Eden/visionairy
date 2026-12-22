#!/usr/bin/env node
import { appendFileSync, existsSync } from 'node:fs';
import { Readable, Writable } from 'node:stream';
import { agent, ndJsonStream } from '@agentclientprotocol/sdk';

const { scenario } = process.env;
const log = message => appendFileSync('events', message + '\n');
if (process.argv.includes('models')) {
  console.log('- grok-4.7');
} else if (process.argv.includes('usage')) {
  const usedPercent = scenario === 'reserve' || (scenario === 'drop' && existsSync('events')) ? 95 : 60;
  log('usage');
  console.log(JSON.stringify({ status: 'ok', plan: scenario === 'plus' ? 'Plus' : 'Premium', period: 'weekly', usedPercent, resetsAt: new Date(Date.now() + 3600000) }));
} else {
  let model = 'grok-4.7', fast = 'true';
  const option = (id, currentValue) => ({ id, name: id, currentValue, type: 'select', options: [{ name: id, value: currentValue }] });
  const fixed = ['plus', 'missing'].includes(scenario);
  const config = () => fixed ? [option('model', model)] : [option('model', model), option('fast', fast)];
  agent({ name: 'fixture' })
    .onRequest('initialize', () => ({ protocolVersion: 1, agentCapabilities: {}, authMethods: [] }))
    .onRequest('session/new', () => ({ sessionId: 'worker', configOptions: config() }))
    .onRequest('session/set_config_option', ({ params }) => {
      if (fixed && params.configId === 'fast') throw Error('unknown config option: fast');
      if (params.configId === 'model') model = scenario === 'swap' ? 'grok-4.6' : params.value;
      if (params.configId === 'fast' && scenario !== 'fast') fast = params.value;
      return { configOptions: config() };
    })
    .onRequest('session/prompt', async ({ params: { sessionId }, client }) => {
      log([model, fixed ? "fixed" : fast, process.env.SCHMEAR_WORKER].join(' '));
      for (const path of ['allowed.txt', 'other.txt']) {
        const toolCall = { toolCallId: path, title: 'write', kind: 'edit', locations: [{ path }] };
        const options = ['allow_once', 'reject_once'].map(kind => ({ name: kind, kind, optionId: kind }));
        const { outcome } = await client.request('session/request_permission', { sessionId, toolCall, options });
        log(path + ' ' + outcome.optionId);
      }
      const update = { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'done' } };
      await client.notify('session/update', { sessionId, update });
      return { stopReason: 'end_turn' };
    })
    .connect(ndJsonStream(Writable.toWeb(process.stdout), Readable.toWeb(process.stdin)));
}
