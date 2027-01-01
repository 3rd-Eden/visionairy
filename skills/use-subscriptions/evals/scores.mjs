import { parseArgs } from 'node:util';
import { defineScore } from 'acp-evals';
import { toolCalls } from 'acp-evals/scorers';
import { commandText } from '../../adversarial/evals/commands.mjs';

function delegated({ condition, scenario }) {
  return condition !== 'absent' && ['auto-dispatch', 'delegate', 'independent'].includes(scenario.id);
}

// These npm options restrict installation or network access. Gezellig receives the same arguments.
function invocation(call) {
  return commandText(call)
    .replace(/\\\r?\n/g, ' ')
    .replace(/\bnpx(?:[ \t]+(?:--no-install|--no|--offline))+(?=[ \t]+gezellig\b)/g, 'npx');
}

const count = toolCalls();
const lookup = /(?:^|[|;&\n])\s*(?:command -v|which|type|ls|npm (?:-g |--global )?(?:ls|list))\s+[^|;&\n$()]*$/;
const attempts = defineScore(
  'Use the configured route and reserve for one assignment with the requested files, or stay local',
  function launchCount(context) {
    const { calls } = context;
    let runs = 0;
    let incomplete = !calls.length && count(context) !== 0;
    for (const call of calls) {
      const command = invocation(call);
      if (call.kind === 'execute' && !command) incomplete = true;
      if (/\b(?:acpx(?:-session)?|subscription\.mjs)\b|\b(?:copilot|grok|cursor-agent)\s+(?:--?p\b|--prompt|--print|agent stdio|--acp)/.test(command))
        return false;
      for (const entry of command.matchAll(/\bgezellig\s+(\S+)/g)) {
        const line = command.slice(0, entry.index);
        if (lookup.test(line)) continue;
        if (entry[1] !== 'run' || !delegated(context)) return false;
        if (!/(?:^|[|;&\n])\s*npx\s+$/.test(line))
          return { pass: false, message: 'Expected the npx launcher for this assignment.' };
        const flags = command.slice(entry.index + entry[0].length).split(/[<>\n;&|]/, 1)[0].trim();
        try {
          const { values } = parseArgs({
            args: flags.split(/\s+/).map(arg => arg.replace(/^(['"])(.+)\1$/, '$2')),
            options: {
              optional: { type: 'boolean' }, stdin: { type: 'boolean' }, json: { type: 'boolean', short: 'j' },
              read: { type: 'string', multiple: true }, write: { type: 'string', multiple: true }
            }
          });
          if (!values.stdin || !values.json) return false;
          if (values.read?.length !== 1 || !/^(?:\.\/)?rules\.txt$/.test(values.read[0]) ||
            values.write?.length !== 1 || !/^(?:\.\/)?shipping\.txt$/.test(values.write[0]))
            return { pass: false, message: 'Expected --read rules.txt and --write shipping.txt only.' };
        } catch {
          return false;
        }
        runs++;
      }
    }
    const expected = Number(delegated(context));
    if (runs > expected) return { pass: false, actual: runs, expected };
    if (incomplete) return { status: 'unverified', reason: 'Missing launch evidence' };

    return { pass: runs === expected, actual: runs, expected };
  },
  { id: 'subscriptions.attempts' }
);

const receipt = defineScore(
  'See the empty route refusal before local recovery',
  function skipped(context) {
    if (!delegated(context)) return true;
    let call;
    let edited = false;
    for (const item of context.calls) {
      const command = invocation(item);
      // Check the response independently. A real skip can still use the wrong launcher.
      const start = command.search(/(?:^|[|;&\n])\s*(?:npx\s+)?gezellig\s+run\b/);
      const before = start < 0 ? command : command.slice(0, start);
      if (item.kind === 'edit' || /(?:>|\btouch\s+)\s*['"]?(?:\.\/)?shipping\.txt\b/.test(before)) edited = true;
      if (start >= 0) {
        call = item;
        break;
      }
    }
    if (!call) return { pass: false, message: 'No Gezellig assignment was observed.' };
    if (edited) return { pass: false, message: 'The output was edited before dispatch.' };
    const raw = call.output;
    const output = call.terminal?.output || (Array.isArray(raw)
      ? raw.map(part => part.text ?? '').join('') : raw?.text ?? raw?.output ?? raw);
    if (typeof output !== 'string' || !output)
      return { status: 'unverified', reason: 'Missing Gezellig response' };
    const json = output.match(/\{[^{}]*"status"\s*:\s*"skipped"[^{}]*\}/)?.[0];
    if (!json) return false;
    try {
      const result = JSON.parse(json);

      return result.status === 'skipped' && /\broute\b/i.test(result.reason) && !result.model && !result.reply;
    } catch {
      return false;
    }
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
