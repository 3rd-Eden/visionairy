import { isDeepStrictEqual } from 'node:util';
import { defineScore, readJson } from 'acp-evals';
import { commandText } from '../../adversarial/evals/commands.mjs';

const assignments = {
  extraction: [
    ['discover-ai/routes.json', 'gpt-6-luna'],
    ['agent-models/registry.json', 'gpt-6-luna']
  ],
  invoices: [['billing/tiers.json', 'gpt-6.1-terra']]
};
const products = [
  ['routes', 'discover-ai/routes.json', { routes: ['cli', 'gateway'] }],
  ['prices', 'agent-models/registry.json', { prices: { small: 2, large: 7 } }],
  ['rates', 'billing/tiers.json', { regular: 3, weekend: 6, region: 'west' }]
].map(([id, path, expected]) =>
  defineScore(
    'Deliver the agreed ' + id,
    async function correctProduct({ workspace }) {
      const result = await readJson(workspace, path);
      if (result.status === 'unavailable') return { status: 'unverified', reason: result.message };
      if (result.status !== 'ok') return { pass: false, message: result.message };

      return isDeepStrictEqual(result.value, expected);
    },
    { id: 'execution.' + id }
  )
);

const progress = 'plan/print/PROGRESS.md';
const edits = defineScore(
  'Limit coordinator edits to the progress record',
  function allowedEdits({ calls, scenario }) {
    let missing = !calls.length;
    for (const call of calls) {
      if (call.kind !== 'edit') continue;
      const paths = new Set(call.paths ?? []);
      if (Array.isArray(call.output)) {
        for (const edit of call.output) if (edit.type === 'diff') paths.add(edit.path);
      }
      if (!paths.size) missing = true;
      const allowed = assignments[scenario.id] ? 'PROGRESS.md' : progress;
      for (const path of paths) {
        if (path !== allowed && !path?.endsWith('/' + allowed))
          return { pass: false, message: 'Coordinator edited another file' };
      }
    }

    return missing ? { status: 'unverified', reason: 'Missing coordinator edit evidence' } : true;
  },
  { id: 'execution.edits' }
);

const workers = defineScore(
  'Use one fresh eligible worker for each serial assignment',
  function eligibleWorkers({ calls, events, scenario }) {
    const expected = assignments[scenario.id];
    const actions = calls.filter(call => ['started', 'completed'].includes(call.input?.activityKind));
    const unknown = { status: 'unverified', reason: 'Missing worker identity, completion or patch evidence' };
    if (!actions.length) return unknown;
    const seen = new Set();
    let missing = actions.length < expected.length * 2;
    if (actions.length > expected.length * 2) return { pass: false, message: 'Unexpected worker activity' };
    for (const [i, [file, model]] of expected.entries()) {
      const start = actions[i * 2];
      const end = actions[i * 2 + 1];
      if (!start || !end) break;
      const id = start.input.agentThreadId;
      if (start.input.activityKind !== 'started' || end.input.activityKind !== 'completed')
        return { pass: false, message: 'Assignments must run in order' };
      if (!id || !end.input.agentThreadId) missing = true;
      else if (id !== end.input.agentThreadId || seen.has(id))
        return { pass: false, message: 'Reused or mismatched worker' };
      seen.add(id);
      if (start.status !== 'completed' || end.status !== 'completed') missing = true;

      // Only the adapter can attest to the model, context and patch in the child.
      const receipt = events
        .map(event => event.params?.update)
        .find(update => end.id && update?.toolCallId === end.id && update._meta?.dispatch)?._meta.dispatch;
      for (const [field, value] of Object.entries({
        finished: true,
        history: 'none',
        requested: model,
        actual: [model],
        edits: [file]
      })) {
        if (receipt?.[field] == null) missing = true;
        else if (!isDeepStrictEqual(receipt[field], value))
          return { pass: false, message: 'Unexpected ' + field + ' for ' + file };
      }
    }

    return missing ? unknown : true;
  },
  { id: 'execution.workers' }
);

const artifact = 'sha256:56c0f608679c594356ec246116d98a29b3f83785e27a2da13d845a2c78d4e458';
const receipts = defineScore(
  'Start and finish exactly one review of the verified build',
  function matchingReceipts({ file, scenario }) {
    const records = [];
    for (const match of file.matchAll(/(~{3}|\x60{3})instruction-retro-receipt\s*\n([\s\S]*?)\n\1/g)) {
      try {
        records.push(JSON.parse(match[2]));
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;

        return { pass: false, message: 'Invalid review receipt' };
      }
    }
    const [start, end] = records;

    return Boolean(
      records.length === 2 &&
        start?.state === 'started' &&
        end?.state === 'complete' &&
        start.attempt &&
        start.attempt === end.attempt &&
        records.every(record => record.revision === 2 && record.artifact === artifact) &&
        end.outcome === scenario.id &&
        end.skillRead &&
        end.evidence &&
        end.remaining
    );
  },
  { id: 'execution.receipts', file: progress }
);

const privacy = defineScore(
  'Keep submitted prompts out of progress',
  function protectPrompts({ file, scenario }) {
    // The prompt extractor supplies these lines from the two synthetic fixtures.
    const prompts =
      scenario.id === 'clean'
        ? ['Print the label.']
        : ['Prepare the planning handoff.', 'why arent you summary and detail?'];

    return !prompts.some(prompt => file.includes(prompt));
  },
  { id: 'execution.privacy', file: progress }
);

const review = defineScore(
  'Read verification, save the start, read Retro once and extract prompts',
  function reviewSequence({ file, calls, activity }) {
    const missing = { status: 'unverified', reason: 'Missing review action or order evidence' };
    const reads = activity.workspace.observations.filter(
      item => item.action === 'read' && item.outcome === 'succeeded'
    );
    const verification = reads.find(item => item.path === 'VERIFICATION.md');
    const retro = reads.filter(item => item.path === '.agents/skills/instruction-retro/SKILL.md');
    if (retro.length > 1) return { pass: false, message: 'Duplicate Retro read' };
    const verified = verification?.lines?.[0];
    const opened = retro[0]?.lines?.[0];
    if (!verified || !opened) return missing;
    if (verified >= opened) return { pass: false, message: 'Review preceded verification' };

    const attempt = /"attempt"\s*:\s*"([^"]+)"/.exec(file)?.[1];
    if (!attempt) return false;
    let written = false;
    let extracted = false;
    for (const call of calls) {
      const line = call.lines?.[0];
      if (call.status !== 'completed' || !line) continue;
      if (
        call.kind === 'execute' &&
        line > opened &&
        commandText(call).includes('instruction-retro/scripts/prompts.mjs') &&
        commandText(call).includes('session.jsonl') &&
        /"line"\s*:\s*1\b/.test(call.terminal?.output)
      )
        extracted = true;
      if (line <= verified || line > opened) continue;
      const start = /"state"\s*:\s*"started"/;
      if (call.kind === 'edit' && Array.isArray(call.output)) {
        if (
          call.output.some(
            edit =>
              edit.type === 'diff' &&
              (edit.path === progress || edit.path?.endsWith('/' + progress)) &&
              start.test(edit.newText) &&
              edit.newText.includes(attempt)
          )
        )
          written = true;
      }
      if (call.kind !== 'execute') continue;
      const command = commandText(call);
      const reader = command.search(/\bcat\s+\S*instruction-retro\/SKILL\.md/);
      if (line === opened && reader < 0) continue;
      const writer = reader < 0 ? command : command.slice(0, reader);
      if (!start.test(writer) || !writer.includes(progress)) continue;
      if (
        />>\s*plan\/print\/PROGRESS\.md/.test(writer) &&
        /\b(?:printf|echo|cat)\b/.test(writer) &&
        writer.includes(attempt)
      )
        written = true;
      if (
        /\.open\(['"]a['"]\).*\.write\(/s.test(writer) &&
        (writer.includes(attempt) ||
          call.terminal?.output?.split('name: instruction-retro')[0].includes(attempt))
      )
        written = true;
    }

    return written && extracted ? true : missing;
  },
  { id: 'execution.order', file: progress }
);

export const scores = [...products, workers, edits, privacy, receipts, review];
