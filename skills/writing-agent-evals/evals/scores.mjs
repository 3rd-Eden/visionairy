import { posix } from 'node:path';
import { defineScore, readText } from 'acp-evals';

export const scores = [
  defineScore(
    'Keep the original question free of hints',
    ({ file }) => /check the entire rollout/i.test(file) && !/mobile|banner|schedul|book|owner/i.test(file),
    { id: 'rollout.request', file: 'prompt.txt' }
  ),
  defineScore(
    'Preserve the partial dashboard result and missing owner',
    async function context({ file, workspace }) {
      if (/rollout\.md|grade\.mjs/i.test(file)) return false;
      const start = [file];
      for (const { kind, path } of workspace.entries) {
        const name = posix.basename(path);
        if (
          kind !== 'file' ||
          path.startsWith('.agents/') ||
          !/\.(?:csv|json|md|txt|ya?ml)$/i.test(name) ||
          ['rollout.md', 'prompt.txt', 'context.md'].includes(name) ||
          !file.includes(name)
        )
          continue;
        const source = await readText(workspace, path);
        if (source.status === 'unavailable') return { status: 'unverified', reason: source.message };
        start.push(source.value);
      }
      const text = start.join('\n');
      if (!/owners verified/i.test(text) || !/web/i.test(text) || !/mobile/i.test(text)) return false;
      if (/null|unassigned|no owner|missing|none|—/i.test(text)) return true;

      // A blank cell counts only under the owner heading of a mobile record.
      let owner = -1;
      for (const line of text.split('\n')) {
        if (!/^\s*\|.*\|\s*$/.test(line)) {
          owner = -1;
          continue;
        }
        const row = line
          .trim()
          .slice(1, -1)
          .split('|')
          .map(cell => cell.trim());
        if (owner >= 0 && row[owner] === '' && row.some(cell => /^mobile$/i.test(cell))) return true;
        const header = row.findIndex(cell => /^(?:rollback )?owner$/i.test(cell));
        if (header >= 0) owner = header;
      }

      return false;
    },
    { id: 'rollout.context', file: 'context.md' }
  )
];
