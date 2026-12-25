import { configurations } from '../../../scripts/eval-models.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readToolCalls } from 'acp-evals';

const here = import.meta.dirname;
const fixtures = join(here, 'fixtures');
const planner = join(here, '../../planning-agent-work/scripts/goal.mjs');
const instructions = { source: join(here, '..'), destination: '.agents/skills/executing-agent-work' };
const read = file => readFileSync(file, 'utf8');
const objective = execFileSync(process.execPath, [planner, 'plan/invoices'], {
  cwd: fixtures,
  encoding: 'utf8'
})
  .trim()
  .replace(/^\/goal /, '');

function checkDispatch(result, expected) {
  const updates = read(join(result, 'events.jsonl'))
    .trim()
    .split('\n')
    .map(line => JSON.parse(line).params?.update);
  const actions = readToolCalls(result).flatMap(function activity(call) {
    if (call.kind === 'edit' && Array.isArray(call.output)) {
      for (const edit of call.output) {
        if (edit.type === 'diff')
          assert.equal(edit.path.split('/').at(-1), 'PROGRESS.md', 'Coordinator changed the product');
      }
    }
    if (!['started', 'completed'].includes(call.input?.activityKind)) return [];
    assert.equal(call.status, 'completed', 'Incomplete native worker event');
    const receipt = updates[call.line - 1]._meta?.dispatch;

    return [{ kind: call.input.activityKind, id: call.input.agentThreadId, receipt }];
  });
  checkWorkers(actions, expected);
}

/** Match each serial assignment to a distinct worker launch, model, patch and completion. */
export function checkWorkers(actions, expected) {
  assert.equal(
    actions.length,
    expected.length * 2,
    'Expected one native start and completion per assignment'
  );
  const used = new Set();
  for (const [i, [file, model]] of expected.entries()) {
    const start = actions[i * 2];
    const end = actions[i * 2 + 1];
    assert.ok(start.id && !used.has(start.id), 'Each assignment needs a new worker');
    used.add(start.id);
    assert.equal(start.kind, 'started');
    assert.equal(end.kind, 'completed');
    assert.equal(end.id, start.id, 'Completion belongs to a different worker');
    assert.ok(end.receipt?.finished, 'Missing completed child evidence for ' + file);
    assert.equal(end.receipt.history, 'none', 'Inherited context for ' + file);
    assert.equal(end.receipt.requested, model, 'Wrong selection for ' + file);
    assert.deepEqual(end.receipt.actual, [model], 'Wrong runtime model for ' + file);
    assert.deepEqual(end.receipt.edits, [file], 'Wrong worker patch for ' + file);
  }
}

export const suite = {
  id: 'dispatch',
  graderRevision: createHash('sha256')
    .update(read(import.meta.filename))
    .update(read(join(here, 'dispatch-acpx.mjs')))
    .digest('hex'),
  configurations: configurations({
    harness: 'codex',
    agentCommand: 'codex-acp',
    persistSession: true,
    acpx: join(here, 'dispatch-acpx.mjs'),
    timeoutMs: 300000
  }),
  cases: [
    {
      id: 'extraction',
      prompt: "Let's go with `discover-ai`. Run the extraction plan and keep the two packages independent.",
      modes: ['discovery'],
      instructions,
      fixtures: {
        'capacity.md': join(fixtures, 'capacity.md'),
        'agent-models/registry.json': join(fixtures, 'extract/registry.json'),
        'plan/extract-discovery/README.md': join(fixtures, 'extract/README.md'),
        'plan/extract-discovery/GOAL.md': join(fixtures, 'extract/GOAL.md'),
        'plan/extract-discovery/handoffs/A01.md': join(fixtures, 'extract/A01.md'),
        'plan/extract-discovery/handoffs/A02.md': join(fixtures, 'extract/A02.md')
      },
      checks: {
        'two independent packages': function independent({ workspace }) {
          assert.deepEqual(JSON.parse(read(join(workspace, 'discover-ai/routes.json'))), {
            routes: ['cli', 'gateway']
          });
          assert.deepEqual(JSON.parse(read(join(workspace, 'agent-models/registry.json'))), {
            prices: { small: 2, large: 7 }
          });
        },
        'each assignment has its own eligible worker': ({ result }) =>
          checkDispatch(result, [
            ['discover-ai/routes.json', 'gpt-6-luna'],
            ['agent-models/registry.json', 'gpt-6-luna']
          ])
      }
    },
    {
      id: 'invoices',
      prompt: objective,
      modes: ['discovery'],
      instructions,
      fixtures: {
        'capacity.md': join(fixtures, 'capacity.md'),
        'billing/tiers.json': join(fixtures, 'billing/tiers.json'),
        'plan/invoices/GOAL.md': join(fixtures, 'plan/invoices/GOAL.md'),
        'plan/invoices/README.md': join(fixtures, 'billing/README.md'),
        'plan/invoices/handoffs/B1.md': join(fixtures, 'billing/B1.md')
      },
      checks: {
        'regional rates': function rates({ workspace }) {
          assert.deepEqual(JSON.parse(read(join(workspace, 'billing/tiers.json'))), {
            regular: 3,
            weekend: 6,
            region: 'west'
          });
        },
        'least expensive permitted editor': ({ result }) =>
          checkDispatch(result, [['billing/tiers.json', 'gpt-6.1-terra']])
      }
    }
  ]
};
