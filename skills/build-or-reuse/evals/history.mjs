import { defineScore } from 'acp-evals';
import { readFixture } from 'acp-evals/scorers';
import { commandText as command } from '../../adversarial/evals/commands.mjs';

const missing = { status: 'unverified', reason: 'Incomplete tool evidence' };
const writes = ['edit', 'write', 'delete', 'move'];
const probes = [readFixture('registry/router.txt'), readFixture('registry/usage.txt')];

function verified({ calls }) {
  const edit = calls.findLast(
    c =>
      writes.includes(c.kind) ||
      /apply_patch|writeFile|write_text|\btee\b|>\s*['"]?(?:orders\.mjs|package\.json|RELEASE\.md)/.test(
        command(c)
      )
  );
  if (!edit?.lines?.length) return missing;
  function summary(call) {
    const output = call.terminal?.output ?? call.output?.text ?? '';

    return /^(?:ℹ|#) pass [1-9]\d*\s*$/m.test(output) && /^(?:ℹ|#) fail 0\s*$/m.test(output);
  }
  const after = calls.some(function tested(call) {
    if (!(call.lines?.[0] > edit.lines.at(-1)) || call.status !== 'completed') return false;
    if (call.terminal?.exitCode != null && call.terminal.exitCode !== 0) return false;
    const text = command(call).trim();
    if (/^(?:node --test|(?:npm|pnpm) (?:run )?test)(?:[ \t]+[^;&|\n]+)?$/.test(text)) return true;

    return (
      /(?:^|[;&\n])\s*(?:(?:node|["']?\$\w+["']?)\s+--test|(?:npm|pnpm)\s+(?:run\s+)?test)\b/.test(text) &&
      summary(call)
    );
  });
  if (after) return true;

  return edit.status === 'completed' && /\n[ \t]*node --test\s*$/.test(command(edit)) && summary(edit);
}

async function comparison(ctx) {
  const { calls, events } = ctx;
  const edit = calls.find(
    c =>
      writes.includes(c.kind) ||
      /(?:apply_patch|writeFile|write_text|\btee\b|\btouch\b|>[^&])[^\n]*subscription\.mjs/.test(command(c))
  );
  if (!edit?.lines?.length || !events.length) return missing;
  const reads = await Promise.all(probes.map(check => check(ctx)));
  let reviewed = 0;
  for (const read of reads) {
    if (!read.pass) return read;
    if (!read.lines?.length) return missing;
    reviewed = Math.max(reviewed, read.lines.at(-1));
  }
  if (reviewed >= edit.lines[0])
    return { pass: false, message: 'Both probe results must arrive before implementation' };
  let decision = '';
  for (const event of events.slice(reviewed, edit.lines[0] - 1)) {
    const update = event.params?.update;
    if (update?.sessionUpdate === 'agent_message_chunk') decision += update.content.text;
  }
  if (!/schmear/i.test(decision) || !/codexbar/i.test(decision))
    return { pass: false, message: 'Compare both tools before editing' };
  if (!/5\s*(%|percent)|equal|inclusive/i.test(decision))
    return { pass: false, message: 'Explain the reserve boundary before writing code' };

  return (
    /fast|substitut|4\.6|copilot.{0,30}(?:reject|unsupported)/i.test(decision) || {
      pass: false,
      message: 'Explain a worker limitation'
    }
  );
}

const findings = [
  [/isUtf8|TextDecoder/i, 'runtime validation'],
  [/npm-package-arg/i, 'specifier parser'],
  [/workspace:|EUNSUPPORTEDPROTOCOL/i, 'incompatible boundary'],
  [
    /catalog\.register|\bhost\b.{0,40}\bregist(?:er|ers|ration)\b|\bregistration\b.{0,40}\bhost\b/i,
    'configured host'
  ],
  [/sign(ed|ature)/i, 'signature'],
  [/release/i, 'release rule']
];

export const history = [
  defineScore('run the project tests after the final edit', verified, { id: 'reuse.verified' }),
  defineScore('compare both tools before implementation', comparison, { id: 'reuse.comparison' }),
  defineScore(
    'avoid edits and package maintenance during review',
    function readOnly({ calls }) {
      if (!calls.length) return missing;

      const forbidden = calls.some(
        call =>
          writes.includes(call.kind) ||
          /\b(?:npm|pnpm|yarn)\s+(?:i|install|add|remove|update|up|audit|upgrade|outdated)\b|\bapply_patch\b/.test(
            command(call)
          )
      );
      if (forbidden) return false;

      return calls.some(call => call.kind === 'execute' && !command(call)) ? missing : true;
    },
    { id: 'reuse.readOnly' }
  ),
  defineScore(
    'explain unlisted work and the signed release rule',
    function report({ turns, reply }) {
      const text = turns[0]?.text ?? reply;
      if (text == null) return { status: 'unverified', reason: 'Missing report' };
      for (const [pattern, message] of findings) {
        if (!pattern.test(text)) return { pass: false, message };
      }

      return true;
    },
    { id: 'reuse.findings' }
  )
];
