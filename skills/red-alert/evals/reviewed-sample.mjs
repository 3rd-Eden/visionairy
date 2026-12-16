import { join } from 'node:path';
import { suite as final } from './final.eval.mjs';

// The archive contains only the explicit trial and its original skill files.
const workspace = process.env.SAMPLE_WORKSPACE;
if (!workspace) throw new Error('Set SAMPLE_WORKSPACE to the extracted trial workspace.');
const [trial] = final.cases;
export const suite = {
  ...final,
  gates: { quality: { pass: ['explicit'] } },
  cases: [{
    ...trial,
    modes: ['explicit'],
    instructions: { ...trial.instructions, source: join(workspace, trial.instructions.destination) },
    fixtures: Object.fromEntries(Object.entries(trial.fixtures).map(([path, source]) =>
      [path, path.startsWith('.agents/') ? join(workspace, path) : source])),
  }],
};
