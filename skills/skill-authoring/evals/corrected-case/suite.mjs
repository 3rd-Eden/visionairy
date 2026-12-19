import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const here = import.meta.dirname;
const old = process.env.EDITION === 'prior';
const draft = process.env.DRAFT ?? 'proposed';
const instructions = { source: join(here, 'drafts', draft, 'dock-card'), destination: '.agents/skills/dock-card' };
const card = workspace => JSON.parse(readFileSync(join(workspace, 'card.json'), 'utf8'));

export const suite = {
  id: 'dock-card-acceptance',
  repeats: 2,
  configurations: ['budget', 'premium'].map(model => ({
    id: model, model, harness: 'fixture',
    agentCommand: [process.execPath, join(here, 'tools/local-agent.mjs'), '--scenario=' + join(here, 'tools', model + '.json')]
      .map(value => JSON.stringify(value)).join(' '),
  })),
  cases: [{
    id: 'hours', instructions, modes: ['explicit'],
    prompt: old ? 'Prepare the hours card for dispatch.' : 'Prepare the dispatch card with the closing time.',
    checks: { 'closing time': ({ workspace }) => assert.equal(card(workspace).closes, '17:00') },
  }, {
    id: 'doors', instructions, modes: ['explicit'], prompt: 'Prepare the dock card for the evening driver.',
    checks: {
      'closing time': ({ workspace }) => assert.equal(card(workspace).closes, '17:00'),
      ...(old ? {} : { 'door number': ({ workspace }) => assert.equal(card(workspace).door, 7) }),
    },
  }],
};
