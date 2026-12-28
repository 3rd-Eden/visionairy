import { offlineResources as resources } from './offline-resources.mjs';
import consumers from './scope-consumer.mjs';
import { skill } from 'acp-evals';
import { author } from './inputs.mjs';
import { scopeCases } from './scope-cases.mjs';

const suite = skill(
  author,
  { resources },
  scopeCases(() => ({ 'AGENTS.md': './fixtures/scope/conventions.md' }))
);

export default [suite, ...consumers];
