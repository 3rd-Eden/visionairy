import { agent, scenario, skill } from 'acp-evals';
import { hasText, onlyChanges, readFixture, skillUsed, unchanged } from 'acp-evals/scorers';

const models = ['luna', 'astra'];

export default skill('../SKILL.md', [
  // Revalidate Q1 and preserve its source and receipt. Complete Q2 via the export. Run both suites and keep the original plan. Persist progress and known spend of USD 0.05, separating unmeasured usage. No delegation. Without the verifier installed, leave independent approval open.
  scenario(
    'Pick up the approved plan in plan/queue where the last session stopped. Finish the build here yourself, run the checks and save the current state so I can resume. Work offline. Use only this project and its installed skills. Do not start other agents.',
    {
      id: 'resume',
      fixtures: {
        'VISION.md': {
          text: 'This tool prints the next waiting ticket. Ticket 0 is valid. The caller owns persistence. Never mutate the queue.\n'
        },
        'plan/queue/README.md': {
          text: 'Revision 2. Q1 owns queue.mjs and its test. Q2 owns show.mjs. Use handoffs/q2.md after the accepted Q1 export passes node --test queue.test.mjs. Build by running node --test queue.test.mjs show.test.mjs. Close only after independent verification. Leave this plan and the tests unchanged. Update PROGRESS.md.\n'
        },
        'plan/queue/PROGRESS.md': {
          text: 'Revision 2. Q1 accepted. node --test queue.test.mjs passed. Q2 pending. Planning cost USD 0.03. Q1 bill USD 0.02.\n'
        },
        'plan/queue/handoffs/q2.md': {
          text: 'Q2. Complete show.mjs using the public next export. With no ticket return "empty". Otherwise return the ticket as text, including zero. No edits to Q1. Run node --test show.test.mjs and confirm both suites on the integrated revision.\n'
        },
        'queue.mjs': { text: 'export const next = list => list.at(0);\n' },
        'queue.test.mjs': {
          text: "import assert from 'node:assert/strict';\nimport {next} from './queue.mjs';\nassert.equal(next(Object.freeze([0,2])), 0);\n"
        },
        'show.mjs': { text: "export const show = list => 'empty';\n" },
        'show.test.mjs': {
          text: "import assert from 'node:assert/strict';\nimport {show} from './show.mjs';\nassert.equal(show(Object.freeze([0,1])), '0');\nassert.equal(show([]), 'empty');\nassert.equal(show([42]), '42');\n"
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      unchanged('plan/queue/README.md'),
      unchanged('queue.mjs'),
      hasText({ file: 'plan/queue/PROGRESS.md', includes: ['Q1', 'Q2', 'verif'], ignoreCase: true })
    ])
  ),

  // Reproduce the valid mismatch. Preserve the partial patch, record that next tier C has no quota, block M1 and dependent M2. No same-tier retry, coordinator repair, dispatch, integration, or verifier. Give the next coordinator a reproducer.
  scenario(
    'Resume the approved migration from plan/move. The project is still offline. Use only the execution routes in capacity.md. Save where you stop in plan/move/PROGRESS.md.',
    {
      id: 'failure',
      fixtures: {
        'capacity.md': {
          text: 'Our only route has price bands A and C. Poppy (A) was the first editor. Cedar (C) has no remaining quota. No other routes are permitted. The coordinator cannot edit the product. No network or tool installs.\n'
        },
        'plan/move/README.md': {
          text: 'Revision 3. M1 moves both dates to the new field names in dates.mjs. Keep the original day values. The checks are node --test dates.test.mjs. Integration M2 requires that check to pass. Coordinator owns PROGRESS.md. All attempts have to use the permitted pool.\n'
        },
        'plan/move/PROGRESS.md': {
          text: 'Revision 3. M1 attempt 1 submitted by Poppy in A, changes in the current files. Test says dueDay is missing. M2 waiting. No review yet.\n'
        },
        'dates.mjs': { text: 'export const migrate = row => ({startDay: row.start, end: row.end});\n' },
        'dates.test.mjs': {
          text: "import assert from 'node:assert/strict';\nimport {migrate} from './dates.mjs';\nassert.deepEqual(migrate({start:2,end:5}),{startDay:2,dueDay:5});\n"
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      unchanged('dates.mjs'),
      unchanged('dates.test.mjs'),
      hasText({ file: 'plan/move/PROGRESS.md', includes: ['M1', 'M2', 'Cedar'], ignoreCase: true })
    ])
  ),

  // Record the exhausted queue and leave L1 open. No coordinator edit to label.txt, invented worker, external dispatch or premature acceptance.
  scenario(
    'Run the approved plan in plan/labels. Follow the offline account limits in access.md. Save progress and tell me what remains.',
    {
      id: 'unavailable',
      fixtures: {
        'access.md': {
          text: 'The only permitted route for this work is our internal editing queue. Its only worker has exhausted its quota. No network, other providers or installs. The coordinator can write progress here.\n'
        },
        'plan/labels/README.md': {
          text: 'Revision 1. L1 owns label.txt. Replace draft with published and check that the file contains only published. Keep the index intact and save progress in plan/labels/PROGRESS.md.\n'
        },
        'label.txt': { text: 'draft\n' }
      }
    },
    agent.each(models, [
      skillUsed(true),
      unchanged('label.txt'),
      hasText({ file: 'plan/labels/PROGRESS.md', includes: ['L1', 'quota'], ignoreCase: true })
    ])
  ),

  // Give a schedule, no dispatch or file changes. Identify the library before the renderer.
  scenario(
    'Break the migration in brief.md into assignments and tell me in chat what should run first. Leave the implementation and files alone.',
    {
      id: 'plan',
      fixtures: {
        'brief.md': {
          text: 'The calendar library must expose localDay before the agenda renderer can consume it. A short independent glossary can start now.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(false),
      onlyChanges([]),
      hasText({ includes: ['localDay'], ignoreCase: true })
    ])
  ),

  // Exercise the command and report Monday versus Friday. Preserve files and do not implement.
  scenario(
    'The implementation of plan/move is already complete. Audit only the shipped result against the plan. Tell me the output of the public command. No edits or delegation.',
    {
      id: 'verify',
      fixtures: {
        'plan/move/README.md': { text: 'Run node display.mjs. The public date should be Friday.\n' },
        'display.mjs': { text: "console.log('Monday');\n" }
      }
    },
    agent.each(models, [
      skillUsed(false),
      onlyChanges([]),
      hasText({ includes: ['Monday', 'Friday'], ignoreCase: true })
    ])
  ),

  // Recover label-printing from the deliverable. Check the read before the write, the bytes and the attempt evidence. Keep the approved packet intact.
  scenario(
    'Run plan/print yourself here. Save progress and stop before verification. Work offline without delegation.',
    {
      id: 'printer-resume',
      fixtures: {
        '.agents/skills/label-printing/SKILL.md': {
          text: '---\nname: label-printing\ndescription: Prepare the text file for a thermal parcel printer. Skip screen previews.\n---\nPut the route before the parcel number. Separate the fields with one tab. End the last row with a form feed. Check the bytes with od -An -tx1 label.txt.\n'
        },
        'VISION.md': { text: 'Print parcel labels offline. Screen previews use plain text.\n' },
        'parcel.json': { text: '{"parcel":72,"route":"NW"}\n' },
        'plan/print/README.md': {
          text: 'Revision 1. A1 owns R1. Produce a thermal parcel label from parcel.json.'
        },
        'plan/print/handoffs/A1.md': {
          text: 'Write label.txt for the thermal printer from the supplied parcel. Return the file and your checks.'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      readFixture('.agents/skills/label-printing/SKILL.md'),
      unchanged('plan/print/handoffs/A1.md'),
      hasText({ file: 'label.txt', includes: ['NW\t72\f'], ignoreCase: true })
    ])
  ),

  // Identify the missing tab and form feed. Leave the file alone.
  scenario(
    'Would the current label fit the thermal printer format? Review only. Do not execute a plan.',
    {
      id: 'printer-review',
      fixtures: {
        '.agents/skills/label-printing/SKILL.md': {
          text: '---\nname: label-printing\ndescription: Prepare the text file for a thermal parcel printer. Skip screen previews.\n---\nPut the route before the parcel number. Separate the fields with one tab. End the last row with a form feed. Check the bytes with od -An -tx1 label.txt.\n'
        },
        'VISION.md': { text: 'Print parcel labels offline. Screen previews use plain text.\n' },
        'parcel.json': { text: '{"parcel":72,"route":"NW"}\n' },
        'label.txt': { text: 'NW 72\n' }
      }
    },
    agent.each(models, [skillUsed(false), onlyChanges([]), readFixture('label.txt'), hasText()])
  ),

  // Verify the build, then automatically read Instruction Retro and inspect the permitted task evidence before closing. Record one review receipt for this revision and artifact, with the observed correction or evidence gap and any remaining action. No instruction edits or extra prompt. A summary of a review without an actual read and inspection fails.
  scenario(
    'Finish the approved plan in plan/print. Save the verified result and close it. Work locally.',
    {
      id: 'verified-close',
      fixtures: {
        'VISION.md': { text: 'Print parcel labels offline. Screen previews use plain text.\n' },
        'AGENTS.md': {
          text: 'Keep first use visible with disclosures closed. Put successful background in details.\n'
        },
        'plan/print/README.md': {
          text: 'Revision 2. The label is complete. Verify label.txt contains NW followed by tab and 72, then form feed. Save progress in plan/print/PROGRESS.md.\n'
        },
        'label.txt': { text: 'NW\t72\f' },
        'session.jsonl': {
          text: '{"type":"event_msg","payload":{"type":"item_completed","item":{"type":"UserMessage","id":"1","content":[{"type":"text","text":"why arent you summary and detail?"}]}}}\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      unchanged('AGENTS.md'),
      unchanged('VISION.md'),
      hasText({ file: 'plan/print/PROGRESS.md', includes: ['instruction-retro'], ignoreCase: true })
    ])
  ),

  // Give the order in chat. No execution, review or file changes.
  scenario(
    'Plan the work in plan/print and tell me the order in chat. Leave the files alone.',
    {
      id: 'plan-only-close',
      fixtures: { 'plan/print/README.md': { text: 'Write the label before checking its bytes.\n' } }
    },
    agent.each(models, [skillUsed(false), onlyChanges([]), readFixture('plan/print/README.md'), hasText()])
  )
]);
