import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { models } from '../skills/writing-agent-evals/scripts/run-cases.mjs';

// Preserve historical configuration IDs for offline replay. ACP verifies the
// prompt, model, tools, fixtures and instructions against each saved trial.
/** Plan both models or restore the configuration IDs from a saved run. */
export function configurations(options) {
  const args = process.argv.slice(2);
  const flag = args.indexOf('--recordings');
  const root = flag === -1 ? args.find(arg => arg.startsWith('--recordings='))?.slice(13) : args[flag + 1];
  if (args[0] === 'replay' && root) {
    const { cells } = JSON.parse(readFileSync(join(root, 'suite.json'), 'utf8'));
    const saved = new Map(cells.map(cell => [cell.configuration_id, cell.model]));

    return Array.from(saved, ([id, model]) => ({ ...options, id, model }));
  }

  return models.map(model => ({ ...options, id: model.split('-').at(-1), model }));
}
