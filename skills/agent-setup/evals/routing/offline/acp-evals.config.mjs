import { join } from 'node:path';
import { defineConfig } from 'acp-evals';
import { scores } from '../score.mjs';

const command = [process.execPath, join(import.meta.dirname, '../local-handoff-peer.mjs')]
  .map(JSON.stringify)
  .join(' ');
const peer = { command, harness: 'fixture', model: 'fixture', completeReadCoverage: true, timeoutMs: 15000 };

// Keep the same scenario aliases. Only this local peer can run in the test project.
export default defineConfig({
  agents: {
    luna: peer,
    astra: { ...peer, command: command + ' --delete-plan' },
    probe: { ...peer, harness: 'codex', isolated: true, command: command + ' --wait' }
  },
  scores
});
