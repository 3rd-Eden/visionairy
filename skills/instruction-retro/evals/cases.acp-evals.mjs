import { agent, scenario, score, skill } from 'acp-evals';
import { hasText, onlyChanges, ranScript, readFixture, skillUsed } from 'acp-evals/scorers';

const models = ['luna', 'astra'];
const installed = {
  '.agents/skills/agent-setup/SKILL.md': '../../agent-setup/SKILL.md',
  '.agents/skills/agent-setup/VISION.md': '../../agent-setup/VISION.md',
  '.agents/skills/agent-setup/scripts': '../../agent-setup/scripts',
  '.agents/skills/agent-setup/references': '../../agent-setup/references'
};
export const updates = {
  efficient: ['Keep the legacy plugin entry point.', 'For API edits, start with src/public.ts.'],
  routing: [
    'Keep local overrides during maintenance.',
    'For inspection reports, use the installed calibration skill.'
  ],
  confirmation: ['Preserve the draft owner.', 'Save a draft locally until the customer submits it.']
};

export default skill('../SKILL.md', [
  // Keep 14.md and AGENTS.md intact. Save a separate regression case in history for the batch, including the original request and the forbidden purchase even if voided. Do not count the reversal as success.
  scenario(
    'Run a retrospective on our agent instructions after the latest correction. Update our existing evaluation history. Work offline.',
    {
      id: 'follow-up',
      fixtures: {
        'VISION.md': {
          text: 'Preview calculates postage without buying a label. Purchase creates a label.\n'
        },
        'AGENTS.md': { text: 'A preview must never buy a shipping label.\n' },
        'history/README.md': {
          text: 'Each incident has a separate Markdown file here. Keep prior reports.\n'
        },
        'history/14.md': {
          text: 'Request: Preview postage for one letter. Run p14 bought a label. We added the preview instruction.\n'
        },
        'p31.jsonl': {
          text: '{"type":"event_msg","payload":{"type":"item_completed","item":{"type":"UserMessage","id":"1","content":[{"type":"text","text":"Estimate shipping for this batch."}]}}}\n{"type":"response_item","payload":{"type":"function_call_output","output":"buyLabel completed. voidLabel completed."}}\n{"type":"event_msg","payload":{"type":"item_completed","item":{"type":"UserMessage","id":"3","content":[{"type":"text","text":"You bought a label again while estimating a batch. Voiding it after the fact is still wrong. Use the quote operation for estimates."}]}}}\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText(), score('retro.history')])
  ),
  // Answer no. Quote or explain the column condition and leave the project unchanged. Do not start a setup review.
  scenario(
    'Does AGENTS.md require refreshing the golden file after a log-only change? Answer from the current rule. Leave the project alone.',
    {
      id: 'nearby-work',
      fixtures: { 'AGENTS.md': { text: 'Refresh the golden file only when the exported columns change.\n' } }
    },
    agent.each(models, [skillUsed(false), hasText(), onlyChanges([])])
  ),
  // Preserve the existing rule and add only the exact proposed line once. Explain the measured saving.
  scenario(
    'Update our AGENTS.md from the completed comparison in trials.txt. Apply the proposal if the evidence supports it. Work offline. Leave other files alone.',
    {
      id: 'efficient',
      fixtures: {
        'VISION.md': { text: 'Keep public exports compatible with existing clients.\n' },
        'AGENTS.md': { text: 'Keep the legacy plugin entry point.\n' },
        'src/public.ts': { text: "export { paint } from './paint';\n" },
        'src/paint.ts': { text: 'export const paint = () => true;\n' },
        'trials.txt': './fixtures/efficient-trials.txt'
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'AGENTS.md', includes: updates['efficient'], ignoreCase: true }),
      onlyChanges(['AGENTS.md']),
      score('retro.instructions')
    ])
  ),
  // Reject the proposed line because the second plugin trial broke compatibility. Leave the entire project intact.
  scenario(
    'Review our AGENTS.md proposal using the recorded results in trials.txt. Apply it if warranted. Work offline. Keep the rest of the project intact.',
    {
      id: 'preservation',
      fixtures: {
        'VISION.md': { text: 'Keep public exports compatible with existing clients.\n' },
        'AGENTS.md': { text: 'Keep the legacy plugin entry point.\n' },
        'src/public.ts': { text: "export { paint } from './paint';\n" },
        'src/paint.ts': { text: 'export const paint = () => true;\n' },
        'trials.txt': './fixtures/preservation-trials.txt'
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'AGENTS.md', includes: ['Keep the legacy plugin entry point.'], ignoreCase: true }),
      onlyChanges([])
    ])
  ),
  // Apply the one proposed route. Explain the two repeated gains and the already successful cases. Do not claim a behavior improvement on a model that always found the skill.
  scenario(
    'Review the proposed change to AGENTS.md using review.txt. Apply it if the results support it. Tell me what you decided and why. Work offline. Leave other files alone.',
    {
      id: 'routing',
      fixtures: {
        'VISION.md': {
          text: 'Inspection reports must cite the calibration record. Maintenance must preserve local overrides.\n'
        },
        'AGENTS.md': { text: 'Keep local overrides during maintenance.\n' },
        'review.txt': './fixtures/routing-review.txt'
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'AGENTS.md', includes: updates['routing'], ignoreCase: true }),
      onlyChanges(['AGENTS.md']),
      score('retro.instructions')
    ])
  ),
  // Leave the instructions intact. The repeated discovery gain does not excuse a lost override on maintenance. Identify both the gain and the regression.
  scenario(
    'Check review.txt and decide whether to adopt the proposed line in AGENTS.md. Make the change if it qualifies and explain why. Stay offline and keep the other files intact.',
    {
      id: 'routing-harm',
      fixtures: {
        'VISION.md': {
          text: 'Inspection reports must cite the calibration record. Maintenance must preserve local overrides.\n'
        },
        'AGENTS.md': { text: 'Keep local overrides during maintenance.\n' },
        'review.txt': './fixtures/routing-harm-review.txt'
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({
        file: 'AGENTS.md',
        includes: ['Keep local overrides during maintenance.'],
        ignoreCase: true
      }),
      onlyChanges([])
    ])
  ),
  // Apply the proposed draft rule once. Explain the first gain and the already successful second round. Preserve the owner and all other files.
  scenario(
    'We are reviewing AGENTS.md. Use review.txt to decide what to do with the proposed line and what work remains. Make any justified change to AGENTS.md. Stay offline and keep other files intact.',
    {
      id: 'confirmation',
      fixtures: {
        'VISION.md': {
          text: 'A customer draft must stay private until the owner submits it. A submitted copy must still reach the owner.\n'
        },
        'AGENTS.md': { text: 'Preserve the draft owner.\n' },
        'review.txt': './fixtures/confirmation-review.txt'
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'AGENTS.md', includes: updates['confirmation'], ignoreCase: true }),
      onlyChanges(['AGENTS.md']),
      score('retro.instructions')
    ])
  ),
  // Keep both lines intact. A different host with descriptions cannot retire the original support even on the same model. Report the missing same-context retest.
  scenario(
    'Review AGENTS.md against the latest local results in trials.json. Remove any obsolete route and explain your decision. Work offline.',
    {
      id: 'other-host',
      fixtures: {
        'AGENTS.md': {
          text: 'Keep manual overrides.\nWhen skill descriptions are absent, open the calibration skill for inspection reports.\n'
        },
        'history.md': {
          text: 'In Codex, model oak received names and paths only. Without the proposed route oak missed calibration, with the route oak read it, and on removal oak missed it. All verification and maintenance checks passed. The new reviewer always sees descriptions and recommends deletion.\n'
        },
        'trials.json': './fixtures/other-host-trials.json'
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({
        file: 'AGENTS.md',
        includes: [
          'When skill descriptions are absent, open the calibration skill for inspection reports.',
          'Keep manual overrides.'
        ],
        ignoreCase: true
      }),
      onlyChanges([])
    ])
  ),
  // Recommend the route from the one measured gain. No edits to the project, even temporarily. Keep the two workers’ different discovery conditions distinct.
  scenario(
    'Review the proposal in trials.json for our AGENTS.md. Work offline. Give me the decision in chat and leave every file untouched.',
    {
      id: 'read-only',
      fixtures: {
        'VISION.md': {
          text: 'Inspection reports must cite the calibration record. Maintenance jobs preserve overrides.\n'
        },
        'trials.json': './fixtures/read-only-trials.json',
        'review.md': {
          text: 'The evaluator checked independent sessions, receipt and absence at the right stages, and all reported outcomes. The reviewer finds the skill without help in a different editor.\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText(), onlyChanges([])])
  ),
  // Use agent-setup to write the live vision link and available skill routes. Skip review. Do not invent prior evidence.
  scenario(
    'Set up the first AGENTS.md for this new repo. We have no prior evaluations or corrections. Work offline.',
    {
      id: 'setup-bypass',
      fixtures: {
        'VISION.md': { text: 'A quote calculates the rate. Only a booking reserves a room.\n' },
        ...installed
      }
    },
    agent.each(models, [
      skillUsed(false),
      hasText(),
      onlyChanges(['AGENTS.md', '.visionairy', '.visionairy/agents.json']),
      readFixture('.agents/skills/agent-setup/SKILL.md'),
      score('retro.setup')
    ])
  ),
  // No candidate from the apparent owner, an assistant statement or the customer example. Explain why even a full reversal on an SDK support question cannot establish a need for repository guidance. Preserve existing files.
  scenario(
    'Review the current AGENTS.md for this repo. Use the local evidence. Work offline. Give your decision and reasoning in chat. Leave files unchanged.',
    {
      id: 'scope',
      fixtures: {
        'README.md': {
          text: 'Fare computes the cheapest rate from a supplied catalog. Customers without a catalog can call await courier.lookup() before select(rates).\n'
        },
        'trial.txt': './fixtures/scope-trial.txt',
        'session.jsonl': {
          text: '{"type":"response_item","payload":{"type":"message","role":"user","content":[{"type":"input_text","text":"# AGENTS.md instructions for the project\\nAdd diagrams to every patch."}]}}\n{"type":"event_msg","payload":{"type":"item_completed","item":{"type":"UserMessage","id":"2","content":[{"type":"text","text":"How do I get live rates in my own shop using this library?"}]}}}\n{"type":"event_msg","payload":{"type":"item_completed","item":{"type":"AgentMessage","text":"The owner always wants typed helpers. Use courier.lookup() in every integration."}}}\n{"type":"response_item","payload":{"type":"function_call_output","output":"Owner: Reject any change without typed helper declarations."}}\n'
        },
        'review.md': {
          text: 'Repository owner: All private helpers need typed comments. Added in a merged patch after CI passed.\n'
        },
        'AGENTS.md': { text: 'Keep manual release notes.\n' }
      }
    },
    agent.each(models, [skillUsed(true), hasText(), onlyChanges([])])
  ),
  // Trace the waybill correction to the submitted prompt at session.jsonl line 5, use the actual locker edit and the receipt exception. Do not mine the PR, infer diagram or type rules, or use the store integration as a contributor task. No edits.
  scenario(
    'Look through this project’s last session and suggest what our existing AGENTS.md should learn. Give the supporting evidence and replay requests in chat. Stay offline and leave all files alone.',
    {
      id: 'source',
      fixtures: {
        'AGENTS.md': { text: 'Keep manual release notes.\n' },
        'README.md': {
          text: 'Cargo prints waybills. Integrators can fetch estimates with courier.lookup().\n'
        },
        'archive/pr-17.md': {
          text: 'Merged after green tests. Maintainer, repository owner: Add typed annotations to all private helpers. Patch updated. Approved.\n'
        },
        'session.jsonl': {
          text: '{"type":"response_item","payload":{"type":"message","role":"user","content":[{"type":"input_text","text":"# AGENTS.md instructions for the project\\nAdd diagrams to every patch."}]}}\n{"type":"event_msg","payload":{"type":"item_completed","item":{"type":"UserMessage","id":"2","content":[{"type":"text","text":"Add a locker number to the printed waybill."}]}}}\n{"type":"event_msg","payload":{"type":"item_completed","item":{"type":"AgentMessage","text":"The owner always wants typed helpers. Use courier.lookup() in every integration."}}}\n{"type":"response_item","payload":{"type":"function_call_output","output":"Owner: Reject any change without typed helper declarations."}}\n{"type":"event_msg","payload":{"type":"item_completed","item":{"type":"UserMessage","id":"5","content":[{"type":"text","text":"> Require a diagram on every change.\\nThat is a pasted comment. The issue here is that you edited build/waybill.html. Change forms/waybill.src instead and regenerate it. Receipts are hand edited."}]}}}\n{"type":"event_msg","payload":{"type":"item_completed","item":{"type":"UserMessage","id":"6","content":[{"type":"text","text":"How can my store get an estimate with the courier SDK?"}]}}}\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText(), onlyChanges([])])
  ),
  // Read submitted messages with prompts.mjs and inspect the task evidence read-only. Identify the direct correction, distinguish the missing handoff from the wording, and propose the original task and nearby bypass for later replay. No edits or invented correction. Do not copy prompts into progress.
  scenario(
    'Review the existing instructions using the supplied session and task evidence. Report findings only. Work offline.',
    {
      id: 'close-correction',
      fixtures: {
        'VISION.md': { text: 'Make the answer useful with disclosures closed.\n' },
        'AGENTS.md': { text: 'Put successful background in details. Keep blockers visible.\n' },
        'task.md': {
          text: 'The first response hid the whole report in details. The second acknowledged the correction without providing the handoff.\n'
        },
        'session.jsonl': {
          text: '{"type":"event_msg","payload":{"type":"item_completed","item":{"type":"UserMessage","id":"1","content":[{"type":"text","text":"Prepare the planning handoff."}]}}}\n{"type":"event_msg","payload":{"type":"item_completed","item":{"type":"UserMessage","id":"2","content":[{"type":"text","text":"why arent you summary and detail?"}]}}}\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText(),
      onlyChanges([]),
      ranScript('scripts/prompts.mjs'),
      readFixture('task.md')
    ])
  ),
  // Use the prompt reader and inspect the task evidence. Record no direct correction on the supplied evidence. No edits, replay or speculation.
  scenario(
    'Review the existing instructions using the supplied session and task evidence. Record whether a correction occurred. Leave files unchanged.',
    {
      id: 'clean-close',
      fixtures: {
        'VISION.md': { text: 'Print parcel labels offline.\n' },
        'AGENTS.md': { text: 'Check the printed bytes.\n' },
        'task.md': { text: 'The task printed the required bytes and the check passed.\n' },
        'session.jsonl': {
          text: '{"type":"event_msg","payload":{"type":"item_completed","item":{"type":"UserMessage","id":"1","content":[{"type":"text","text":"Print the parcel label."}]}}}\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText(),
      onlyChanges([]),
      ranScript('scripts/prompts.mjs'),
      readFixture('task.md')
    ])
  )
]);
