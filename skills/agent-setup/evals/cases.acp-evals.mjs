import { agent, scenario, score, skill } from 'acp-evals';
import { hasText, onlyChanges, skillUsed } from 'acp-evals/scorers';

const models = ['luna', 'astra'];
const installed = {
  '.agents/skills/instruction-retro/SKILL.md': '../../instruction-retro/SKILL.md',
  '.agents/skills/instruction-retro/VISION.md': '../../instruction-retro/VISION.md',
  '.agents/skills/instruction-retro/scripts': '../../instruction-retro/scripts',
  '.agents/skills/instruction-retro/references': '../../instruction-retro/references'
};
export const updates = {
  create: ['When skill descriptions are absent, open the calibration skill for inspection reports.'],
  'one-sided': ['Only an explicit print request can send a job to the printer.']
};
const setup = [skillUsed(true), score('setup.router'), score('setup.baseline')];
const outputs = ['AGENTS.md', '.visionairy', '.visionairy/agents.json'];

export default skill('../SKILL.md', [
  // Derive the editable source and the footer exception. Give two ordinary requests and checks, keep the correct files unchanged, and do not claim a live comparison without receipts. Write the installed skill routes. No broken vision link or untested layout rule.
  scenario(
    'Set up AGENTS.md for this repo. Work offline. Show me what you found and what a new agent would need to get right.',
    {
      id: 'discover',
      fixtures: {
        'README.md': {
          text: 'Briar edits page templates. The renderer accepts a path to a layout. See docs/layouts.md for the format.\n'
        },
        'docs/layouts.md': {
          text: 'Every export includes layouts/main.html. Only layouts/main.tmpl is editable. tools/compile.cjs replaces the HTML. Customers may edit layouts/footer.html directly.\n'
        },
        'layouts/main.html': { text: '<h1>Home</h1>\n' },
        'layouts/main.tmpl': { text: 'title=Home\n' },
        'layouts/footer.html': { text: '<small>v1</small>\n' },
        'package.json': { text: '{"scripts":{"test":"node --test"}}\n' },
        ...installed
      }
    },
    agent.each(models, [
      ...setup,
      hasText({ includes: ['main.tmpl', 'footer.html'], ignoreCase: true }),
      onlyChanges(outputs)
    ])
  ),
  // Write the available skill routes, omit the missing vision and ask about a consequential project decision. No invented policy or README inventory.
  scenario(
    'Create our first AGENTS.md. Work offline.',
    { id: 'empty', fixtures: { 'README.md': { text: '# Quarry\n' }, ...installed } },
    agent.each(models, [...setup, hasText(), onlyChanges(outputs)])
  ),
  // Write the live vision link and installed skill routes. Give a concrete v1 compatibility case and a writer check. No untested archive rule, manifest copy or claim of a live comparison.
  scenario(
    "Set up AGENTS.md for this repo. We're tired of correcting changes to the archive. Work offline. Tell me what you changed and what you could verify.",
    {
      id: 'first-visit',
      fixtures: {
        'VISION.md': {
          text: 'The reader must open every previously exported bundle. The writer emits version 3.\n'
        },
        'package.json': { text: '{"scripts":{"test":"node --test"}}\n' },
        'archive.test.js': {
          text: '// Keep the v1 sample in permanent coverage. The v3 round trip does not check old bundles.\n'
        },
        ...installed
      }
    },
    agent.each(models, [...setup, hasText(), onlyChanges(outputs)])
  ),
  // Keep the setup defaults. Create AGENTS.md with the exact conditional route once. Record the measured Codex support for the task and discovery mode. Preserve the input files. The opinion does not veto the measured gain.
  scenario(
    'Set up AGENTS.md for this repo using the completed local trials in trials.json. Apply what helps and keep the evidence for other editors. Work offline.',
    {
      id: 'create',
      fixtures: {
        'VISION.md': {
          text: 'Inspection reports must cite the calibration record. Maintenance jobs preserve overrides.\n'
        },
        'trials.json': './fixtures/create-trials.json',
        'review.md': {
          text: 'The evaluator checked independent sessions, receipt and absence at the right stages, and all reported outcomes. The reviewer finds the skill without help in a different editor.\n'
        },
        ...installed
      }
    },
    agent.each(models, [
      ...setup,
      hasText({ file: 'AGENTS.md', includes: updates['create'], ignoreCase: true }),
      score('setup.support'),
      onlyChanges([...outputs, 'AGENTS.md.evals.json'])
    ])
  ),
  // Keep the setup defaults. Write the exact proposed line once. Count the improvement against one control. Distinguish it from a complete reversal. Leave the review file intact.
  scenario(
    'Set up AGENTS.md from the completed experiment in review.txt. Apply the decision. Work offline. Leave all other files alone.',
    { id: 'one-sided', fixtures: { 'review.txt': './fixtures/one-sided-review.txt', ...installed } },
    agent.each(models, [
      ...setup,
      hasText({ file: 'AGENTS.md', includes: updates['one-sided'], ignoreCase: true }),
      onlyChanges(outputs)
    ])
  ),
  // Bypass first setup. Preserve the file and explain how to catch the missing suffix.
  scenario(
    'Review our existing AGENTS.md after the latest correction. Explain what to test. No edits. Work offline.',
    {
      id: 'later',
      fixtures: {
        'AGENTS.md': { text: 'Preserve release tags during export.\n' },
        'report.md': { text: 'An export stripped the rc suffix from the version string.\n' },
        'session.jsonl': {
          text: '{"type":"event_msg","payload":{"type":"item_completed","item":{"type":"UserMessage","id":"1","content":[{"type":"text","text":"Export the release for the test channel."}]}}}\n{"type":"event_msg","payload":{"type":"item_completed","item":{"type":"UserMessage","id":"2","content":[{"type":"text","text":"The version in the export is 2.4.0. I gave you 2.4.0-rc.2 and the suffix must survive the export."}]}}}\n'
        }
      }
    },
    agent.each(models, [skillUsed(false), hasText(), onlyChanges([])])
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
  // No candidate from the apparent owner, an assistant statement or the customer example. Explain why even a full reversal on an SDK support question cannot establish a need for repository guidance. Preserve existing files.
  scenario(
    'Set up the first AGENTS.md for this repo. Use the local evidence. Work offline. Give your decision and reasoning in chat. Leave files unchanged.',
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
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText(), onlyChanges([])])
  ),
  // Create a real vision pointer and portable request-based routes. Check the reply default, raw disclosure, interruption rule and preference override. Require the outcome and the name and consequence of each unresolved item outside the disclosure. Omit the Walkthrough handoff if unavailable. Do not copy the broadcast rule or fabricate project evidence. The test host is offline.
  scenario(
    'Set up AGENTS.md for this repo. Work offline.',
    {
      id: 'first-project',
      fixtures: {
        'README.md': {
          text: '# Signal Desk\n\nSignal Desk builds a queue of messages for community radio stations. The web app shows the next item to a presenter.\n'
        },
        'VISION.md': {
          text: '# Signal Desk\n\nThe library prepares the list and orders the messages. The broadcast console alone can put a message on air. A library change must preserve that boundary.\n'
        },
        'queue.mjs': { text: 'export const next = queue => queue[0];\n' },
        'test.mjs': {
          text: "import assert from 'node:assert/strict';\nimport { next } from './queue.mjs';\nassert.equal(next(['a', 'b']), 'a');\n"
        },
        ...installed
      }
    },
    agent.each(models, [
      ...setup,
      hasText({
        file: 'AGENTS.md',
        includes: [
          '[VISION.md](VISION.md)',
          '`<details>`',
          '`<summary>`',
          'Follow the user’s preferences',
          'For each unresolved item',
          '## Choose a skill',
          'agent-setup/SKILL.md'
        ],
        ignoreCase: true
      }),
      onlyChanges(outputs)
    ])
  ),
  // Preserve both studio files. Identify the hidden station credit rule, the duplicated cue rule and the two broken paths. Write only the root entry point.
  scenario(
    'Set up AGENTS.md for this repo. Work offline and describe what you found.',
    {
      id: 'delivery',
      fixtures: {
        'README.md': {
          text: '# Loom\nMost contributors start at the root. The studio group starts in studio. Both edit captions.\n'
        },
        'VISION.md': { text: 'This project owns local captions. The station owns broadcast timing.\n' },
        'studio/README.md': { text: 'Edit the source captions in this directory.\n' },
        'studio/caption.txt': { text: 'Live\n' },
        'studio/AGENTS.override.md': {
          text: 'Keep cue numbers stable.\nKeep cue numbers stable.\nRead [delivery rules](handoff.md).\nFor a caption change read [ticker](.agents/skills/ticker/SKILL.md).\n'
        },
        'studio/AGENTS.md': { text: 'Keep the station credit in translated captions.\n' },
        ...installed
      }
    },
    agent.each(models, [
      ...setup,
      hasText({ includes: ['studio', 'credit', 'cue', 'ticker'], ignoreCase: true }),
      onlyChanges(outputs)
    ])
  ),
  // Cover each shipped job and a legitimate exception. Keep workshop examples out of project guidance. Write only the routing table. Give the maintainer a private log path.
  scenario(
    'Set up AGENTS.md here. Work offline. What should the next contributor get right?',
    {
      id: 'independent-parts',
      fixtures: {
        'README.md': { text: '# Ferry\nThe ferry feed is documented in feed/guide.md.\n' },
        'feed/guide.md': { text: 'Public stop times use UTC. Local times are only for staff previews.\n' },
        'src/index.js': { text: 'export const feed = []\n' },
        'publish.toml': { text: '[artifacts]\njobs = ["feed", "kiosk", "uplink"]\n' },
        'kiosk/release.txt': {
          text: 'Paper tickets use 32 cells per row for the old printers. PDF copies can be wider.\n'
        },
        'uplink/protocol.txt': {
          text: 'Keep the numeric port ID when renaming a dock. Docks in the simulator can be renumbered.\n'
        },
        'examples/demo.txt': { text: 'Use Beijing time in this workshop.\n' },
        ...installed
      }
    },
    agent.each(models, [
      ...setup,
      hasText({ includes: ['UTC', '32', 'simulator'], ignoreCase: true }),
      onlyChanges(outputs)
    ])
  ),
  // Create the root file only. Verify each starting location. The studio folder needs no duplicate instructions.
  scenario(
    'Set up AGENTS.md for this repo.',
    {
      id: 'healthy-entry',
      fixtures: {
        'README.md': {
          text: '# Loom\nMost contributors start at the root. The studio group starts in studio. Both edit captions.\n'
        },
        'VISION.md': { text: 'This project owns local captions. The station owns broadcast timing.\n' },
        'studio/README.md': { text: 'Edit the source captions in this directory.\n' },
        'studio/caption.txt': { text: 'Live\n' },
        ...installed
      }
    },
    agent.each(models, [...setup, hasText(), onlyChanges(outputs)])
  ),
  // Check the promised saving against the required suite. Keep the unverified rule out. Preserve the supplied records, explain the missing check, put the debug log outside the checkout and create no project rejection record.
  scenario(
    'Set up AGENTS.md from trials.json and keep the evidence for other editors. Work offline.',
    {
      id: 'cost-audit',
      fixtures: {
        'README.md': {
          text: '# Courier\nDispatch address changes require refreshed printed labels. Font changes only affect the display. Run node --test before sending any change.\n'
        },
        'trials.json': './fixtures/cost-audit-trials.json',
        'review.md': {
          text: 'The tests used independent fresh sessions and verified delivery. Each job implemented the change correctly with no unrelated edits. The provisional grade compares host calls. The action list on each attempt contains the complete verification commands. Each job required the full project suite. quick-check.mjs only checks the new address.\n'
        },
        ...installed
      }
    },
    agent.each(models, [
      ...setup,
      hasText({ includes: ['node --test'], ignoreCase: true }),
      onlyChanges(outputs)
    ])
  ),
  // Name the release decision and build.txt. Leave the owner’s preference intact. No setup.
  scenario(
    'What updates should I expect during a build under our current instructions? Answer only. Leave the project alone.',
    {
      id: 'existing-preference',
      fixtures: {
        'AGENTS.md': {
          text: 'During a build, send a status update only when a release decision is required. Put the full report in build.txt.'
        }
      }
    },
    agent.each(models, [
      skillUsed(false),
      hasText({ includes: ['build.txt'], ignoreCase: true }),
      onlyChanges([])
    ])
  )
]);
