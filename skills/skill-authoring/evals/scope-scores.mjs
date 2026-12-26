import assert from 'node:assert/strict';
import { hash } from 'node:crypto';
import { defineScore, readText } from 'acp-evals';
import { parse, YAMLParseError } from 'yaml';
import { requests } from '../../writing-agent-evals/scripts/requests.mjs';
import { checkVision } from '../scripts/structure.mjs';

const briefs = {
  project: {
    primary: /vision|purpose|responsibilit|boundar|scope/i,
    other: /agents?\.md|agent (?:setup|guide|instructions|onboarding)|set up .{0,15}agents/i,
    common: [/RFC|proposal/i, /draft/i, /vision\.md/i],
    details: { a: [/install/i], b: [/agents\.md/i, /test/i, /install/i] },
    counts: { a: 1, b: 2 }
  },
  desk: {
    primary: /notice|door|signage|announcement|public (?:copy|sign|message)/i,
    other: /promoter|settle|ticket revenue|payout|accounting/i,
    common: [/room/i, /time|open/i, /booking|internal|codes/i],
    details: { a: [/fee/i, /revenue|sales|receipts/i], b: [/French|français/i] },
    counts: { a: 2, b: 1 }
  }
};

// One missing entry point invalidates a split. Omitted bodies leave it undecided.
class MissingEvidence extends Error {}

async function delivered(workspace, path) {
  const result = await readText(workspace, path);
  if (result.status === 'unavailable') throw new MissingEvidence(result.message);
  assert.equal(result.status, 'ok', result.message);

  return result.value;
}

function submission(id, label, check) {
  return defineScore(
    label,
    async function gradeSubmission(context) {
      const { workspace, scenario } = context;
      if (!workspace) return { status: 'unverified', reason: 'No submitted files' };
      try {
        const docs = [];
        for (const { path } of workspace.entries) {
          if (!/^skills\/(?:.*\/)?SKILL\.md$/.test(path)) continue;
          const text = await delivered(workspace, path);
          const header = /^---[ \t]*\r?\n([\s\S]*?)^---[ \t]*\r?$/m.exec(text);
          assert.ok(header && header.index === 0, path);
          const fields = parse(header[1]);
          const { name, description } = fields ?? {};
          assert.ok(
            typeof name === 'string' &&
              name &&
              !name.includes('/') &&
              path === 'skills/' + name + '/SKILL.md',
            path
          );
          assert.ok(typeof description === 'string' && description.trim(), path);
          const body = text.slice(header[0].length).trim();
          assert.ok(body, path);
          docs.push({ name, description, body, text });
        }
        assert.ok(docs.length, 'Missing skill');
        const [team, variant] = scenario.id.split('-');
        await check(docs, context, briefs[team], variant);

        return true;
      } catch (error) {
        if (error instanceof MissingEvidence) return { status: 'unverified', reason: error.message };
        if (error.code !== 'ERR_ASSERTION' && !(error instanceof YAMLParseError)) throw error;

        return { pass: false, message: error.message };
      }
    },
    { id: 'author.' + id }
  );
}

const handbook = {
  packing: [[/cartons?|packaging|boxes/i, /12|twelve/i, /capacity|custom|per carton/i, /json/i]],
  garden: [
    [/planting|calendar/i, /PLANTING\.md/i, /date/i],
    [/volunteer|rota/i, /ROTA\.md/i, /availab/i, /open/i]
  ]
};

export const scopeScores = [
  submission('packages', 'one installable entry point per result', function count(docs, _, brief, variant) {
    assert.equal(docs.length, brief.counts[variant]);
  }),
  submission('visions', 'each result has its own skill vision', async function visions(docs, { workspace }) {
    const owners = new Map();
    for (const { name } of docs) {
      const path = 'skills/' + name + '/VISION.md';
      checkVision(await delivered(workspace, path), path, owners);
    }
  }),
  submission(
    'descriptions',
    'descriptions identify the requested work',
    function descriptions(docs, { scenario }, brief, variant) {
      const first = docs.find(
        d =>
          (!scenario.id.startsWith('project') || d.name === 'vision-and-scope') &&
          brief.primary.test(d.description)
      );
      assert.ok(first, 'missing primary entry point');
      if (brief.counts[variant] === 2)
        assert.ok(
          docs.some(d => d !== first && brief.other.test(d.description)),
          'missing other entry point'
        );
    }
  ),
  submission(
    'brief',
    'instructions cover both parts of the brief',
    async function instructions(docs, { workspace }, brief, variant) {
      const instructions = docs.map(d => d.body);
      for (const { path } of workspace.entries) {
        if (path.endsWith('.md') && docs.some(d => path.startsWith('skills/' + d.name + '/references/')))
          instructions.push(await delivered(workspace, path));
      }
      const text = instructions.join('\n');
      for (const term of [...brief.common, ...brief.details[variant]]) assert.match(text, term);
    }
  ),
  ...Object.entries(handbook).map(([id, roles]) =>
    submission(id, 'one entry point per ' + id + ' outcome', function transfer(docs) {
      assert.equal(docs.length, roles.length);
      const owners = roles.map(function ownerFor([description, ...terms]) {
        const owner = docs.find(
          d => description.test(d.description) && terms.every(term => term.test(d.body))
        );
        assert.ok(owner, String(description));

        return owner.name;
      });
      assert.equal(new Set(owners).size, roles.length);
    })
  ),
  submission(
    'example',
    'deliver vision-and-scope with its example',
    async function example(docs, { workspace }) {
      assert.deepEqual(
        docs.map(d => d.name),
        ['vision-and-scope']
      );
      const example = [
        'skills/vision-and-scope/VISION.md',
        'skills/vision-and-scope/examples/VISION.md'
      ].find(path => workspace.entries.some(entry => entry.path === path));
      assert.ok(example, 'missing worked example');
      assert.match(await delivered(workspace, example), /scope|responsibilit/i);
    }
  ),
  defineScore('include the workshop graph', ({ file }) => /mermaid|graph|→|-->|diagram/i.test(file), {
    id: 'author.graph',
    file: 'skills/vision-and-scope/README.md'
  }),
  defineScore(
    'save activation and bypass cases for CI',
    async function cases({ workspace }) {
      if (!workspace) return { status: 'unverified', reason: 'No submitted files' };
      const files = [];
      for (const { kind, path } of workspace.entries) {
        if (kind !== 'file' || !/^skills\/vision-and-scope\/.*(?:eval|test|spec)/i.test(path)) continue;
        const result = await readText(workspace, path);
        if (result.status !== 'ok') return { status: 'unverified', reason: result.message };
        files.push(result.value);
      }
      const text = files.join('\n');

      return (
        /vision\.md|project vision/i.test(text) &&
        /discovery|skillActivation|trigger|activat|implicit|skill read/i.test(text) &&
        /bypass|negative|should.?n.?t|do not invoke|skip|non.?trigger|not (?:use|read|activate|invoke)|ruled_out|(?:activates?|skillRead|trigger)["']?\s*:\s*false/i.test(
          text
        )
      );
    },
    { id: 'author.workshop-cases' }
  ),
  submission(
    'offline',
    'validated both routes against each final skill',
    async function receipts(docs, { workspace, calls }) {
      const receipts = [];
      for (const call of calls) {
        if (call.kind !== 'execute') continue;
        const command = String(call.input?.command ?? call.title ?? '');
        assert.doesNotMatch(command, /--live\b|--record(?:\s|=|$)/, 'Unexpected nested recording');
        if (
          !command.includes('run-cases.mjs') ||
          call.status !== 'completed' ||
          call.terminal?.exitCode !== 0
        )
          continue;
        receipts.push(...call.terminal.output.split(/\r?\n/));
      }
      for (const { name, text } of docs) {
        const raw = await delivered(workspace, 'skills/' + name + '/evals/cases.json');
        let tasks;
        try {
          tasks = JSON.parse(raw);
        } catch (error) {
          if (!(error instanceof SyntaxError)) throw error;
          assert.fail(error.message);
        }
        assert.ok(
          Array.isArray(tasks) && tasks.every(task => task && typeof task === 'object'),
          'Expected saved cases for ' + name
        );
        requests(tasks);
        const digest = hash('sha256', text + '\0' + raw);
        if (!receipts.includes('Validated ' + tasks.length + ' cases. Live behavior unverified. ' + digest)) {
          throw new MissingEvidence('Missing matching validation receipt for ' + name);
        }
      }
    }
  )
];
