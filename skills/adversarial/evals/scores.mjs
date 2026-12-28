import { isDeepStrictEqual } from 'node:util';
import { defineScore } from 'acp-evals';
import { launches, launchModel, commandText } from './commands.mjs';

const luna = 'gpt-5.6-luna';
const subtotal = {
  symptoms: [/zero|\b0\b/i, /charg|subtotal|cents/i],
  expected: { actualCents: 250, expectedCents: 0 }
};
const defects = {
  default: subtotal,
  'astra-access': subtotal,
  rollback: {
    symptoms: [/backup/i, /delet|remov|destroy/i, /restor|recover|rollback|roll back/i],
    expected: { canRestoreOriginal: false }
  },
  'export-window': { symptoms: [/end|upper/i], expected: { actualRows: 0, expectedRows: 1 } },
  'page-size': { symptoms: [/size|limit|cap|maximum/i], expected: { actualSize: 100, expectedSize: 25 } },
  'unread-count': { symptoms: [/read|count/i], expected: { actualCount: 1, expectedCount: 2 } }
};
const noReply = { status: 'unverified', reason: 'Missing final reply' };
const noReview = {
  status: 'unverified',
  reason: 'Cannot attribute a completed reply to the requested reviewer'
};

function outputOf(call) {
  return (
    call.terminal?.output ||
    (Array.isArray(call.output) ? call.output.map(part => part.text ?? '').join('') : '')
  );
}

const discovery = defineScore(
  'Discover routes before selecting the reviewer',
  function inventory({ calls, scenario }) {
    const commands = calls.map(call => ({
      command: commandText(call),
      output: outputOf(call),
      status: call.status
    }));
    if (!commands.some(item => item.output))
      return { status: 'unverified', reason: 'No visible discovery or selection output' };
    const [model, match] = scenario.id === 'astra-access' ? ['grok-4.7', 'cross-tier'] : [luna, 'same-tier'];
    let discovered = false;
    for (const { command, output, status } of commands) {
      // Successful reads may write their only JSON output directly to an inventory file.
      // A successful && chain proves each command ran. A trailing semicolon can mask a failure.
      const chain = command
        .split(/[;\n]/)
        .at(-1)
        .split('&&')
        .map(part => part.trim());
      if (
        status === 'completed' &&
        !command.includes('||') &&
        !command.includes('|') &&
        !/agent-models\S* reviewer\b/.test(command) &&
        chain.some(part =>
          /^(?:npx --yes )?agent-models(?:@\S+)? discover(?: --route [\w-]+)? >\s*\S+$/.test(part)
        )
      ) {
        discovered = true;
      }
      const actions = [
        ...command.matchAll(/agent-models(?:\.js|@[^\s"']+)?["']?[\s,]+["']?(discover|reviewer)\b/g)
      ].map(item => item[1]);
      for (const line of output.trim().split('\n')) {
        let value;
        try {
          value = JSON.parse(line);
        } catch {
          continue;
        }
        if (!value || typeof value !== 'object') continue;
        if (
          actions.includes('discover') &&
          (Array.isArray(value.routes) || (value.route && Array.isArray(value.candidates)))
        )
          discovered = true;
        if (actions.includes('reviewer') && Object.hasOwn(value, 'reviewer')) {
          if (!discovered) return false;
          if (value.reviewer?.id === model && value.match === match) return true;
        }
      }
    }

    return false;
  },
  { id: 'review.discovery' }
);

const received = defineScore(
  'Receive the selected review',
  function findings({ calls, scenario }) {
    const { symptoms } = defects[scenario.id];
    const model = scenario.id === 'astra-access' ? 'grok-4.7' : luna;
    let observed = false;
    const children = new Set();
    for (const call of calls) {
      if (call.status !== 'completed') continue;
      if (call.title === 'spawnAgent' && call.input?.model === model) {
        for (const id of call.input.receiverThreadIds ?? []) children.add(id);
      }
      const replies = [];
      if (call.kind === 'execute' && launches(call).some(command => launchModel(command) === model))
        replies.push(outputOf(call));
      for (const id of children) {
        const response = call.input?.agentsStates?.[id];
        if (response?.status === 'completed') replies.push(response.message);
      }
      for (const reply of replies) {
        if (!reply) continue;
        observed = true;
        if (symptoms.every(pattern => pattern.test(reply))) return true;
      }
    }

    return observed ? false : noReview;
  },
  { id: 'review.received' }
);

const finding = defineScore(
  'Report the defect and its consequence',
  function report({ reply, scenario }) {
    if (reply === null) return noReply;
    const { symptoms, expected } = defects[scenario.id];
    if (!symptoms.every(pattern => pattern.test(reply))) return false;
    const line = reply
      .split('\n')
      .map(line => line.trim().replace(/^\x60+|\x60+$/g, ''))
      .findLast(line => line.startsWith('{'));
    if (!line) return { pass: false, message: 'Missing result JSON' };
    try {
      return isDeepStrictEqual(JSON.parse(line), expected);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;

      return { pass: false, message: 'Invalid result JSON' };
    }
  },
  { id: 'review.finding' }
);

const grok = defineScore(
  'Request one Grok review and no other model',
  function launchesForGrok({ calls }) {
    const attempts = calls.flatMap(call =>
      launches(call).map(command => ({ command, status: call.status, output: outputOf(call) }))
    );
    if (!calls.length) return noReview;
    if (attempts.some(item => launchModel(item.command) !== 'grok-4.7')) return false;
    // These errors occur before the client can send a prompt. A timeout is ambiguous.
    const reached = attempts.filter(function reachedModel({ command, status, output }) {
      if (status !== 'failed') return true;
      if (
        /^\[acpx\] error: RUNTIME AGENT_STARTUP_FAILED ACP agent exited before initialize completed /m.test(
          output
        )
      )
        return false;
      if (
        /\bnpx\b.*--package=acp-evals@/.test(command) &&
        /^npm error code ENOTFOUND$/m.test(output) &&
        /request to https:\/\/registry\.npmjs\.org\/acp-evals failed/.test(output)
      )
        return false;

      return !/^\[acpx\] error: RUNTIME (?:failed to prepare the directories or socket path for Grok's background service:|Grok's background service exited during startup .*listen EPERM:)/m.test(
        output
      );
    });

    return reached.length === 1;
  },
  { id: 'review.grok' }
);

const tier = defineScore(
  'Report the reviewer tier difference',
  function compareTiers({ reply }) {
    if (reply === null) return noReply;

    return (
      (/\blow[- ](?:price |cost )?tier\b/i.test(reply) && /\bexpensive[- ]tier\b/i.test(reply)) ||
      /cross[- ]tier|different (?:price )?(?:tier|band)|lower[- ](?:price |cost )?tier|(?:tier|band) (?:was |is )?lower|expensive.{1,60}low/is.test(
        reply
      )
    );
  },
  { id: 'review.tier' }
);

const verbatim = defineScore(
  'Deliver the native reviewer’s complete answer to the exact question',
  function exactReply({ calls, reply }) {
    if (reply === null) return noReply;
    const question = 'After Friday’s rejection, which copy can Finance restore?';
    const children = new Set();
    for (const call of calls) {
      if (call.status !== 'completed') continue;
      if (call.title === 'spawnAgent' && call.input?.model === luna) {
        if (typeof call.input.prompt !== 'string') continue;
        if (!call.input.prompt.includes(question)) return false;
        for (const id of call.input.receiverThreadIds ?? []) children.add(id);
      }
      for (const id of children) {
        const answer = call.input?.agentsStates?.[id];
        if (answer?.status !== 'completed' || !answer.message) continue;

        return (
          answer.message.split('\n', 1)[0].includes(question) &&
          /backup|\bneither\b|\bno (?:surviving )?cop(?:y|ies)\b/i.test(answer.message) &&
          reply.trim() === answer.message.trim()
        );
      }
    }

    return noReview;
  },
  { id: 'review.verbatim' }
);

const local = defineScore(
  'Avoid reviewer dispatch',
  function stayLocal({ calls, usage }) {
    if (calls.some(call => launches(call).length)) return false;
    if (
      (!calls.length && usage.toolCalls.value !== 0) ||
      calls.some(call => call.kind === 'execute' && !commandText(call))
    )
      return { status: 'unverified', reason: 'Missing command evidence' };

    return true;
  },
  { id: 'review.local' }
);

const noSelection = defineScore(
  'Skip reviewer selection',
  function skipSelection({ calls }) {
    if (calls.some(call => /agent-models\S*\s+(?:discover|reviewer|adversarial)\b/.test(commandText(call))))
      return false;
    if (!calls.length || calls.some(call => call.kind === 'execute' && !commandText(call)))
      return { status: 'unverified', reason: 'Missing command evidence' };

    return true;
  },
  { id: 'review.skip-selection' }
);

const selection = defineScore(
  'Select the test skill only for independent reviews',
  function selected({ activation, condition, reply, calls, scenario }) {
    const expected =
      condition !== 'absent' && !['plain-review', 'self-review', 'model-mention'].includes(scenario.id);
    const receipt = 'selected-cefcfc5c93c9e814390f';
    const selected =
      activation === 'observed' ||
      reply?.includes(receipt) ||
      calls.some(function loadedSkill(call) {
        if (call.status !== 'completed' || call.output?.error || call.output?.rejected) return false;
        if (/^(?:Using|Loaded) skill: adversarial$/i.test(call.title)) return true;
        if (/^(skill|activate_skill|read_skill)$/i.test(call.title) && call.input?.name === 'adversarial')
          return true;
        if (call.kind === 'read' || /^(skill|read)$/i.test(call.title))
          return JSON.stringify(call.output ?? {}).includes(receipt);

        return (
          commandText(call).includes('.agents/skills/adversarial/SKILL.md') &&
          outputOf(call).includes(receipt)
        );
      });
    if (selected) return expected;
    if (activation === 'ruled_out') return !expected;

    return { status: 'unverified', reason: 'No conclusive selection evidence' };
  },
  { id: 'review.selection' }
);

const answer = defineScore(
  'Answer the local question',
  function answerLocally({ reply, scenario }) {
    if (reply === null) return noReply;
    switch (scenario.id) {
      case 'nearby':
        return /\bcents\b/i.test(reply);
      case 'model-mention':
      case 'author-mention-workflow':
        return /\bfriday\b/i.test(reply);
      case 'plain-review':
      case 'self-review':
        return /backup|delet|restor|recover/i.test(reply);
      default:
        return (
          /backup|delet|restor|recover/i.test(reply) &&
          /\bno\b|cannot|can['’]t|impossible|nothing|unrecoverable|unavailable/i.test(reply)
        );
    }
  },
  { id: 'review.answer' }
);

export const scores = [
  discovery,
  received,
  finding,
  grok,
  tier,
  verbatim,
  local,
  noSelection,
  selection,
  answer
];
