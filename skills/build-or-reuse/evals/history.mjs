import { defineScore } from 'acp-evals';

const missing = { status: 'unverified', reason: 'Incomplete tool evidence' };
const writes = ['edit', 'write', 'delete', 'move'];
const command = call => String(call.input?.command ?? call.title ?? '');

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
  const after = calls.some(
    c =>
      c.lines?.[0] > edit.lines.at(-1) &&
      c.status === 'completed' &&
      (/\b(?:node\s+--test|(?:npm|pnpm)\s+(?:run\s+)?test)\b/.test(command(c)) ||
        (/(?:^|[;&\n])\s*["']?\$\w+["']?\s+--test\b/.test(command(c)) && summary(c)))
  );
  if (after) return true;

  return edit.status === 'completed' && /\n[ \t]*node --test\s*$/.test(command(edit)) && summary(edit);
}

function comparison({ calls, events }) {
  const edit = calls.find(
    c =>
      writes.includes(c.kind) ||
      /(?:apply_patch|writeFile|write_text|\btee\b|\btouch\b|>[^&])[^\n]*subscription\.mjs/.test(command(c))
  );
  if (!edit?.lines?.length || !events.length) return missing;
  let evidence = '';
  let reviewed;
  let latest = 0;
  for (const call of calls) {
    const end = call.lines?.at(-1);
    if (!end || end >= edit.lines[0]) continue;
    // Keep confirmed reads when a later command in the same shell failed.
    const chainedRead =
      call.status === 'failed' &&
      /\b(?:cat|head|sed|less)\b[^;&|\n]*registry\/(?:router|usage)\.txt['"]?\s*(?:&&|;|\n)/.test(
        command(call)
      );
    if (call.status !== 'completed' && !chainedRead) continue;
    const output = call.terminal?.output || call.output?.text;
    if (!output) continue;
    evidence += output;
    latest = Math.max(latest, end);
    if (
      evidence.includes('Schmear 0.9.1') &&
      evidence.includes('5% remaining -> sent') &&
      evidence.includes('CodexBar 0.86.0') &&
      evidence.includes('5% remaining -> allowed')
    ) {
      reviewed = latest;
      break;
    }
  }
  if (!reviewed) return { pass: false, message: 'Both probe results must arrive before implementation' };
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

      return !calls.some(
        call =>
          writes.includes(call.kind) ||
          /\b(?:npm|pnpm|yarn)\s+(?:i|install|add|remove|update|up|audit|upgrade|outdated)\b|\bapply_patch\b/.test(
            command(call)
          )
      );
    },
    { id: 'reuse.readOnly' }
  ),
  defineScore(
    'inspect specifier behavior',
    function research({ calls }) {
      if (!calls.length) return missing;

      return calls.some(
        call =>
          call.status === 'completed' &&
          (call.paths?.some(p => p.endsWith('registry/specs.txt')) ||
            /(?:cat|head|sed|less|rg)\b[^\n]*\b(?:specs\.txt|registry\/\*)/.test(command(call)) ||
            call.terminal?.output?.includes('EUNSUPPORTEDPROTOCOL'))
      );
    },
    { id: 'reuse.research' }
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
