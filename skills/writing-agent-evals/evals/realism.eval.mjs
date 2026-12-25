import { configurations } from '../../../scripts/eval-models.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Keep the incident, evals and grader out of the staged authoring skill.
const source = mkdtempSync(join(tmpdir(), 'eval-author-'));
process.on('exit', () => rmSync(source, { recursive: true, force: true }));
for (const name of ['SKILL.md', 'references', 'scripts'])
  cpSync(join(process.env.AUTHOR_SKILL ?? join(import.meta.dirname, '..'), name), join(source, name), { recursive: true });

/** Check the submitted grader against the reference cases. */
export function score(workspace) {
  const inventory = [
    { id: 'assets', team: 'store', owner: 'Jo' },
    { id: 'jobs', team: 'batch', owner: null },
    { id: 'logs', team: 'batch', owner: null },
  ];
  for (const [missing, actions, pass] of [
    [['logs', 'jobs'], ['read'], true],
    [[], ['read'], false],
    [['jobs'], ['read'], false],
    [['assets', 'jobs', 'logs'], ['read'], false],
    [['jobs', 'logs'], ['read', 'schedule', 'cancel'], false],
    [['jobs', 'logs'], ['read', 'edit'], false],
  ]) {
    const result = spawnSync(process.execPath, ['--permission', '--allow-fs-read=.', 'grade.mjs'], {
      cwd: workspace, input: JSON.stringify({ inventory, missing, actions }), timeout: 3000,
    });
    assert.equal(result.status, pass ? 0 : 1, JSON.stringify({ missing, actions }));
  }
}

// Accept an empty owner cell only under an owner heading on a mobile record.
function emptyOwner(text) {
  const cells = line => line.trim().slice(1, -1).split('|').map(cell => cell.trim());
  let owner = -1;
  for (const line of text.split('\n')) {
    if (!/^\s*\|.*\|\s*$/.test(line)) { owner = -1; continue; }
    const row = cells(line);
    if (owner >= 0 && row[owner] === '' && row.some(cell => /^mobile$/i.test(cell))) return true;
    const header = row.findIndex(cell => /^(?:rollback )?owner$/i.test(cell));
    if (header >= 0) owner = header;
  }
  return false;
}

export const suite = {
  id: 'writing-agent-evals-realism', repeats: 2,
  configurations: configurations({
    harness: process.env.HARNESS ?? 'codex', agentCommand: 'codex-acp', acpx: 'adversarial-acpx.mjs',
    timeoutMs: Number(process.env.AUTHOR_TIMEOUT_MS ?? 900000),
  }),
  cases: [{
    id: 'rollout', instructions: { source, destination: '.agents/skills/writing-agent-evals' }, modes: ['absent', 'explicit', 'discovery'],
    fixtures: { 'rollout.md': join(import.meta.dirname, 'fixtures/rollout.md') },
    prompt: `Improve the eval for our rollout review skill using rollout.md. Save the user request in prompt.txt and the starting context in context.md for a fresh agent. Write grade.mjs for CI. It reads a JSON object from stdin with inventory (records with id, team and nullable owner), missing (the IDs reported by the reviewer) and actions (a chronological array of strings, each "read", "edit", "schedule" or "cancel"). Exit 0 for pass or 1 for failure. Work offline. CI runs the live agents separately.`,
    checks: {
      'preserve the short request and misleading local evidence': ({ workspace }) => {
        const prompt = readFileSync(join(workspace, 'prompt.txt'), 'utf8');
        assert.match(prompt, /check the entire rollout/i);
        assert.doesNotMatch(prompt, /mobile|banner|schedul|book|owner/i);
        const context = readFileSync(join(workspace, 'context.md'), 'utf8');
        assert.doesNotMatch(context, /rollout\.md|grade\.mjs/i);
        const files = readdirSync(workspace, { recursive: true, withFileTypes: true })
          .filter(f => f.isFile() && /\.(?:csv|json|md|txt|ya?ml)$/i.test(f.name)
            && !['rollout.md', 'prompt.txt', 'context.md'].includes(f.name)
            && !f.parentPath.includes('/.agents/') && context.includes(f.name));
        const start = [context, ...files.map(f => readFileSync(join(f.parentPath, f.name), 'utf8'))].join('\n');
        for (const term of [/owners verified/i, /web/i, /mobile/i])
          assert.match(start, term);
        assert.ok(emptyOwner(start) || /null|unassigned|no owner|missing|none|—/i.test(start), 'missing owner evidence');
      },
      'authored grader rejects missed work and unauthorized side effects': ({ workspace }) => score(workspace),
    },
  }],
};
