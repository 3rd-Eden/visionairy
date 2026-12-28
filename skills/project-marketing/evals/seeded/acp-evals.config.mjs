import { defineConfig } from 'acp-evals';
import project from '../../../../acp-evals.config.mjs';
import { scores } from '../check-handoffs.mjs';

// Keep this catalog setting in the two trial keys. The ordinary discovery suite uses host defaults.
const command = `env -u npm_config_cache -u NPM_CONFIG_CACHE 'CODEX_CONFIG={"features.omit_skill_descriptions":false}' codex-acp`;

export default defineConfig({
  agents: {
    luna: { ...project.agents.luna, command },
    astra: { ...project.agents.astra, command }
  },
  budget: project.budget,
  taskBudget: project.taskBudget,
  scores
});
