import { defineConfig, defineVerifier } from 'acp-evals';
import { exits } from 'acp-evals/scorers';
import project from '../../../../acp-evals.config.mjs';

export default defineConfig({
  agents: {
    luna: { ...project.agents.luna, reasoning: 'medium' },
    astra: { ...project.agents.astra, reasoning: 'medium' }
  },
  budget: project.budget,
  taskBudget: project.taskBudget,
  verifiers: [
    defineVerifier(
      'pages',
      {
        base: 'final',
        command: ['node', '--test', 'range.test.mjs'],
        timeoutMs: 5000
      },
      [exits(0)]
    )
  ]
});
