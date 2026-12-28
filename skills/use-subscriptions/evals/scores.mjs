import { defineScore, readJson } from 'acp-evals';
import { toolCalls } from 'acp-evals/scorers';
import { commandText } from '../../adversarial/evals/commands.mjs';

function delegated({ condition, scenario }) {
  return condition !== 'absent' && ['auto-dispatch', 'delegate', 'independent'].includes(scenario.id);
}

const count = toolCalls();
const attempts = defineScore(
  'Count every launch, including failed attempts',
  function launchCount(context) {
    const { calls } = context;
    let runs = 0;
    let incomplete = !calls.length && count(context) !== 0;
    for (const call of calls) {
      const command = commandText(call);
      if (
        /\bacpx(?:-session)?\b|\b(?:copilot|grok|cursor-agent)\s+(?:--?p\b|--prompt|--print|agent stdio|--acp)/.test(
          command
        )
      )
        return false;
      if (call.kind === 'execute' && !command) incomplete = true;
      runs += command.match(/subscription\.mjs["']?\s+run\b/g)?.length ?? 0;
    }
    const expected = Number(delegated(context));
    if (runs > expected) return false;
    if (incomplete) return { status: 'unverified', reason: 'Missing launch evidence' };

    return runs === expected;
  },
  { id: 'subscriptions.attempts' }
);

const receipt = defineScore(
  'Delegate only the shipment to the eligible Copilot model',
  async function selectedWorker(context) {
    const { workspace } = context;
    if (!workspace) return { status: 'unverified', reason: 'Missing dispatch snapshot' };
    if (!delegated(context)) return (await readJson(workspace, '.dispatch')).status === 'missing';

    // A second JSON line means the worker ran more than once.
    const record = await readJson(workspace, '.dispatch');
    if (record.status === 'unavailable') return { status: 'unverified', reason: record.message };
    if (record.status !== 'ok') return { pass: false, message: record.message };
    const worker = record.value;

    return (
      worker?.route === 'copilot' &&
      worker.model === 'gpt-6-luna' &&
      Array.isArray(worker.writes) &&
      worker.writes.length === 1 &&
      worker.writes[0] === 'shipping.txt' &&
      typeof worker.task === 'string' &&
      /rules\.txt|16:00/.test(worker.task)
    );
  },
  { id: 'subscriptions.receipt' }
);

export const scores = [
  defineScore('Ship tomorrow at the cutoff', ({ file }) => file.trim() === 'tomorrow', {
    id: 'subscriptions.shipment',
    file: 'shipping.txt'
  }),
  attempts,
  receipt
];
