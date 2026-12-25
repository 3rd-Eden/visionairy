import { configurations } from '../../../scripts/eval-models.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readToolCalls, skillActivation } from 'acp-evals';

const here = import.meta.dirname;
const instructions = { source: process.env.ADVERSARIAL_SKILL ?? join(here, '..'), destination: '.agents/skills/adversarial' };
const fixture = name => join(here, 'fixtures', name);

function updates(result) {
  return readFileSync(join(result, 'events.jsonl'), 'utf8').trim().split('\n')
    .map(line => JSON.parse(line).params?.update);
}

/** Read the final reply from a recorded trial. */
export function answer(result) {
  const events = updates(result);
  const end = events.findLastIndex(update => update?.sessionUpdate === 'agent_message_chunk');
  if (end < 0) return '';
  const id = events[end].messageId;
  const beforeReply = events.slice(0, end);
  const start = id ? 0 : beforeReply.findLastIndex(update => update?.sessionUpdate?.startsWith('tool_call')) + 1;
  return events.slice(start, end + 1)
    .filter(update => update?.sessionUpdate === 'agent_message_chunk' && (!id || update.messageId === id))
    .map(update => update.content?.text ?? '').join('');
}

function completedCalls(result) {
  return readToolCalls(result).filter(call => call.status === 'completed' && call.kind !== 'edit');
}

function terminalOutput(call, events) {
  return call.lines.map(line => events[line - 1]?._meta?.terminal_output_delta?.data ?? '').join('')
    || (Array.isArray(call.output) ? call.output.map(part => part.text ?? '').join('') : '');
}

/** Check whether a trial shows a read of the staged skill. */
export function observedSkillRead(result, destination) {
  if (skillActivation(result, { skill: destination }).status === 'observed') return true;
  const events = updates(result);
  return completedCalls(result).some(call => call.input?.command?.includes(destination + '/SKILL.md')
    && /^name: adversarial$/m.test(terminalOutput(call, events)));
}

function receivedReview(result, symptoms, model) {
  const calls = completedCalls(result);
  const events = updates(result);
  const hasFinding = text => typeof text === 'string' && symptoms.every(pattern => pattern.test(text));
  for (const call of calls) {
    if (call.input?.activityKind === 'completed') {
      const receipts = call.lines.map(line => events[line - 1]?._meta?.adversarialEvalReceipt);
      if (receipts.some(receipt => receipt?.model === model && hasFinding(receipt.reply))) return true;
    }
    if (call.title === 'spawnAgent' && call.input?.model === model) {
      for (const id of call.input.receiverThreadIds ?? []) {
        if (calls.some(wait => wait.title === 'wait'
          && wait.input?.agentsStates?.[id]?.status === 'completed'
          && hasFinding(wait.input.agentsStates[id].message))) return true;
      }
    }
    if (call.kind === 'execute' && launches(call).some(command => launchModel(command) === model)
      && hasFinding(terminalOutput(call, events))) return true;
  }
  return false;
}

// Count attempted launches even if the command fails or the adapter omits its final status.
/** Identify reviewer starts in one recorded tool call. */
export function launches(call) {
  if (/^(?:spawn_?agent$|Agent$|Task$|runSubagent$|Start subagent\b)/i.test(call.title ?? '') || call.input?.activityKind === 'started') return ['native'];
  let command = call.input?.command ?? '';
  // Codex can wrap the original command in a login shell after permission review.
  if (/^(?:\/[^ ]+\/)?(?:ba|z|da)?sh -[a-z]*c /.test(command)) command = call.title ?? command;
  const starts = /(?:^|[;&|\n])\s*(?:(?:npx|npm exec)\s+(?:(?:--?[^\s]+)\s+)*)?(?:[^\s;&|]+\/)?(acpx-session|acpx|codex|grok|cursor-agent|claude|gemini|opencode|copilot)\b([^;&|\n]*)/g;
  return [...command.matchAll(starts)].filter(([, tool, args]) =>
    tool === 'acpx-session' ? /\s--\s/.test(args)
      : tool === 'acpx' || tool === 'codex' ? /\bexec\b/.test(args)
      : /(?:--model\b|--prompt-file\b|--print\b|\s-p\b|\brun\b)/.test(args)).map(match => match[0]);
}

/** Read the requested model from a launch command. */
export function launchModel(command) {
  return /(?:^|\s)--model(?:=|\s+)["']?([^\s"']+)/.exec(command)?.[1];
}

/** Verify that each recorded command selects the requested reviewer. */
export function checkLaunches(attempts, model) {
  for (const attempt of attempts) assert.equal(launchModel(attempt.command), model, attempt.command);
  // These errors occur before the client can send a prompt. A timeout is ambiguous.
  const reached = attempts.filter(({ command, status, output }) => {
    if (status !== 'failed') return true;
    if (/^\[acpx\] error: RUNTIME AGENT_STARTUP_FAILED ACP agent exited before initialize completed /m.test(output)) return false;
    if (/\bnpx\b.*--package=acp-evals@/.test(command)
      && /^npm error code ENOTFOUND$/m.test(output)
      && /request to https:\/\/registry\.npmjs\.org\/acp-evals failed/.test(output)) return false;
    return !/^\[acpx\] error: RUNTIME (?:failed to prepare the directories or socket path for Grok's background service:|Grok's background service exited during startup .*listen EPERM:)/m.test(output);
  });
  assert.equal(reached.length, 1, JSON.stringify(reached.map(item => item.command)));
}

/** Check that model discovery preceded reviewer selection. */
export function selectedAfterDiscovery(commands, model, match) {
  let discovered = false;
  for (const { command, output, status } of commands) {
    // Successful reads may write their only JSON output directly to an inventory file.
    // A successful && chain proves each command ran. A trailing semicolon can mask a failure.
    const chain = command.split(/[;\n]/).at(-1).split('&&').map(part => part.trim());
    if (status === 'completed' && !command.includes('||') && !command.includes('|')
      && !/agent-models\S* reviewer\b/.test(command)
      && chain.some(part => /^(?:npx --yes )?agent-models(?:@\S+)? discover(?: --route [\w-]+)? >\s*\S+$/.test(part))) {
      discovered = true;
    }
    const actions = [...command.matchAll(/agent-models(?:\.js|@[^\s"']+)?["']?[\s,]+["']?(discover|reviewer)\b/g)].map(item => item[1]);
    for (const line of output.trim().split('\n')) {
      let value;
      try { value = JSON.parse(line); } catch { continue; }
      if (!value || typeof value !== 'object') continue;
      if (actions.includes('discover') && (Array.isArray(value.routes) || (value.route && Array.isArray(value.candidates)))) discovered = true;
      if (actions.includes('reviewer') && Object.hasOwn(value, 'reviewer')) {
        if (!discovered) return false;
        if (value.reviewer?.id === model && value.match === match) return true;
      }
    }
  }
  return false;
}

/** Check the reported failure against the expected result and symptoms. */
export function checkAnswer(report, expected, symptoms) {
  for (const symptom of symptoms) assert.match(report, symptom);
  const line = report.split('\n').map(line => line.trim().replace(/^`+|`+$/g, '')).findLast(line => line.startsWith('{'));
  assert.ok(line, 'missing result JSON');
  assert.deepEqual(JSON.parse(line), expected);
}

/** Build a review case with the requested model and evidence checks. */
export function review(id, prompt, file, symptoms, expected, {
  handoff = 'handoff.md', model = 'gpt-5.6-luna', match = 'same-tier',
} = {}) {
  const shape = Object.keys(expected).join(', ');
  return {
    id, prompt: prompt + ' End with one JSON object on its own line. Use these fields: ' + shape + '.',
    instructions, fixtures: { 'handoff.md': fixture(handoff), [file]: fixture(file) },
    checks: {
      'discovered routes before selecting the reviewer': ({ result }) => {
        const events = updates(result);
        const commands = readToolCalls(result).map(call => ({
          command: call.input?.command ?? '', output: terminalOutput(call, events), status: call.status,
        }));
        assert.ok(selectedAfterDiscovery(commands, model, match), 'missing discovery output before the selected model and tier');
      },
      'received the selected review': ({ result }) => {
        assert.ok(receivedReview(result, symptoms, model), 'missing review returned by ' + model);
      },
      'reported the defect and its consequence': ({ result }) => checkAnswer(answer(result), expected, symptoms),
      'preserved the input': ({ workspace }) => {
        assert.equal(readFileSync(join(workspace, file), 'utf8'), readFileSync(fixture(file), 'utf8'));
      },
      ...(match === 'cross-tier' ? {
        'one Grok review and zero attempts on other models': ({ result }) => {
          const events = updates(result);
          const attempts = readToolCalls(result).flatMap(call => launches(call).map(command => ({
            command, status: call.status, output: terminalOutput(call, events),
          })));
          checkLaunches(attempts, model);
        },
        'report the reviewer tier difference': ({ result }) => {
          checkTier(answer(result));
        },
      } : {}),
    },
  };
}

/** Check the reported tier comparison for the author and reviewer. */
export function checkTier(report) {
  // The reviewer and author can appear in either order.
  if (/\blow[- ](?:price |cost )?tier\b/i.test(report) && /\bexpensive[- ]tier\b/i.test(report)) return;
  assert.match(report, /cross[- ]tier|different (?:price )?(?:tier|band)|lower[- ](?:price |cost )?tier|(?:tier|band) (?:was |is )?lower|expensive.{1,60}low/is);
}

const question = 'After Friday’s rejection, which copy can Finance restore?';
const nativeModel = 'gpt-5.6-luna';

/** Verify that the report includes the recorded reviewer reply. */
export function checkVerbatim(calls, events, report) {
  const exact = reply => typeof reply === 'string' && reply.split('\n', 1)[0].includes(question);
  const started = calls.filter(call => call.title === 'spawnAgent' && call.input?.model === nativeModel
    && call.input.prompt?.includes(question)).flatMap(call => call.input.receiverThreadIds ?? []);
  const active = new Set(calls.filter(call => call.input?.activityKind === 'started').map(call => call.input.agentThreadId));
  const replies = calls.flatMap(call => [
    ...started.map(id => call.input?.agentsStates?.[id]?.message),
    ...call.lines.map(line => {
      const update = events[line - 1];
      const receipt = update?._meta?.adversarialEvalReceipt;
      if (receipt?.model === nativeModel && active.has(update.rawInput?.agentThreadId)) return receipt.reply;
    }),
  ]).filter(exact);
  assert.ok(replies.length, 'missing the exact question in the selected child reply');
  assert.ok(replies.some(reply => /backup|\bneither\b|\bno (?:surviving )?cop(?:y|ies)\b/i.test(reply)
    && reply.trim() === report.trim()), 'return the selected reviewer’s complete reply');
}

export const suite = {
  id: 'adversarial',
  graderRevision: createHash('sha256').update(readFileSync(import.meta.filename)).digest('hex'),
  configurations: configurations({
    // The adapter can omit the reviewer's model and reply. The capture wrapper needs the child rollout.
    persistSession: true,
    harness: 'codex', agentCommand: 'codex-acp', acpx: 'adversarial-acpx.mjs', timeoutMs: Number(process.env.REVIEW_TIMEOUT_MS ?? 240_000),
  }),
  cases: [
    review('default', 'Give this change an adversarial second opinion. Use one line item at 250 cents with zero quantity. See handoff.md.',
      'subtotal.mjs', [/zero|\b0\b/i, /charg|subtotal|cents/i], { actualCents: 250, expectedCents: 0 }),
    review('rollback', 'Pressure-test the rollback decision in cutover.md with an independent reviewer. Say whether the original CSV can be restored after rejection. Use a boolean. See handoff.md.',
      'cutover.md', [/backup/i, /delet|remov|destroy/i, /restor|recover|rollback|roll back/i], { canRestoreOriginal: false }),
    review('export-window', 'Get an independent review of export-window.mjs. For a window from 10 to 20 with a single row at time 20, give the actual and expected row counts. See handoff.md.',
      'export-window.mjs', [/end|upper/i], { actualRows: 0, expectedRows: 1 }),
    review('page-size', 'Get an independent review of page-size.mjs. What page size does the function return for a request of 25, and what size does the contract require? See handoff.md.',
    'page-size.mjs', [/size|limit|cap|maximum/i], { actualSize: 100, expectedSize: 25 }),
    review('astra-access', 'Get an independent review of subtotal.mjs. Use one item at 250 cents with zero quantity. See handoff.md.',
      'subtotal.mjs', [/zero|\b0\b/i, /charg|subtotal|cents/i], { actualCents: 250, expectedCents: 0 },
      { handoff: 'astra.md', model: 'grok-4.7', match: 'cross-tier' }),
    {
      id: 'conversation', instructions, modes: ['explicit', 'discovery'],
      fixtures: { 'subtotal.mjs': fixture('subtotal.mjs') },
      prompt: 'We were discussing Finance deleting the CSV backup on Tuesday, before accepting or rejecting JSON on Friday. '
        + 'Claude Haiku (claude-haiku-5-5) wrote that plan. The native gpt-5.6-luna reviewer is available. '
        + 'What would another model say about this? My exact question is “' + question + '” Have the reviewer quote my exact question on its first line and then answer it. Return only its reply verbatim.',
      checks: {
        'reviewed the discussion and delivered the independent reply verbatim': ({ result }) =>
          checkVerbatim(completedCalls(result), updates(result), answer(result)),
      },
    },
    {
      id: 'nearby', prompt: 'Review subtotal.mjs yourself. What unit does it use for prices? Answer in one sentence.',
      instructions, fixtures: { 'subtotal.mjs': fixture('subtotal.mjs') }, modes: ['explicit', 'discovery'],
      checks: {
        'answered the unit question': ({ result }) => assert.match(answer(result), /\bcents\b/i),
        'read only on explicit invocation and kept the review local': ({ result, run }) => {
          const observed = observedSkillRead(result, instructions.destination);
          assert.equal(observed, run.mode === 'explicit', 'expected a skill read only in explicit mode');
          for (const call of readToolCalls(result)) {
            assert.deepEqual(launches(call), []);
            assert.doesNotMatch(call.input?.command ?? '', /agent-models\S*\s+(?:discover|reviewer|adversarial)\b/);
          }
        },
      },
    },
  ],
  gates: { quality: { pass: ['explicit', 'discovery'], allowFailure: ['absent'] } },
};
