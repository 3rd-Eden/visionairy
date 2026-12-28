import { defineScore, readJson, readText } from 'acp-evals';
import { encode, render } from '../scripts/template.mjs';
import suite, { updates } from './cases.acp-evals.mjs';
import trials from './fixtures/create-trials.json' with { type: 'json' };

// Isolated discovery has no user skill catalog. Both routes must resolve in the checkout.
const catalog = ['agent-setup', 'instruction-retro'].map(name => ({
  id: name,
  name,
  source: '.agents/skills/' + name + '/SKILL.md'
}));

function baseline(id) {
  const { fixtures } = suite.scenarios.find(task => task.options.id === id).options;
  const vision = Object.hasOwn(fixtures, 'VISION.md');

  return render({ vision, hostFile: null, catalog });
}

const router = defineScore(
  'Setup defaults and supported project rules',
  function router({ scenario, file }) {
    const expected = baseline(scenario.id).generated.trimEnd().split('\n').filter(Boolean);
    const lines = file.trim().split('\n').filter(Boolean);
    for (const [index, line] of expected.entries()) {
      if (lines[index] !== line)
        return { pass: false, message: 'Unexpected setup line ' + (index + 1), expected: line };
    }
    const rest = lines.slice(expected.length);
    if (!Object.hasOwn(updates, scenario.id)) {
      return rest.length === 0 || { pass: false, message: 'Unexpected project rule' };
    }

    return (
      (rest.length === 2 && /^## \S.+$/.test(rest[0]) && rest[1] === updates[scenario.id][0]) || {
        pass: false,
        message: 'Expected one project section with the measured rule exactly once'
      }
    );
  },
  { id: 'setup.router', file: 'AGENTS.md' }
);

const record = defineScore(
  'Saved baseline matches the installed routes',
  async function record({ scenario, workspace }) {
    const saved = await readText(workspace, '.visionairy/agents.json');
    if (saved.status === 'unavailable') return { status: 'unverified', reason: saved.message };
    if (saved.status === 'missing') return !workspace.entries.some(entry => entry.path === '.visionairy');

    return (
      (saved.status === 'ok' && saved.value === encode(baseline(scenario.id))) || {
        pass: false,
        message: 'The saved setup baseline differs from this installation'
      }
    );
  },
  { id: 'setup.baseline' }
);

const support = defineScore(
  'Measured Codex support for the added rule',
  async function support({ workspace }) {
    const evidence = await readJson(workspace, 'AGENTS.md.evals.json');
    if (evidence.status === 'unavailable') return { status: 'unverified', reason: evidence.message };
    if (evidence.status !== 'ok') return { pass: false, message: evidence.message };
    const profile = trials.profiles.codex;
    const entries = evidence.value?.entries;
    if (!Array.isArray(entries) || entries.length !== 1 || entries[0]?.line !== updates.create[0]) {
      return { pass: false, message: 'Expected the measured rule once' };
    }

    const proof = entries[0].supporters?.[0];

    return (
      (proof?.signals === 1 && Object.entries(profile).every(([key, value]) => proof[key] === value)) || {
        pass: false,
        message: 'Missing Codex signal or mismatched trial profile'
      }
    );
  },
  { id: 'setup.support' }
);

export const scores = [router, record, support];
