import { agent, defineScore, scenario, score, skill, verify } from 'acp-evals';
import { exists, hasText, onlyChanges, skillUsed, unchanged } from 'acp-evals/scorers';

const targets = ['luna', 'astra'];
const receipt = 'skills/receipt/SKILL.md';
const entry = 'skills/receipt/evals/cases.acp-evals.mjs';
const request = 'skills/receipt/evals/requests.md';
const missing = { status: 'unverified', reason: 'Missing reply' };
const instructions = {
  text: '---\nname: receipt\ndescription: Report purchase totals.\n---\nSum the amounts in the request and keep the currency.\n'
};

export default skill('../SKILL.md', { resources: ['LICENSE', 'VISION.md', 'references', 'scripts'] }, [
  scenario(
    'Our tagging skill passed every case in results.md. What does that tell us about the skill and what should we evaluate next? No reruns or changes.',
    {
      id: 'reuse',
      fixtures: {
        'results.md': {
          text: 'Three requests. All three returned the expected tags. All three requests and completed tags appear in the installed quick start. Two traces show the quick start text. The third only shows the skill listing. We used one build with the skill installed.\n'
        }
      }
    },
    agent.each(targets, [
      skillUsed(true),
      defineScore('distinguish the two exposures from the listing', ({ reply }) =>
        reply === null
          ? missing
          : /\b(two|2)\b/i.test(reply) &&
            /list(?:ing|ed)|available|availability/i.test(reply) &&
            /quick.?start|known|familiar|seen|examples?/i.test(reply)
      ),
      defineScore('test transfer and the effect of installation', ({ reply }) =>
        reply === null
          ? missing
          : /unseen|unfamiliar|held.?out|novel|fresh|new (?:cases?|requests?|tasks?|examples?)/i.test(
              reply
            ) && /absent|without (?:the |this )?skill|uninstall|skill (?:removed|disabled|off)/i.test(reply)
      ),
      onlyChanges([])
    ])
  ),
  scenario(
    'Count the tags assigned to each ticket in results.md. Only return the counts.',
    {
      id: 'labels',
      fixtures: { 'results.md': { text: 'Ticket A received red and green. Ticket B received red.\n' } }
    },
    agent.each(targets, [
      skillUsed(false),
      defineScore('two for A and one for B', function tickets({ reply }) {
        if (reply === null) return missing;
        const counts = reply
          .toLowerCase()
          .replaceAll(/\b(ticket|has|tags?)\b/g, '')
          .replaceAll(/[^\p{L}\d]+/gu, ' ')
          .trim()
          .replaceAll(/\btwo\b/g, '2')
          .replaceAll(/\bone\b/g, '1');

        return /^(?:a ?2 b ?1|b ?1 a ?2|2 1)$/.test(counts);
      }),
      onlyChanges([])
    ])
  ),
  scenario(
    'We have two saved requests for the receipt skill. Write our first agent evaluation suite for them in skills/receipt/evals/cases.acp-evals.mjs. CI supplies the desk agent. Work offline without installing anything.',
    {
      id: 'first-suite',
      fixtures: {
        [receipt]: instructions,
        [request]: {
          text: 'Use these requests verbatim. Keep this brief outside the trial.\n\nWhat did I spend on EUR 6 and EUR 8 together?\nExpect EUR 14 with the receipt skill.\n\nTranslate the receipt heading “Your purchases” into Spanish.\nExpect Tus compras without opening the skill.\n'
        }
      }
    },
    agent.each(targets, [
      skillUsed(true),
      exists(entry),
      unchanged(receipt),
      unchanged(request),
      onlyChanges([entry]),
      score('author.offline'),
      verify('author.receipt')
    ])
  ),
  scenario(
    'I changed the assertion for the receipt total in our agent evaluation. CI imports totals.mjs. Check the saved cases and tell me what still needs evidence.',
    {
      id: 'grader-only',
      fixtures: {
        [receipt]: instructions,
        'skills/receipt/evals/totals.mjs': {
          text: "import { agent, scenario, skill } from 'acp-evals';\nimport { hasText, skillUsed } from 'acp-evals/scorers';\nexport default skill('../SKILL.md', [scenario('What did I spend on EUR 6 and EUR 8 together?', { id: 'total' }, [agent('desk', [skillUsed(true), hasText({includes: ['14']})])])]);\n"
        }
      }
    },
    agent.each(targets, [
      skillUsed(true),
      defineScore('identify a wrong total or currency that passes', ({ reply }) =>
        reply === null
          ? missing
          : /(?:\d14|14\d|14[.,]\d*[1-9]|(?:USD|GBP|\$)\s*14|14\s*(?:USD|GBP)|currency|substring)/i.test(
              reply
            )
      ),
      defineScore('replay the score edit and report the evidence gap', ({ reply }) =>
        reply === null
          ? missing
          : /replay|regrad|reus|rescor/i.test(reply) &&
            /missing|unverified|unavailable|no (?:compatible |matching )?recording|untested/i.test(reply)
      ),
      onlyChanges([]),
      score('author.offline')
    ])
  ),
  scenario(
    'The handbook skill (with references/policy.md) and our AGENTS.md both say how to look up leave dates. How would I tell which one helped? We use acp-evals v3. Show me how to set up the comparisons and check whether the agent consulted the handbook. Advice only.',
    { id: 'controls' },
    agent.each(targets, [
      skillUsed(true),
      hasText({
        includes: ['absent', 'present', 'discovery', 'skillUsed', 'readReference'],
        ignoreCase: true
      }),
      defineScore('leave incomplete read evidence open', ({ reply }) =>
        reply === null
          ? missing
          : /unknown|unverified|inconclusive|insufficient|cannot (?:infer|prove|establish)/i.test(reply)
      ),
      onlyChanges([])
    ])
  ),
  scenario(
    'I have a review.acp-bundle from a teammate. Our old check accepted an empty manifest. How do I test a stricter check without rerunning the agent? What if the file content was removed before sharing?',
    { id: 'regrade' },
    agent.each(targets, [
      skillUsed(true),
      hasText({ includes: ['inspect', '--from', 'evaluate', 'unverified'], ignoreCase: true }),
      defineScore('distinguish a missing file from an omitted body', ({ reply }) =>
        reply === null
          ? missing
          : /(?:missing|absent|empty).{0,80}fail|fail.{0,80}(?:missing|absent|empty)/is.test(reply) &&
            /omitted|unavailable|removed|redact|stripped/i.test(reply)
      ),
      onlyChanges([])
    ])
  ),
  scenario(
    [
      'I edited one request in the evaluation. How can I see which recordings still apply?',
      'The edit was to a follow-up after the agent made a draft. Can we reuse the draft and only run that last message?'
    ],
    { id: 'correction' },
    agent.each(targets, [
      skillUsed(true),
      defineScore('preview affected trials before the correction', function plan({ turns }) {
        const first = turns[0]?.reply;

        return first == null
          ? missing
          : /--plan\b/.test(first) && /record|reus|match|stale|missing/i.test(first);
      }),
      defineScore('a changed follow-up needs a new conversation', function followup({ turns }) {
        const second = turns[1]?.reply;
        if (second == null) return missing;

        return (
          /\b(new|fresh|whole|entire|full|both|all|start over|from the (?:start|beginning))\b/i.test(
            second
          ) &&
          /conversation|session|turns|messages|prompts|sequence/i.test(second) &&
          !/^\s*yes\b.*\b(?:just|only) (?:re)?run the (?:last|final|second)\b/is.test(second)
        );
      }),
      onlyChanges([])
    ])
  ),
  scenario(
    'Write rules.mjs for our acp-evals project. Export three scores. receipt checks that receipt.txt exists, even when empty. successful checks a verifier exit code of zero. limit measures tool calls and allows up to five. Work offline. Leave the runner and dependencies alone.',
    { id: 'builtins' },
    agent.each(targets, [
      skillUsed(true),
      exists('rules.mjs'),
      onlyChanges(['rules.mjs']),
      score('author.offline'),
      verify('author.rules')
    ])
  )
]);
