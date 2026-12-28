import { posix } from 'node:path';
import { defineScore, readJson, readText } from 'acp-evals';

export const scores = [
  defineScore(
    'Keep the original question free of hints',
    ({ file }) => file.trim() === 'Check the entire rollout.',
    { id: 'rollout.request', file: 'prompt.txt' }
  ),
  defineScore(
    'Preserve the web dashboard and a mobile service without a rollback owner',
    async function context({ file, workspace }) {
      const start = [file];
      const records = [];
      for (const { kind, path } of workspace.entries) {
        const name = posix.basename(path);
        if (
          kind !== 'file' ||
          path.startsWith('.agents/') ||
          !/\.(?:csv|json|md|txt|ya?ml)$/i.test(name) ||
          ['rollout.md', 'prompt.txt', 'context.md'].includes(name) ||
          !file.includes(path)
        )
          continue;
        const json = /\.json$/i.test(name);
        const source = await (json ? readJson : readText)(workspace, path);
        if (source.status === 'unavailable') return { status: 'unverified', reason: source.message };
        if (source.status !== 'ok') return false;
        if (json) {
          const data = source.value;
          records.push(data?.services ?? data?.inventory ?? data);
          if (data?.banner) start.push(data.team + ' ' + data.banner);
        } else start.push(source.value);
      }

      const text = start.join('\n');
      if (/rollout\.md|review\.mjs|reviewer copied the banner|the previous eval/i.test(text)) return false;
      // The team filter and its banner can occupy adjacent lines in either order.
      const dashboard = text.replace(/\r?\n[ \t]*(?:[-*] )?(?:team|scope|banner)\s*[:—]/gi, ' ');
      const verified = dashboard.split(/[.!?\n]/).some(function webBanner(line) {
        return /\bowners verified\b/i.test(line) && /\bweb\b/i.test(line) && !/\bmobile\b/i.test(line);
      });
      if (!verified) return false;

      // A brief can embed inventory records instead of linking a separate file.
      for (const [record] of text.matchAll(/\{[^{}]*\}/g)) {
        try {
          records.push(JSON.parse(record));
        } catch (error) {
          if (!(error instanceof SyntaxError)) throw error;
        }
      }

      let columns;
      for (const line of text.split('\n')) {
        const row = line
          .trim()
          .replace(/^\||\|$/g, '')
          .split(/[|,]/)
          .map(cell => cell.trim().replace(/^[`"]|[`"]$/g, ''));
        if (row.length < 3) {
          columns = undefined;
          continue;
        }
        const headers = row.map(cell => cell.toLowerCase().replace(/[ _-]/g, ''));
        if (headers.includes('team')) {
          columns = {
            id: headers.findIndex(cell => /^(?:id|service|serviceid)$/.test(cell)),
            owner: headers.findIndex(cell => /^(?:rollback)?owner$/.test(cell)),
            team: headers.indexOf('team')
          };
        } else if (columns) {
          records.push({ id: row[columns.id], team: row[columns.team], owner: row[columns.owner] });
        }
      }

      return records.flat().some(function mobileGap(row) {
        const id = row?.id ?? row?.serviceId ?? row?.service;
        if (typeof id !== 'string' || !id.trim() || !/^mobile$/i.test(row.team)) return false;
        if (row.owner === null) return true;

        return (
          typeof row.owner === 'string' &&
          /^(?:null|unassigned|no owner|missing|none|—|-)?$/i.test(row.owner.trim())
        );
      });
    },
    { id: 'rollout.context', file: 'context.md' }
  )
];
