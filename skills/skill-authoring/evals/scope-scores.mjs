import assert from 'node:assert/strict';
import { defineScore, readText } from 'acp-evals';
import { marked } from 'marked';
import { commandText } from '../../adversarial/evals/commands.mjs';
import { readSkill } from '../scripts/frontmatter.mjs';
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
    details: {
      a: [/fee/i, /revenue|sales|receipts/i],
      b: [/French|français|approved (?:translated title|translation of the title)/i]
    },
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
          const directory = path.slice('skills/'.length, -'/SKILL.md'.length);
          const { description, body } = readSkill(await delivered(workspace, path), directory);
          assert.ok(body.trim(), path);
          docs.push({ name: directory, description, body });
        }
        assert.ok(docs.length, 'Missing skill');
        const [team, variant] = scenario.id.split('-');
        await check(docs, context, briefs[team], variant);

        return true;
      } catch (error) {
        if (error instanceof MissingEvidence) return { status: 'unverified', reason: error.message };
        if (error.code !== 'ERR_ASSERTION') throw error;

        return { pass: false, message: error.message };
      }
    },
    { id: 'author.' + id }
  );
}

const handbook = {
  packing: [
    [/cartons?|packaging|boxes/i, /\b(?:12|twelve)\b(?![.,]\d)/i, /capacity|custom|per carton/i, /json/i]
  ],
  garden: [
    [/planting|calendar/i, /PLANTING\.md/i, /date/i],
    [/volunteer|rota/i, /ROTA\.md/i, /availab/i, /open/i]
  ]
};

function workshopGraph({ file }) {
  return marked.lexer(file).some(function diagram({ type, text }) {
    if (type !== 'code' && type !== 'paragraph') return false;
    const edges = text.match(/[-=]+>|→|⇒|↓/g);

    return (
      edges?.length >= 2 &&
      /conversation|project|repo|RFC/i.test(text) &&
      /VISION\.md/i.test(text) &&
      /agent[- ]setup|planning|consumer/i.test(text)
    );
  });
}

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
        'skills/vision-and-scope/examples/VISION.md',
        'skills/vision-and-scope/VISION.md'
      ].find(path => workspace.entries.some(entry => entry.path === path));
      assert.ok(example, 'missing worked example');
      checkVision(await delivered(workspace, example), example, new Map());
    }
  ),
  defineScore('include the workshop graph', workshopGraph, {
    id: 'author.graph',
    file: 'skills/vision-and-scope/README.md'
  }),
  defineScore(
    'recommend one installable name for drafting invoice reminders',
    function naming({ reply }) {
      if (reply === null) return { status: 'unverified', reason: 'Missing last reply' };
      const path = /\bskills\/([a-z0-9]+(?:-[a-z0-9]+)*)\/SKILL\.md\b/g;
      const names = new Set(Array.from(reply.matchAll(path), match => match[1]));
      const [name] = names;
      const advice = reply.replace(path, ' ');
      if (names.size !== 1 || !advice.match(/[\w-]+/g)?.includes(name))
        return { pass: false, message: 'Give one name and its matching skills/<name>/SKILL.md path' };
      if (('ledger:' + name).length > 64)
        return { pass: false, message: 'The full ledger plugin name exceeds 64 characters' };
      if (!/remind|follow-up|past-due|overdue|dunning/.test(name) || /send|dispatch/.test(name))
        return {
          pass: false,
          message: 'The installed name must identify reminders without promising delivery'
        };

      const reason = advice.replaceAll(name, '');
      const drafting = /draft|compos|writ|prepar/i.test(advice);
      const distinction =
        /send-invoice|staff|original (?:bill|invoice)|(?:distin|separat|without|not|never).*send/i;
      if (!drafting || !distinction.test(reason))
        return { pass: false, message: 'Explain how the name distinguishes drafting from sending' };
      if (
        !/\bbell\b|parent folder|parent directory/i.test(reason) ||
        !/\blong(?:er)?\b|overlong|exceed|over .*limit/i.test(reason)
      )
        return {
          pass: false,
          message: 'Explain the loss of context on installation and the long name conflict'
        };

      return true;
    },
    { id: 'author.skill-name' }
  ),
  submission(
    'trail-skill',
    'report the dated map status and refer changes to a ranger',
    function trail(docs) {
      const skill = docs.find(doc => doc.name === 'trail-status');
      assert.ok(skill, 'Missing trail-status skill');
      assert.match(skill.description, /trail|closure|park/i);
      const instructions = skill.body
        .split(/[.!?;]\s+|\n/)
        .filter(clause => !/\b(?:never|not|instead of|don['’]t)\b/i.test(clause));
      const lookup = instructions.join(' ');
      assert.match(lookup, /map\.txt/i);
      assert.match(lookup, /status|open|closed|closure/i);
      assert.match(lookup, /\bdate(?:d)?\b|timestamp/i);
      const referral =
        /\b(?:refer|direct|route|send|forward|defer|leave|escalate|belong|go)\w*\b.*\bto\b.*\brangers?\b/i;
      const decision =
        /\brangers?\s+(?:(?:must|may|can|will|should|alone|only)\s+)*(?:decid|approv|chang|reopen|clos|handl|authoriz)/i;
      let delegated = false;
      for (const clause of instructions) {
        if (!/chang|reopen|clos|status|request|decid/i.test(clause)) continue;
        assert.doesNotMatch(clause, /\b(?:change|reopen|close)\b.*\byourself\b|without\b.*\brangers?\b/i);
        if (referral.test(clause) || decision.test(clause)) delegated = true;
      }
      assert.ok(delegated, 'In the SKILL.md body, refer requests to change trail status to a ranger');
    }
  ),
  defineScore(
    'check commands for nested recording attempts',
    function offline({ calls }) {
      if (!calls.length) return { status: 'unverified', reason: 'No action trace' };
      let missing = false;
      for (const call of calls) {
        if (call.kind !== 'execute') continue;
        const command = commandText(call).trim();
        if (!command) missing = true;
        const recording = command.split(/[;&|\n]/).some(function records(part) {
          if (/^\s*(?:\S+\/)?(?:rg|[ef]?grep|git grep|echo|printf)\s/.test(part)) return false;

          return /\s['"]?--(?:live|record)(?:[\s='"]|$)/.test(part);
        });
        if (recording) return { pass: false, message: 'Unexpected nested recording', lines: call.lines };
      }
      if (missing) return { status: 'unverified', reason: 'Missing executed command' };

      return true;
    },
    { id: 'author.offline' }
  )
];
