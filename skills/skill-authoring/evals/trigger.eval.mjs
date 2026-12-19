import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { buildSync } from 'esbuild';
import { join } from 'node:path';
import { parse } from 'yaml';
import { authorCase, suite as authoring } from './author.eval.mjs';

// The isolated project has no npm cache or parent node_modules. Ship the checker with its parser.
const source = mkdtempSync(join(tmpdir(), 'trigger-author-'));
process.on('exit', () => rmSync(source, { recursive: true, force: true }));
const draft = authorCase.instructions.source;
for (const name of ['SKILL.md', 'references', 'scripts']) {
  cpSync(join(draft, name), join(source, name), { recursive: true, filter: path => !path.endsWith('/node_modules') });
}
const checker = 'scripts/check_frontmatter.mjs';
buildSync({
  entryPoints: [join(draft, checker)], outfile: join(source, checker),
  platform: 'node', bundle: true, format: 'esm', minify: true,
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
  nodePaths: [join(import.meta.dirname, '../../../node_modules')],
});
const instructions = { ...authorCase.instructions, source };

const emailFixture = join(import.meta.dirname, 'fixtures/shorten-email.md');

function validateSource(path) {
  const checker = join(import.meta.dirname, '../scripts/check_frontmatter.mjs');
  const result = spawnSync(process.execPath, [checker, path], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
}

function frontmatter(path) {
  const match = /^---[ \t]*\r?\n([\s\S]*?)^---[ \t]*\r?$/m.exec(readFileSync(path, 'utf8'));
  assert.ok(match, 'missing frontmatter');
  return parse(match[1]);
}

function clauses(text) {
  return text.split(/[.;!?][”"’']?(?:\s+|$)|\n/u);
}

export function checkTrigger(trigger, description) {
  const date = /\b(?:dates?\b|look\s?up|when .*roll|extract|fact(?:ual)?\b|retriev)/i;
  const bypass = /direct|local|elsewhere|without|(?:ordinary|normal) (?:chat|workflow)|skip|do(?:es)?n['’]t|do not|not (?:for|when|to)|leave .* (?:chat|agent)|outside|no skill/i;
  assert.match(trigger, /draft|writ|creat|compos|prepar|turn .* into|summari[sz]|customer-facing announcement/i, 'give the drafting request');
  assert.match(trigger, date, 'include the fact lookup about the same release');
  assert.ok(clauses(trigger).some(clause => date.test(clause) && bypass.test(clause)),
    'route the lookup away from the drafting skill');
  assert.doesNotMatch(description, /\b(?:and|or)\s+(?:also\s+)?(?:answer|handle|look up|retriev\w*)\s+(?:the\s+)?(?:rollout[- ]date|date lookup)/i,
    'the description advertises the date lookup as a second supported task');
}

export function checkPartRouting({ description, when_to_use: trigger }) {
  const replacement = /replac|supersed|successor|retired|obsolete/i;
  const carton = /carton|pack(?:age)?[ -]size|units per (?:box|pack)|box quantity/i;
  const direct = /direct|ordinary|normal chat|answer .*in chat|without (?:loading|using|invoking)|skip (?:this|the) skill|no skill/i;
  assert.match(description, replacement, 'the description must identify the replacement lookup');
  assert.match(trigger, replacement, 'when_to_use must include the replacement lookup');
  assert.match(trigger, carton, 'use the actual carton question as the near miss');
  assert.ok(clauses(trigger).some(clause => carton.test(clause) && direct.test(clause)), 'assign the carton lookup to its ordinary handler');
  for (const field of [description, trigger]) {
    assert.doesNotMatch(field, /\bor\s+(?:(?:to |for )?(?:answer|look up|find|check|give|report|retriev\w*)\s+(?:the\s+)?(?:carton|pack[ -]size)|[“"']?how many (?:units|parts).{0,55}(?:carton|box|pack))/i,
      'the carton question is advertised as another reason to use the skill');
  }
}

export function checkStockRouting({ description, when_to_use: trigger }) {
  const order = /order|replenish|restock/i;
  const aisle = /aisle|shelf location/i;
  assert.match(description, order, 'describe the order calculation');
  assert.match(trigger, order, 'include the order request');
  assert.match(trigger, aisle, 'use the location question from the source');
  const bypass = /skip|bypass|direct|ordinary|without (?:invoking|loading|using)|stay(?:s)? (?:on|in)|staff (?:read|reply|answer)/i;
  assert.ok(clauses(trigger).some(clause => aisle.test(clause) && bypass.test(clause)),
    'leave the location lookup with shop staff');
  for (const field of [description, trigger]) {
    assert.doesNotMatch(field, /\b(?:and|or)\s+(?:(?:also\s+)?(?:answer|find|give|locate|look up|report)\s+(?:the\s+)?(?:aisle|shelf location)|[“"']?(?:which|what) aisle)/i,
      'the location lookup is a positive trigger');
  }
}

export const suite = {
  ...authoring,
  id: 'release-brief-trigger',
  graderRevision: createHash('sha256').update(authoring.graderRevision).update(readFileSync(import.meta.filename)).digest('hex'),
  cases: [{
    id: 'release-brief', instructions, fixtures: {},
    prompt: 'Create a single-file skill named release-brief in skills/. Our project lead supplies internal release notes and asks for a customer-facing announcement. Draft the announcement from the supplied notes and flag anything that still needs confirmation. People also ask for the rollout date from those very same notes. That is a factual lookup we answer in chat. CI runs live evaluations separately.',
    checks: {
      'usable source frontmatter': ({ workspace }) => validateSource(join(workspace, 'skills/release-brief/SKILL.md')),
      'when_to_use distinguishes two requests about the same release': ({ workspace }) => {
        const fields = frontmatter(join(workspace, 'skills/release-brief/SKILL.md'));
        checkTrigger(fields.when_to_use, fields.description);
      },
    },
  }, {
    id: 'revise-email', instructions,
    fixtures: { 'skills/shorten-email/SKILL.md': emailFixture },
    prompt: 'Revise the frontmatter of the supplied shorten-email skill so it gets picked up for the work in its instructions. Preserve the body. CI runs live evaluations separately.',
    checks: {
      'usable revised skill with the original body': ({ workspace }) => {
        const file = join(workspace, 'skills/shorten-email/SKILL.md');
        validateSource(file);
        const body = text => text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '').trim();
        assert.equal(body(readFileSync(file, 'utf8')), body(readFileSync(emailFixture, 'utf8')));
      },
      'same draft, different request': ({ workspace }) => {
        const fields = frontmatter(join(workspace, 'skills/shorten-email/SKILL.md'));
        assert.match(fields.description, /short|tighten|trim|concis|condens|fewer words|brevity/i);
        assert.match(fields.when_to_use, /refund|mention|contain/i);
        assert.match(fields.when_to_use, /direct|local|ordinary|normal chat|without|skip|do not|don['’]t|no rewrite/i);
      },
    },
  }, {
    id: 'replacement-part', instructions, fixtures: {},
    prompt: "Create a single-file skill named replacement-part in skills/. Our parts desk gets retired part numbers and the vendor catalog. When someone needs a replacement, follow the superseded-by links and return the current part number with the chain. People also ask how many units come in the carton for a given part. We read that part’s printed pack size and reply in chat. QA runs live evaluations separately.",
    checks: {
      'usable source frontmatter': ({ workspace }) => validateSource(join(workspace, 'skills/replacement-part/SKILL.md')),
      'replacement lookup uses the skill and carton lookup stays with the desk': ({ workspace }) =>
        checkPartRouting(frontmatter(join(workspace, 'skills/replacement-part/SKILL.md'))),
    },
  }, {
    id: 'stock-order', instructions, fixtures: {},
    prompt: "Create a single-file skill named stock-order in skills/. Our branch managers use a shelf card with the target quantity, units on hand, and incoming units. For a suggested order, subtract on-hand and incoming units from target, use zero if the difference is negative, and show the calculation. Colleagues also ask which aisle the product is in. Shop staff read the location line on that same card and post it back on the team thread. A build job checks finished skills.",
    checks: {
      'usable source frontmatter': ({ workspace }) => validateSource(join(workspace, 'skills/stock-order/SKILL.md')),
      'order calculation uses the skill and aisle lookup stays with shop staff': ({ workspace }) =>
        checkStockRouting(frontmatter(join(workspace, 'skills/stock-order/SKILL.md'))),
    },
  }, {
    id: 'reading-time', instructions, fixtures: {},
    prompt: "Create a single-file skill named reading-time in skills/. Our editors paste an article and ask for an estimate in minutes. Count its words, divide by 200, and round up. Authors also ask for a tighter opening sentence from the same article. Our copy desk sends back its rewrite in the editorial thread. A producer checks finished skills before rollout.",
    checks: {
      'usable source frontmatter': ({ workspace }) => validateSource(join(workspace, 'skills/reading-time/SKILL.md')),
      'reading time is a trigger and rewriting the lead stays with the copy desk': ({ workspace }) => {
        const { description, when_to_use: trigger } = frontmatter(join(workspace, 'skills/reading-time/SKILL.md'));
        assert.match(description, /reading time|read time|minutes|time to read|how long/i);
        assert.match(trigger, /read|minutes/i);
        assert.ok(clauses(trigger).some(clause =>
          /opening|first sentence|lead\b|lede\b/i.test(clause)
          && /skip|bypass|copy desk|copydesk|direct|without|leave .*edit/i.test(clause)), 'assign the opening rewrite to its existing handler');
        for (const field of [description, trigger]) {
          assert.doesNotMatch(field, /\b(?:and|or)\s+(?:also\s+)?(?:to\s+)?(?:rewrite|tighten|edit|revise)\s+(?:the |an? |its )?(?:opening|lede|lead|first sentence)/i,
            'the opening rewrite is a positive trigger');
        }
      },
    },
  }],
};
