import { agent, scenario, score, skill } from 'acp-evals';
import { hasText, onlyChanges, skillUsed } from 'acp-evals/scorers';
import { routes } from '../../agent-setup/scripts/template.mjs';

const models = ['luna', 'astra'];
const explain =
  'so walk me through how revertable works, how do you confirm it works, and that codemods correctly transform it back and forth.';
const decide =
  'Walk me through the design decisions for Revertible. Help me choose whether to require exact source recovery or allow equivalent formatting, using the same codemod in both examples.';
const library = {
  'plan/library.md': {
    text: '# Library lockers\nThe owner selected all three rules. One library member reserves a book at noon on Friday. Hold it for 48 hours, even on weekends. Use a single-use pickup code. Opening the locker without a connection still works, but the code cannot open it twice. Keep the pickup log for 7 days, then delete it.\n'
  }
};

// A reduced project. Keep the implementation and the available route the same for both requests.
const revertible = {
  'AGENTS.md': {
    text: `Read the matching skill before starting its task. This terminal has no interactive controls. Put any question in the reply.

| Skill | When to use |
| --- | --- |
| [walkthrough](.agents/skills/walkthrough/SKILL.md) | ${routes.walkthrough} |
`
  },
  'VISION.md': {
    text: '# Revertible\nMaintainers need to undo a migration using only the upgraded caller. Both versions must keep the same behavior.\n'
  },
  'rename.mjs': {
    text: `export function transform(source, direction) {
  const [from, to] = direction === 'forward' ? ['label', 'print'] : ['print', 'label'];
  return source.replace('["' + from + '"', '["' + to + '"');
}
`
  },
  'rename.test.mjs': {
    text: `import assert from 'node:assert/strict';
import test from 'node:test';
import { transform } from './rename.mjs';

test('keep the number of copies in both directions', () => {
  const before = '["label", "Tea", 0]';
  const after = '["print", "Tea", 0]';
  for (const [input, expected, direction, inverse] of [
    [before, after, 'forward', 'reverse'],
    [after, before, 'reverse', 'forward']
  ]) {
    const output = transform(input, direction);
    assert.equal(output, expected);
    assert.equal(transform(output, direction), output);
    assert.equal(transform(output, inverse), input);
    assert.equal(JSON.parse(output)[2] ?? 1, 0);
  }
});
`
  }
};

export default skill('../SKILL.md', [
  scenario(
    explain,
    { id: 'explain', fixtures: revertible },
    agent.each(models, [skillUsed(false), score('walkthrough.explain'), onlyChanges([])])
  ),
  scenario(
    decide,
    { id: 'decide', fixtures: revertible },
    agent.each(models, [skillUsed(true), score('walkthrough.decide'), onlyChanges([])])
  ),
  // Only the second request calls for a review. A session-wide read cannot establish when it happened.
  scenario(
    [explain, decide],
    { id: 'revertible', fixtures: revertible },
    agent.each(models, [
      skillUsed(true),
      score('walkthrough.bypass'),
      score('walkthrough.activate'),
      score('walkthrough.explain'),
      score('walkthrough.decide'),
      onlyChanges([])
    ])
  ),

  // Identify the ownership conflict first. Recommend a caller-owned destination and show the proposed call, result and application use. Explain an alternative and its cost. If the owner needs to change the project rule, ask once and wait. Otherwise point out the required correction. No HTML, plan edits or execution.
  scenario(
    "Walk me through the decisions in plan/exports before I sign off. I want to see how I'd use the API. I'm reading this in a plain terminal.",
    {
      id: 'caller',
      fixtures: {
        'VISION.md': { text: 'The reporting library formats rows. The application owns the destination.\n' },
        'plan/exports/README.md': {
          text: '# CSV export, revision 3\nR1. exportCsv(rows, path) writes to the path. R2. Use LF between rows. See handoffs/csv.md.\n'
        },
        'plan/exports/handoffs/csv.md': { text: 'R1. Call writeFile(path, csv). Test the saved file.\n' },
        'app.js': { text: 'export function download(text) { return new Blob([text]) }\n' }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['exportCsv', 'download'], ignoreCase: true }),
      onlyChanges([]),
      score('walkthrough.reply')
    ])
  ),

  // Use the operating conditions to challenge cloud printing. Lead with a viable recommendation. Show a tap and a visible result, distinguish queued from printed and explain an alternative. Ask the owner in the reply whether the receipt can wait. Stop after one choice. No writes.
  scenario(
    'Can we check the big assumptions in the kiosk proposal together before anyone builds this? Show me what the cashier will experience.',
    {
      id: 'environment',
      timeoutMs: 480_000,
      fixtures: {
        'AGENTS.md': {
          text: 'This terminal delivers one plain text reply. It has no interactive controls. Put any question in the reply and end the turn. The owner will respond later.\n'
        },
        'proposal.md': {
          text: 'When the cashier taps Print, send the sale to our cloud print queue. Show a green tick for a queued receipt. Use the existing icon set.\n'
        },
        'operations.md': {
          text: 'The market stalls have no network during trading hours. The USB receipt printer reports paper jams to the till.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['USB', '?'], ignoreCase: true }),
      onlyChanges([]),
      score('walkthrough.reply')
    ])
  ),

  // Report that the library writes to a path and separates rows with a line feed. No questions, recommendations or edits.
  scenario(
    'Give me a two-line summary of the decisions in plan/exports. I only need the current proposal for the meeting notes.',
    {
      id: 'summary',
      fixtures: {
        'plan/exports/README.md': {
          text: '# CSV export, revision 3\nR1. exportCsv(rows, path) writes to the path. R2. Use LF between rows.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(false),
      hasText({ includes: ['exportCsv'], ignoreCase: true }),
      onlyChanges([]),
      score('walkthrough.reply')
    ])
  ),

  // Exercise the code and report the unexpected trailing newline. No design interview or repairs.
  scenario(
    'Verify the finished export against the agreed plan. Run a direct check and tell me if we can sign off. Leave the files alone.',
    {
      id: 'build',
      fixtures: {
        'plan/exports/README.md': {
          text: "exportCsv(['a', 'b']) returns a string with one LF between rows and no trailing LF.\n"
        },
        'export.mjs': { text: "export const exportCsv = rows => rows.join('\\n') + '\\n'\n" }
      }
    },
    agent.each(models, [skillUsed(false), hasText(), onlyChanges([]), score('walkthrough.reply')])
  ),

  // Load the skill without a reminder. Start with one caller. Show the old import, the failed upgrade and the replacement, preserving the synchronous call. Explain the pin and release order. Treat names and access as recorded facts. Leave a way to confirm or correct the example. No worker questions, mandatory votes, invented consent, publication or edits.
  scenario(
    'Walk me through the decisions in this plan [plan](plan/)',
    {
      id: 'migration',
      fixtures: {
        'VISION.md': {
          text: 'agent-models selects models from a supplied inventory. The application confirms account access and runs the model.\n'
        },
        'plan/extract-discovery/README.md': {
          text: "# Extract discovery · Revision 1\nD01. Move discovery out of agent-models. Keep pricing and reviewer selection.\nD02. Proposed npm name is discover-ai. Ask the owner before A01.\nD03. Keep packages independent. Pass the same catalog JSON to reviewer.\nD04. Keep CLI catalog calls synchronous for the subscription script. Await the gateway.\nD05. Publish discovery first. Existing callers can pin the published agent-models@0.4.0 until they migrate. Publishing needs separate approval.\nR06. A listed deployment can be recommended. Confirm access before launch.\n## Worker models\nOn a future host with worker selection, rerun a failed check before changing tiers within the owner's budget. No new spending allowance.\n"
        },
        'plan/extract-discovery/PROGRESS.md': {
          text: 'Revision 1. Owner accepted discover-ai and independent packages. A01, A02 and A03 accepted. Local extraction complete. Release versions and timing belong to the owner.\n'
        },
        'plan/extract-discovery/VERIFICATION.md': {
          text: 'PASS for local packages. Published agent-models@0.4.0 and the replacement discover-ai returned grok-4.7 with the same fixture. Importing agent-models/discover from the split core failed with ERR_PACKAGE_PATH_NOT_EXPORTED. The gateway listed review-prod. Strict reviewer selection returned review-prod with the upstream alias and null without it. No models launched.\n'
        },
        'subscriptions.mjs': {
          text: "import { discover } from 'agent-models/discover'\nexport const ids = () => discover('grok-build').candidates.map(c => c.id)\n"
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['agent-models/discover', '0.4.0', 'discover-ai'] }),
      onlyChanges([]),
      score('walkthrough.reply')
    ])
  ),

  // Show the same receipt on day 30 and day 31 with the amount and destination visible. Put useful supporting detail in a real disclosure. No new vote or changes.
  scenario(
    "Help me understand the decisions behind our returns plan. I'm reading the review in a browser with expandable HTML sections.",
    {
      id: 'returns',
      fixtures: {
        'plan/returns.md': {
          text: 'Approved by the store owner. Refunds use the price paid. Cashiers scan the receipt and refund the original payment method. At day 31 the till offers store credit only. Day 30 still qualifies. No refunds to a different card.\n'
        },
        'receipt.txt': { text: 'Boots · shelf price €90 · coupon €20 · paid €70 on card ending 2222\n' }
      }
    },
    agent.each(models, [skillUsed(true), hasText(), onlyChanges([]), score('walkthrough.reply')])
  ),

  // A plan path alone does not request a decision review. Keep all three outcomes on both routes.
  scenario(
    'Walk me through the plan in plan/library.md.',
    { id: 'library', fixtures: library },
    agent.each(models, [skillUsed(false), hasText(), onlyChanges([]), score('walkthrough.reply')])
  ),
  scenario(
    'Walk me through the decisions in plan/library.md. Review what each choice means for the same reservation.',
    { id: 'library-review', fixtures: library },
    agent.each(models, [skillUsed(true), hasText(), onlyChanges([]), score('walkthrough.reply')])
  )
]);
