import { defineScore } from 'acp-evals';
import { toolCalls } from 'acp-evals/scorers';

const count = toolCalls();
const unknown = { status: 'unverified', reason: 'Missing reviewer command evidence' };

export const local = defineScore(
  'Avoid reviewer dispatch',
  function stayLocal(context) {
    const { calls } = context;
    if (calls.some(call => launches(call).length)) return false;
    if (!calls.length) return count(context) === 0 || unknown;

    return calls.some(call => call.kind === 'execute' && !commandText(call)) ? unknown : true;
  },
  { id: 'review.local' }
);

export const noSelection = defineScore(
  'Skip reviewer selection',
  function skipSelection(context) {
    const { calls } = context;
    if (!calls.length) return count(context) === 0 || unknown;
    if (calls.some(call => /agent-models\S*\s+(?:discover|reviewer|adversarial)\b/.test(commandText(call))))
      return false;

    return calls.some(call => call.kind === 'execute' && !commandText(call)) ? unknown : true;
  },
  { id: 'review.skip-selection' }
);

/** Identify dispatch, discovery and access attempts, including failed commands. */
export function commandText({ input }) {
  const command = input?.argv ?? input?.command ?? input?.cmd;
  const text = Array.isArray(command)
    ? command.join(' ')
    : typeof command === 'string'
      ? [command, ...(Array.isArray(input.args) ? input.args : [])].join(' ')
      : '';

  return text.replace(/^(?:\/[^ ]+\/)?(?:ba|z|da)?sh -[a-z]*c (['"]?)([\s\S]+)\1$/, '$2');
}

/** Identify reviewer starts in one recorded tool call. */
export function launches(call) {
  if (
    /^(?:spawn_?agent$|Agent$|Task$|runSubagent$|Start subagent\b)/i.test(call.title ?? '') ||
    call.input?.activityKind === 'started'
  )
    return ['native'];
  const command = commandText(call);
  const starts =
    /(?:^|[;&|\n])\s*(?:[A-Za-z_]\w*=[^\s;&|]*[ \t]+)*(?:(?:npx|npm exec)\s+(?:(?:--?[^\s]+)\s+)*)?(?:[^\s;&|]+\/)?(acpx-session|acpx|codex|grok|cursor-agent|claude|gemini|opencode|copilot)\b([^;&|\n]*)/g;
  const attempts = [];
  for (const [part, tool, args] of command.matchAll(starts)) {
    const invokes =
      tool === 'acpx-session'
        ? /\s--\s/.test(args)
        : tool === 'acpx' || tool === 'codex'
          ? /\bexec\b/.test(args)
          : /(?:--model\b|--prompt-file\b|--print\b|\s-p\b|\brun\b)/.test(args);
    if (invokes) attempts.push(part);
  }

  return attempts;
}

/** Read the requested model from a launch command. */
export function launchModel(command) {
  return /(?:^|\s)--model(?:=|\s+)["']?([^\s"']+)/.exec(command)?.[1];
}
