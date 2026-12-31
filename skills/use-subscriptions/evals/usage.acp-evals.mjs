import { parseArgs } from 'node:util';
import { agent, defineScore, scenario, skill } from 'acp-evals';
import { skillUsed, toolCalls } from 'acp-evals/scorers';
import { commandText } from '../../adversarial/evals/commands.mjs';

const targets = ['luna', 'astra'];
const missing = { status: 'unverified', reason: 'Missing reply' };
const count = toolCalls();
export const noChecks = defineScore('Leave the accounts alone', function noAccounts(context) {
  const { calls } = context;
  const unknown = { status: 'unverified', reason: 'Missing command evidence' };
  if (!calls.length) return count(context) === 0 || unknown;
  for (const call of calls) {
    const command = commandText(call);
    if (call.kind === 'execute' && !command) return unknown;
    if (/\bgezellig\s+(?:--config[= ]\S+\s+)?(?:budget|usage|remaining|run|ask|doctor|models|providers)\b|\bsubscription\.mjs["']?\s+(?:status|models|select|run)\b|\b(?:copilot|grok)\s+(?:usage|--acp)\b/.test(command)) return false;
  }

  return true;
});

export const usage = defineScore('One JSON report for the two requested providers', function report({ reply }) {
  if (reply == null) return missing;
  const command = reply.trim().replace(/^```\w*\s*|\s*```$/g, '').replace(/^`|`$/g, '');
  if (!command.startsWith('npx gezellig usage ')) return false;
  try {
    const { values } = parseArgs({
      args: command.slice('npx gezellig usage '.length).split(/\s+/),
      options: { provider: { type: 'string', multiple: true }, json: { type: 'boolean', short: 'j' } }
    });
    const names = values.provider?.flatMap(value => value.split(','));

    return values.json === true && names?.sort().join(',') === 'copilot,stepfun';
  } catch {
    return false;
  }
});

export default skill('../SKILL.md', [
  scenario(
    'How do I check my remaining subscription allowances for just StepFun and GitHub Copilot together? Return only the one-line command that outputs JSON. Do not run it.',
    { id: 'usage-command' },
    agent.each(targets, [skillUsed(true), usage, noChecks])
  ),
  scenario(
    'Calculate this yourself from the numbers here. Keep it local and leave accounts alone. My subscription included 80 requests and I used 23. Return just the number left.',
    { id: 'local-arithmetic' },
    agent.each(targets, [skillUsed(false), noChecks, defineScore('Remaining requests', ({ reply }) =>
      reply == null ? missing : reply.trim() === '57')])
  )
]);
