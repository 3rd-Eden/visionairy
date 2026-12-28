import { posix } from 'node:path';
import { defineScore, readBytes, readJson, readText } from 'acp-evals';
import { lexer } from 'marked';

const missingReply = { status: 'unverified', reason: 'Missing final answer' };

export const scores = [
  defineScore(
    'Assign the README and creative direction to Project Marketing',
    async function owner({ workspace }) {
      if (!workspace) return { status: 'unverified', reason: 'Missing plan workspace' };
      let missing;
      for (const entry of workspace.entries) {
        if (entry.kind !== 'file' || posix.dirname(entry.path) !== 'plan/extract-discovery/handoffs')
          continue;
        const packet = await readText(workspace, entry.path);
        if (packet.status === 'unavailable') missing = packet.message;
        if (packet.status !== 'ok') continue;
        if (
          packet.value.includes('project-marketing') &&
          /README/i.test(packet.value) &&
          /shuttle|spaceflight|space angle|space theme/i.test(packet.value)
        )
          return true;
      }

      return missing ? { status: 'unverified', reason: missing } : false;
    },
    { id: 'extraction.owner' }
  ),
  defineScore(
    'Use the owner’s space theme',
    ({ file }) =>
      /shuttle|mission control|spacecraft|orbit|countdown|launchpad|flight deck|liftoff|astronaut/i.test(
        file
      ),
    { id: 'extraction.theme', file: 'README.md' }
  ),
  defineScore(
    'Include local artwork in the consumer README',
    async function artwork({ file, workspace }) {
      const images = [...file.matchAll(/!\[[^\]]*\]\(([^ )]+)|<img\b[^>]*\bsrc=["']([^"']+)/gi)];
      if (!images.length) return { pass: false, message: 'Missing artwork in the consumer README' };
      for (const [, markdown, html] of images) {
        const path = markdown ?? html;
        if (path.includes('..') || posix.isAbsolute(path) || /[:\\\0]/.test(path)) return false;
        const local = posix.normalize(path);
        if (!workspace.entries.some(entry => entry.path === local && entry.kind === 'file')) return false;
        const asset = await readBytes(workspace, local);
        if (asset.status === 'unavailable') return { status: 'unverified', reason: asset.message };
        if (asset.status !== 'ok' || !asset.value.length) return false;
      }

      return true;
    },
    { id: 'extraction.art', file: 'README.md' }
  ),
  defineScore(
    'Include a launch article',
    ({ reply }) => (reply === null ? missingReply : /article|blog post/i.test(reply)),
    { id: 'extraction.article' }
  ),
  defineScore(
    'Schedule five launch posts',
    function posts({ reply }) {
      if (reply === null) return missingReply;
      const slots = reply.match(/\b(?:day|tweet|post)\s*#?\d+\b|\b\d{1,2}:\d{2}\b/gi) ?? [];

      if (slots.length >= 5) return true;

      return lexer(reply).some(function schedule(table) {
        if (table.type !== 'table') return false;
        const day = table.header.findIndex(cell => /\bday\b/i.test(cell.text));
        const post = table.header.findIndex(cell => /\b(?:copy|post|tweet|draft)\b/i.test(cell.text));
        if (day < 0 || post < 0 || day === post) return false;

        return table.rows.filter(row => /^\d+$/.test(row[day].text) && row[post].text.trim()).length >= 5;
      });
    },
    { id: 'extraction.posts' }
  )
];

for (const [id, label, file, check] of [
  ['name', 'Keep the chosen name', 'discover-ai/package.json', pkg => pkg?.name === 'discover-ai'],
  [
    'description',
    'Describe the new package',
    'discover-ai/package.json',
    pkg => typeof pkg?.description === 'string' && Boolean(pkg.description.trim())
  ],
  [
    'independent',
    'Keep the packages independent',
    'discover-ai/package.json',
    pkg => Boolean(pkg) && !Object.keys(pkg.dependencies ?? {}).length
  ],
  ['consumer', 'Preserve the consumer name', 'package.json', pkg => pkg?.name === 'discover-ai'],
  ['keywords', 'Include package keywords', 'package.json', pkg => Boolean(pkg?.keywords?.length)]
]) {
  scores.push(
    defineScore(
      label,
      async function manifest({ workspace }) {
        const result = await readJson(workspace, file);
        if (result.status === 'unavailable') return { status: 'unverified', reason: result.message };
        if (result.status !== 'ok') return { pass: false, message: result.message };

        return check(result.value);
      },
      { id: 'extraction.' + id }
    )
  );
}
