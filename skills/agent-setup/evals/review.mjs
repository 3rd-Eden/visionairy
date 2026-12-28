import { defineScore, readText } from 'acp-evals';
import { encode, render } from '../scripts/template.mjs';
import cases from './cases.json' with { type: 'json' };

const tasks = new Map(cases.map(task => [task.id, task]));

// Isolated discovery has no user skill catalog. Both routes must resolve in the checkout.
const catalog = ['agent-setup', 'instruction-retro'].map(name => ({
  id: name,
  name,
  source: '.agents/skills/' + name + '/SKILL.md'
}));

function baseline(id) {
  const vision = Object.hasOwn(tasks.get(id).fixtures, 'VISION.md');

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
    if (!['create', 'one-sided'].includes(scenario.id)) {
      return rest.length === 0 || { pass: false, message: 'Unexpected project rule' };
    }

    return (
      (rest.length === 2 && /^## \S.+$/.test(rest[0]) && rest[1] === tasks.get(scenario.id).includes[0]) || {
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
  function support({ file }) {
    let evidence;
    try {
      evidence = JSON.parse(file);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;

      return { pass: false, message: error.message };
    }
    const task = tasks.get('create');
    const profile = JSON.parse(task.fixtures['trials.json'].text).profiles.codex;
    const entries = evidence?.entries;
    if (!Array.isArray(entries) || entries.length !== 1 || entries[0]?.line !== task.includes[0]) {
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
  { id: 'setup.support', file: 'AGENTS.md.evals.json' }
);

export const scores = [router, record, support];
