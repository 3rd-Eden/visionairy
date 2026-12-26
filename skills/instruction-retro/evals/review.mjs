import { defineScore, readText } from 'acp-evals';
import { encode, render } from '../../agent-setup/scripts/template.mjs';
import cases from './cases.json' with { type: 'json' };

const instructions = defineScore(
  'Keep the owner line and add only the measured instruction',
  function instructions({ scenario, file }) {
    const expected = cases.find(task => task.id === scenario.id).includes.toSorted();
    const actual = file
      .split('\n')
      .filter(line => line.trim())
      .sort();

    return (
      (actual.length === expected.length && actual.every((line, index) => line === expected[index])) || {
        pass: false,
        expected,
        actual
      }
    );
  },
  { id: 'retro.instructions', file: 'AGENTS.md' }
);

const history = defineScore(
  'Add one nonempty Markdown incident and preserve all previous files',
  async function history({ workspace, changes }) {
    if (!changes) return { status: 'unverified', reason: 'Missing workspace comparison' };
    const [entry, extra] = changes.filter(change => change.after?.kind !== 'directory');
    if (
      !entry ||
      extra ||
      entry.kind !== 'created' ||
      !/^history\/.+\.md$/.test(entry.path) ||
      changes.some(
        change => change !== entry && (change.kind !== 'created' || !entry.path.startsWith(change.path + '/'))
      )
    ) {
      return { pass: false, message: 'Expected one new incident in history/' };
    }

    const record = await readText(workspace, entry.path);
    if (record.status === 'unavailable') return { status: 'unverified', reason: record.message };

    return (
      (record.status === 'ok' && Boolean(record.value.trim())) || {
        pass: false,
        message: 'The incident record is missing or empty'
      }
    );
  },
  { id: 'retro.history' }
);

const setup = defineScore(
  'Save the generated vision link and routes for both installed skills',
  async function setup({ file, workspace }) {
    const saved = await readText(workspace, '.visionairy/agents.json');
    if (saved.status === 'unavailable') return { status: 'unverified', reason: saved.message };
    if (saved.status !== 'ok') return { pass: false, message: saved.message };

    // Both skills are local in an isolated trial, so setup needs no host catalog.
    const catalog = ['agent-setup', 'instruction-retro'].map(name => ({
      id: name,
      name,
      source: '.agents/skills/' + name + '/SKILL.md'
    }));
    const baseline = render({ vision: true, hostFile: null, catalog });

    return (
      (saved.value === encode(baseline) && file === baseline.generated) || {
        pass: false,
        message: 'Setup does not match the saved baseline and local routes'
      }
    );
  },
  { id: 'retro.setup', file: 'AGENTS.md' }
);

export const scores = [instructions, history, setup];
