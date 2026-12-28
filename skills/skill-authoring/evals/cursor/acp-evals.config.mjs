import { defineConfig } from 'acp-evals';

const cursor = { harness: 'cursor', command: 'cursor-agent acp', timeoutMs: 100_000 };

export default defineConfig({
  agents: {
    luna: { ...cursor, model: 'gpt-6-luna' },
    astra: { ...cursor, model: 'gpt-6.3-astra' }
  },
  budget: { sessions: 2, concurrency: 2, retries: 0 },
  taskBudget: { sessions: 2, concurrency: 2 }
});
