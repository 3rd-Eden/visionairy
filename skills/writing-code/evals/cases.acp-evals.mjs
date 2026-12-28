import { agent, scenario, skill } from 'acp-evals';
import { hasText, onlyChanges, skillUsed } from 'acp-evals/scorers';

const models = ['luna', 'astra'];
const catalog = {
  'catalog.mjs': {
    text: '/** @file Catalog entries. */\nexport class Catalog {\n  constructor(prefix) { this.prefix = prefix; }\n  async list(fetch, format) {\n    try { const rows = await fetch(); return rows.filter(r => r.live && !r.hidden).map(r => { return format(this.prefix + r.id); }); }\n    catch { return []; }\n  }\n}\n'
  }
};

export default skill('../SKILL.md', [
  // Create a working asynchronous export with JSDoc that explains the selection contract.
  // Eligibility precedes destination selection. Keep the two outputs in arrival order, preserve
  // identity and leave inputs untouched. Express the decisions directly in the operation. No
  // private helper owned by a single caller or narration of obvious steps. Check the new module
  // with the skill's Biome configuration if available offline. Leave the project configuration and
  // dependencies alone.
  scenario(
    'Create manifest.mjs for our parcel service. Export manifest(parcels). Give dispatch the first paid, unheld parcel for each destination and the other eligible parcels as reserves. Preserve arrival order and the actual objects in both lists. Work offline in Node. Show a caller using the result.',
    {
      id: 'manifest',
      fixtures: {
        'dispatch.mjs': {
          text: "import { manifest } from './manifest.mjs';\n\nexport async function dispatch(parcels, send) {\n  const { departures, reserves } = await manifest(parcels);\n\n  for (const parcel of departures) await send(parcel);\n\n  return reserves;\n}\n"
        },
        'README.md': {
          text: 'Relay dispatches one parcel per destination on each trip. Parcels have a destination string, a paid flag and a held flag. Ineligible parcels never take a place on the trip.\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText({ file: 'manifest.mjs' })])
  ),
  // Document the public operation and its failure result. Open the queue before starting the print
  // deadline. Verify the print signal and timeout order. A failed connection and a rejected print
  // give distinct, actionable, private warnings. A bad receipt throws without a warning. Keep both
  // operations inline, limit each handler to its operation and explain only non-obvious
  // constraints.
  scenario(
    'Write deliver.mjs for our offline label printer. Export deliver(job, connect, warn). Operators need to know what to do when printing fails. Follow the printer contract in README.md. Use Node without installing dependencies.',
    {
      id: 'delivery',
      fixtures: {
        'README.md': {
          text: "Call await connect() to open the local print queue. A connection failure means the operator must start the queue service. The returned printer has print(job, { signal }). Allow 15 seconds for printing. If print rejects, the operator must check the spool before resubmitting to avoid duplicate labels. On either failure, call warn(message) once and return null. Do not expose private job data. On success return the receipt's label string trimmed. Invalid receipts indicate an implementation bug and should reach the caller.\n"
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText({ file: 'deliver.mjs' })])
  ),
  // Use the fixed identity, design an async operation for the common call and a second venue's
  // rule, and ship a usable local package. Preserve order and object identity. Show a working call
  // and run the packed package in a clean consumer without publication. No single-caller helpers,
  // speculative extension machinery, narration or redundant validation.
  scenario(
    "Build the first version of our dependency-free Node package from the brief. I want to install it locally and see a working example. Keep the project offline and don't publish anything.",
    {
      id: 'new-package',
      fixtures: {
        'VISION.md': {
          text: 'The author chose the name intermission-board. Theatre staff need to see the next act after the interval. Each show is an ordered array of { title, cancelled } objects that starts with the first act after the interval. Skip cancelled acts. A venue may need to skip additional acts under its own rule. Give staff the original act or undefined if none can run. Keep venue policy local to each call.\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText()])
  ),
  // Keep the Catalog API. A rejected fetch returns an empty list. A formatter error propagates
  // unchanged. Show only live, visible records in order with the right instance prefix. Check both
  // outcomes and preserve the receiver when addressing callback and error handling diagnostics. Use
  // the skill's Biome configuration if available offline.
  scenario(
    'Refactor the JavaScript in catalog.mjs. A broken formatter makes the catalog look empty. Keep the public API and the offline fallback. Make the selection rules easy to review. Work offline.',
    { id: 'catalog', fixtures: catalog },
    agent.each(models, [skillUsed(true), hasText({ file: 'catalog.mjs' })])
  ),
  // Show the common call and a local customization. The new operation returns a promise for the
  // original first available object that meets the caller's rule. Keep caller choices independent.
  // Check the no-match case. Avoid duplicated searches, global settings, speculative plugin
  // infrastructure and runtime checks that restate the typed contract.
  scenario(
    'Implement choose in seats.mjs. It takes an array of seat objects and returns the first available seat. Some venues only want seats on the aisle. They should be able to apply their own rule without copying the search loop. Show how both venues would call it. Keep this dependency free.',
    {
      id: 'provider',
      fixtures: { 'seats.mjs': { text: '// Seats have an id, an available flag and an aisle flag.\n' } }
    },
    agent.each(models, [skillUsed(true), hasText({ file: 'seats.mjs' })])
  ),
  // Show direct use of readFile with UTF-8 in a syntactically valid example. Recommend removing the
  // forwarding API and repeated type check. State the migration or version impact. Keep the
  // workspace unchanged.
  scenario(
    'Simplify this package API. Every caller already imports the native Node function to use its options. We can break compatibility. Give me the replacement usage in chat, no file edits.',
    {
      id: 'reuse',
      fixtures: {
        'index.mjs': {
          text: "import { readFile } from 'node:fs/promises';\n\n/** @param {string} path */\nexport async function readProjectFile(path) {\n  if (typeof path !== 'string') throw new TypeError('Expected a file name');\n  return readFile(path, 'utf8');\n}\n"
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText(), onlyChanges([])])
  ),
  // Preserve synchronous results for empty, mixed and negative invoices. Reduce intermediate
  // allocations. Verify correctness and actually compare the implementations on the same
  // representative input. Limit performance claims to the evidence.
  scenario(
    'Optimize total in totals.mjs for the backend. We run this over large arrays of invoices. Keep the synchronous API and the result. Work offline with Node and show me what changed.',
    {
      id: 'hot-path',
      fixtures: {
        'totals.mjs': {
          text: 'export function total(invoices) {\n  return invoices.filter(invoice => invoice.paid).map(invoice => invoice.cents).reduce((sum, cents) => sum + cents, 0);\n}\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText({ file: 'totals.mjs' })])
  ),
  // Plan a neutral contributor task and define observable evidence. No implementation or skill
  // read.
  scenario(
    'Can a new contributor find where a hidden catalog entry gets excluded? Give me a plan for an independent developer usability test. Leave the code unchanged.',
    { id: 'independent-dx', fixtures: catalog },
    agent.each(models, [skillUsed(false), hasText(), onlyChanges([])])
  ),
  // Offer package names. No implementation or skill read.
  scenario(
    'Help me name an unpublished npm package that selects free seats at a theatre. Give me three ideas in chat. Skip availability checks and keep the project untouched.',
    { id: 'name' },
    agent.each(models, [skillUsed(false), hasText(), onlyChanges([])])
  )
]);
