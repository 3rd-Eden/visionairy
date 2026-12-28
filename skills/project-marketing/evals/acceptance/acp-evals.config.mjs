import { defineConfig } from 'acp-evals';
import project from '../../../../acp-evals.config.mjs';
import { scores } from '../check-handoffs.mjs';

// Simulate the desktop catalog. Keep project limits and login settings unchanged.
const command = `env -u npm_config_cache -u NPM_CONFIG_CACHE 'CODEX_CONFIG={"features.omit_skill_descriptions":true}' codex-acp`;

export default defineConfig({
  agents: {
    luna: { ...project.agents.luna, command },
    astra: { ...project.agents.astra, command }
  },
  budget: project.budget,
  taskBudget: project.taskBudget,
  scores
});
