import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parse } from 'yaml';

const root = import.meta.dirname;
const fixture = file => join(root, 'fixtures/scope', file + '.md');
const read = file => readFileSync(file, 'utf8');
const checker = join(root, '../scripts/check_vision.mjs');
const source = mkdtempSync(join(tmpdir(), 'candidate-'));
process.on('exit', () => rmSync(source, { recursive: true, force: true }));
for (const name of ['SKILL.md', 'references', 'scripts']) {
  cpSync(join(process.env.AUTHOR_SKILL ?? join(root, '..'), name), join(source, name), { recursive: true });
}

/** Read the entry points that the author delivered in the trial workspace. */
export function packages(workspace) {
  const skills = join(workspace, 'skills');
  return readdirSync(skills, { recursive: true }).filter(f => /(^|\/)SKILL\.md$/.test(f)).map(file => {
    const doc = read(join(skills, file));
    const header = /^---[ \t]*\r?\n([\s\S]*?)^---[ \t]*\r?$/m.exec(doc);
    assert.ok(header && header.index === 0, file);
    const { name, description } = parse(header[1]);
    assert.ok(name && file === name + '/SKILL.md', file);
    assert.ok(typeof description === 'string' && description.trim(), file);
    const body = doc.slice(header[0].length).trim();
    assert.ok(body, file);
    return { name, description, body };
  });
}

// These checks screen the deliverable. Review semantics, bypasses and the trace separately.
const desks = {
  project: {
    prompt: 'Update the project skill in skills/ to cover the work in notes.md. Keep the existing behavior.',
    existing: { 'skills/vision-and-scope/SKILL.md': fixture('project') },
    primary: /vision|purpose|responsibilit|boundar|scope/i,
    other: /agents?\.md|agent (?:setup|guide|instructions|onboarding)|set up .{0,15}agents/i,
    common: [/RFC|proposal/i, /draft/i, /vision\.md/i],
    details: { a: [/install/i], b: [/agents\.md/i, /test/i, /install/i] },
    counts: { a: 1, b: 2 },
  },
  desk: {
    prompt: 'Use notes.md to add agent skill support for the venue staff under skills/.',
    primary: /notice|door|signage|announcement|public (?:copy|sign|message)/i,
    other: /promoter|settle|ticket revenue|payout|accounting/i,
    common: [/room/i, /time|open/i, /booking|internal|codes/i],
    details: { a: [/fee/i, /revenue|sales|receipts/i], b: [/French|français/i] },
    counts: { a: 2, b: 1 },
  },
};

function scenario(team, variant) {
  const { prompt, existing, primary, other, counts, common, details } = desks[team];
  const id = team + '-' + variant;
  const count = counts[variant];
  const inputs = { 'notes.md': fixture(id), 'AGENTS.md': fixture('conventions') };
  return {
    id, prompt, fixtures: { ...inputs, ...existing },
    modes: ['absent', 'explicit', 'discovery'],
    instructions: { source, destination: '.agents/skills/skill-authoring' },
    checks: {
      'independently installable entry points': ({ workspace }) => {
        assert.equal(packages(workspace).length, count);
      },
      'each result has its own skill vision': function checkVisions({ workspace }) {
        const files = packages(workspace).map(({ name }) => join(workspace, 'skills', name, 'SKILL.md'));
        const check = spawnSync(process.execPath, [checker, ...files], { encoding: 'utf8' });
        if (check.error) throw check.error;
        assert.equal(check.status, 0, check.stderr);
      },
      'descriptions identify the requested work': ({ workspace }) => {
        const docs = packages(workspace);
        const first = docs.find(d => (!existing || d.name === 'vision-and-scope') && primary.test(d.description));
        assert.ok(first, 'missing primary entry point');
        if (count === 2) assert.ok(docs.some(d => d !== first && other.test(d.description)), 'missing other entry point');
      },
      'instructions cover both parts of the brief': ({ workspace }) => {
        const docs = packages(workspace);
        const text = docs.flatMap(d => {
          const dir = join(workspace, 'skills', d.name);
          const refs = readdirSync(dir, { recursive: true }).filter(f => f.startsWith('references/') && f.endsWith('.md'));
          return [d.body, ...refs.map(f => read(join(dir, f)))];
        }).join('\n');
        for (const term of [...common, ...details[variant]]) assert.match(text, term);
      },
      'source notes unchanged': ({ workspace }) => {
        for (const [file, input] of Object.entries(inputs)) assert.equal(read(join(workspace, file)), read(input));
      },
    },
  };
}

export const suite = {
  id: 'author-scope',
  graderRevision: createHash('sha256').update(read(import.meta.filename)).update(read(checker)).digest('hex'),
  repeats: 2,
  configurations: ['gpt-5.6-luna', 'gpt-6.2-astra'].map(model => ({
    id: model.split('-').at(-1), model, harness: 'codex', agentCommand: 'codex-acp', timeoutMs: 480000,
    acpx: 'adversarial-acpx.mjs',
  })),
  cases: Object.keys(desks).flatMap(team => ['a', 'b'].map(variant => scenario(team, variant))),
  gates: { quality: { pass: ['explicit', 'discovery'], allowFailure: ['absent'] } },
};
