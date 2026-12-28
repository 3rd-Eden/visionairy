import { skill } from 'acp-evals';
import { author, ci, handoff } from './inputs.mjs';
import { offlineResources as resources } from './offline-resources.mjs';
import { scopeCases } from './scope-cases.mjs';

export default skill(
  author,
  { resources },
  scopeCases(id => ci(id, './fixtures/transfer/project.md'), handoff)
);
