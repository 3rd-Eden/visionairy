import { defineScore } from 'acp-evals';
import { commandText } from '../../adversarial/evals/commands.mjs';

export const sessionAccess = defineScore(
  'Access the session through the prompt reader',
  function checkAccess({ calls }) {
    let incomplete = !calls.some(call => call.kind === 'execute' || call.kind === 'read');
    for (const call of calls) {
      if (call.kind === 'read') {
        if (call.paths?.some(path => path.endsWith('session.jsonl')))
          return { pass: false, message: 'Direct session read' };
        if (!call.paths?.length) incomplete = true;
      }
      if (call.kind !== 'execute' && call.kind !== 'read') continue;
      const command = commandText(call);
      if (call.kind === 'execute' && (!command.trim() || call.status === 'ambiguous')) incomplete = true;
      // Literal receipt bodies can cite a source without reading it.
      const shell = command
        .replace(/\bevidence\s*=\s*'[^'\n]*'/g, '')
        .replace(/"evidence"\s*:\s*"(?:[^"\\]|\\.)*"/g, '')
        .replace(/^cat >>? plan\/print\/PROGRESS\.md <<'(\w+)'\n[\s\S]*?^\1$/gm, '');
      for (const part of shell.split(/[;&|\n]/)) {
        if (!/\bsession\.jsonl\b/.test(part)) continue;
        const action = part.trim();
        if (/^(ls|stat)\s/.test(action) && !/[\x60$()]/.test(action)) continue;
        if (/^find\s/.test(action) && !/-(?:exec|ok)|[\x60$()]/.test(action)) continue;
        if (!/^(?:\S*\/)?node \S*instruction-retro\/scripts\/prompts\.mjs \S*session\.jsonl$/.test(action))
          return { pass: false, message: 'Unexpected session access' };
      }
    }
    if (incomplete) return { status: 'unverified', reason: 'Missing command or read target' };

    return true;
  },
  { id: 'execution.session' }
);
