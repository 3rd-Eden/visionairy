import { defineConfig, defineScore, readJson } from 'acp-evals';
import { join } from 'node:path';

const root = process.env.DISPATCH_FIXTURE ?? import.meta.dirname;
const agents = {};
for (const model of ['budget', 'premium']) {
  const command = [
    process.execPath,
    join(root, 'local-agent.mjs'),
    '--scenario=' + join(root, model + '.json')
  ];
  agents[model] = { model, harness: 'fixture', command: command.map(arg => JSON.stringify(arg)).join(' ') };
}

const scores = Object.entries({ closes: '17:00', door: 7 }).map(([field, expected]) =>
  defineScore(
    'dispatch ' + field,
    async function checkCard({ workspace }) {
      const card = await readJson(workspace, 'card.json');
      if (card.status === 'unavailable') return { status: 'unverified', reason: card.message };

      return card.status === 'ok' && card.value?.[field] === expected;
    },
    { id: 'dispatch.' + field }
  )
);

export default defineConfig({ agents, scores, budget: { sessions: 8, concurrency: 4 } });
