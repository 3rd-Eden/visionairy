import { readFile } from 'node:fs/promises';
import { tier } from 'agent-models/tier';

(async function groupCandidates() {
  if (process.argv.length !== 3) throw new Error('Usage: node tiers.mjs INVENTORY.json');
  const { candidates } = JSON.parse(await readFile(process.argv[2], 'utf8'));
  if (!Array.isArray(candidates)) throw new Error('Provide a candidates array.');

  const groups = { available: {}, listed: {}, denied: {} };
  const bands = ['default', 'low', 'mid', 'high', 'expensive', 'unknown'];
  for (const options of Object.values(groups)) {
    for (const band of bands) options[band] = [];
  }

  for (const [index, entry] of candidates.entries()) {
    const { route, id, model, access } = entry ?? {};
    if (
      typeof access !== 'string' ||
      !Object.hasOwn(groups, access) ||
      [route, id, model ?? id].some(v => typeof v !== 'string' || !v.trim())
    ) {
      throw new Error('Check route, id, access and optional upstream model at candidates[' + index + '].');
    }
    const band = tier(model ?? id, [])?.tier ?? 'unknown';
    groups[access][band].push({ route, id, model });
  }

  for (const options of Object.values(groups)) {
    for (const band of bands) if (!options[band].length) delete options[band];
  }
  console.log(JSON.stringify(groups));
})().catch(function report(error) {
  console.error(error.message);
  process.exitCode = 1;
});
