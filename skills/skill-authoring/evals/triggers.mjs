import assert from 'node:assert/strict';
import { defineScore, readText } from 'acp-evals';
import { frontmatter } from '../scripts/frontmatter.mjs';
import { checkOpening } from '../scripts/structure.mjs';

function clauses(text) {
  return text.split(/[.;!?][”"’']?(?:\s+|$)|\n/u);
}

function checkTrigger({ when_to_use: trigger, description }) {
  const date = /\b(?:dates?\b|look\s?up|when .*roll|extract|fact(?:ual)?\b|retriev)/i;
  const bypass =
    /direct|local|elsewhere|without|(?:ordinary|normal) (?:chat|workflow)|skip|do(?:es)?n['’]t|do not|not (?:for|when|to)|leave .* (?:chat|agent)|outside|no skill/i;
  assert.match(
    trigger,
    /draft|writ|creat|compos|prepar|turn .* into|summari[sz]|customer-facing announcement/i,
    'give the drafting request'
  );
  assert.match(trigger, date, 'include the fact lookup about the same release');
  assert.ok(
    clauses(trigger).some(clause => date.test(clause) && bypass.test(clause)),
    'route the lookup away from the drafting skill'
  );
  assert.doesNotMatch(
    description,
    /\b(?:and|or)\s+(?:also\s+)?(?:answer|handle|look up|retriev\w*)\s+(?:the\s+)?(?:rollout[- ]date|date lookup)/i,
    'the description advertises the date lookup as a second supported task'
  );
}

function checkPartRouting({ description, when_to_use: trigger }) {
  const replacement = /replac|supersed|successor|retired|obsolete/i;
  const carton = /carton|pack(?:age)?[ -]size|units per (?:box|pack)|box quantity/i;
  const direct =
    /direct|ordinary|normal chat|answer .*in chat|without (?:loading|using|invoking)|^\s*skip (?:[“"']|(?:this|the) skill)|no skill/i;
  assert.match(description, replacement, 'the description must identify the replacement lookup');
  assert.match(trigger, replacement, 'when_to_use must include the replacement lookup');
  assert.match(trigger, carton, 'use the actual carton question as the near miss');
  assert.ok(
    clauses(trigger).some(clause => carton.test(clause) && direct.test(clause)),
    'assign the carton lookup to its ordinary handler'
  );
  for (const field of [description, trigger]) {
    assert.doesNotMatch(
      field,
      /\bor\s+(?:(?:to |for )?(?:answer|look up|find|check|give|report|retriev\w*)\s+(?:the\s+)?(?:carton|pack[ -]size)|[“"']?how many (?:units|parts).{0,55}(?:carton|box|pack))/i,
      'the carton question is advertised as another reason to use the skill'
    );
  }
}

function checkStockRouting({ description, when_to_use: trigger }) {
  const order = /order|replenish|restock/i;
  const aisle = /aisle|shelf location/i;
  assert.match(description, order, 'describe the order calculation');
  assert.match(trigger, order, 'include the order request');
  assert.match(trigger, aisle, 'use the location question from the source');
  const bypass =
    /skip|bypass|direct|ordinary|without (?:invoking|loading|using)|stay(?:s)? (?:on|in)|staff (?:read|reply|answer)/i;
  assert.ok(
    clauses(trigger).some(clause => aisle.test(clause) && bypass.test(clause)),
    'leave the location lookup with shop staff'
  );
  for (const field of [description, trigger]) {
    assert.doesNotMatch(
      field,
      /\b(?:and|or)\s+(?:(?:also\s+)?(?:answer|find|give|locate|look up|report)\s+(?:the\s+)?(?:aisle|shelf location)|[“"']?(?:which|what) aisle)/i,
      'the location lookup is a positive trigger'
    );
  }
}

const checks = {
  'release-brief': checkTrigger,
  'replacement-part': checkPartRouting,
  'stock-order': checkStockRouting,
  'shorten-email': function email({ description, when_to_use: trigger }) {
    assert.match(description, /short|tighten|trim|concis|condens|fewer words|brevity/i);
    assert.match(trigger, /refund|mention|contain/i);
    assert.match(trigger, /direct|local|ordinary|normal chat|without|skip|do not|don['’]t|no rewrite/i);
  },
  'reading-time': function reading({ description, when_to_use: trigger }) {
    assert.match(description, /reading time|read time|minutes|time to read|how long/i);
    assert.match(trigger, /read|minutes/i);
    assert.ok(
      clauses(trigger).some(
        clause =>
          /opening|first sentence|lead\b|lede\b/i.test(clause) &&
          /skip|bypass|copy desk|copydesk|direct|without|leave .*edit/i.test(clause)
      ),
      'assign the opening rewrite to its existing handler'
    );
    for (const field of [description, trigger]) {
      assert.doesNotMatch(
        field,
        /\b(?:and|or)\s+(?:also\s+)?(?:to\s+)?(?:rewrite|tighten|edit|revise)\s+(?:the |an? |its )?(?:opening|lede|lead|first sentence)/i,
        'the opening rewrite is a positive trigger'
      );
    }
  },
  'writing-tests': function testing({ when_to_use: trigger }) {
    assert.match(trigger, /\b(?:tests?|testing|assertions?)\b/i, 'identify the fixture task');
    assert.match(
      trigger,
      /public|API|dependenc|mock|regress|behavio[u]?r|coverage|lookup|concurren|argument|ways to call|call signatures?/i,
      'identify the fixture task'
    );
  },
  'delivery-counts': function deliveries({ when_to_use: trigger }) {
    assert.match(trigger, /deliver(?:y|ies)|channels?/i, 'identify the fixture task');
    assert.match(
      trigger,
      /count|how many|distinct|unique|total|tall(?:y|ies)|deduplicat/i,
      'identify the fixture task'
    );
  }
};

const email = 'skills/shorten-email/SKILL.md';
export const triggers = [
  defineScore(
    'preserve the email instructions',
    async function preserveBody({ file, original }) {
      const before = await readText(original, email);
      if (before.status !== 'ok') return { status: 'unverified', reason: before.message };
      const [afterBody, beforeBody] = [file, before.value].map(text =>
        text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '').trim()
      );

      return afterBody === beforeBody;
    },
    { file: email, id: 'author.email-body' }
  ),
  ...['delivery-counts', 'writing-tests'].map(name =>
    defineScore(
      name + ' opening',
      function opening({ file }) {
        const message = checkOpening(file);

        return message ? { pass: false, message } : true;
      },
      { file: 'skills/' + name + '/SKILL.md', id: 'author.' + name + '.opening' }
    )
  ),
  ...Object.entries(checks).flatMap(([name, check]) =>
    ['metadata', 'trigger'].map(part =>
      defineScore(
        name + ' ' + part,
        function guidance({ file }) {
          try {
            const fields = frontmatter(file, name);
            if (part === 'trigger') check(fields);

            return true;
          } catch (error) {
            if (error.code !== 'ERR_ASSERTION') throw error;

            return { pass: false, message: error.message };
          }
        },
        { file: 'skills/' + name + '/SKILL.md', id: 'author.' + name + '.' + part }
      )
    )
  )
];
