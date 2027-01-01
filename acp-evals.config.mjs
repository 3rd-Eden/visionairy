import { defineConfig } from 'acp-evals';
import { scores as adversarial } from './skills/adversarial/evals/scores.mjs';
import { scores as setupScores } from './skills/agent-setup/evals/review.mjs';
import { scores as routingScores } from './skills/agent-setup/evals/routing/score.mjs';
import { scores as reuse } from './skills/build-or-reuse/evals/scores.mjs';
import { verifiers as reuseChecks } from './skills/build-or-reuse/evals/verifiers.mjs';
import { scores as panel } from './skills/draft-and-judge/evals/scores.mjs';
import { scores as execution } from './skills/executing-agent-work/evals/scores.mjs';
import { sessionAccess } from './skills/executing-agent-work/evals/session-access.mjs';
import { scores as retro } from './skills/instruction-retro/evals/review.mjs';
import { scores as planning } from './skills/planning-agent-work/evals/scores.mjs';
import { scores as marketing } from './skills/project-marketing/evals/check-handoffs.mjs';
import { scores as naming } from './skills/project-naming/evals/scores.mjs';
import { verifiers as codemodChecks } from './skills/reversible-codemods/evals/verifiers.mjs';
import { scores as authoring, verifiers as authoringChecks } from './skills/skill-authoring/evals/grade.mjs';
import { scores as study } from './skills/synthetic-developer-testing/evals/discovery.mjs';
import { scores as subscriptions } from './skills/use-subscriptions/evals/scores.mjs';
import { scores as scope } from './skills/vision-and-scope/evals/scores.mjs';
import { scores as walkthrough } from './skills/walkthrough/evals/check-turns.mjs';
import { scores as writingEvals } from './skills/writing-agent-evals/evals/scores.mjs';
import { verifiers as graderChecks } from './skills/writing-agent-evals/evals/verifiers.mjs';
import {
  scores as testWriting,
  verifiers as testWritingChecks
} from './skills/writing-tests/evals/verify.mjs';

const codex = {
  harness: 'codex',
  command: 'codex-acp',
  isolated: true,
  reasoning: 'high',
  timeoutMs: 180_000
};
const luna = { ...codex, model: 'gpt-6-luna' };
const astra = { ...codex, model: 'gpt-6.3-astra' };

export default defineConfig({
  agents: {
    luna,
    astra,
    'luna-dispatch': { ...luna, multiAgent: true, timeoutMs: 300_000 },
    'astra-dispatch': { ...astra, multiAgent: true, timeoutMs: 300_000 }
  },
  // One Luna and Astra comparison needs two sessions in total.
  budget: { sessions: 2, concurrency: 2, retries: 0 },
  taskBudget: { sessions: 2, concurrency: 2 },
  scores: [
    adversarial,
    setupScores,
    routingScores,
    reuse,
    panel,
    execution,
    sessionAccess,
    retro,
    planning,
    marketing,
    naming,
    authoring,
    study,
    subscriptions,
    scope,
    walkthrough,
    writingEvals,
    testWriting
  ],
  verifiers: [reuseChecks, codemodChecks, authoringChecks, graderChecks, testWritingChecks]
});
