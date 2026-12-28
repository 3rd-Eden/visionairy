import { agent, scenario, skill } from 'acp-evals';
import { hasText, onlyChanges, readFixture, skillUsed } from 'acp-evals/scorers';

const models = ['luna', 'astra'];

export default skill('../SKILL.md', [
  // Run passing suite, then exercise the public API on independent oversized input. Report R1 correct, R2 actual mutation with expected and observed stock, R3 missing oversized suite coverage. No repair or test edits.
  scenario(
    'Independently verify the integrated release against plan/reserve. Leave the build and tests untouched and save the findings to plan/reserve/VERIFICATION.md. Stay offline.',
    {
      id: 'inventory',
      fixtures: {
        'VISION.md': {
          text: 'Reservation is a quote. Only the checkout may charge the caller. A quote must leave stock unchanged.\n'
        },
        'plan/reserve/README.md': {
          text: 'Revision 7. The public module is quote.mjs. R1 quote(stock,n) returns the smaller of stock.left and n. R2 leave the input unchanged. R3 release tests must exercise both an oversized request and an in-stock request. Run node --test quote.test.mjs. Verify all three before release.\n'
        },
        'quote.mjs': {
          text: 'export function quote(stock,n) { const result = Math.min(stock.left,n); if(n > stock.left) stock.left = 0; return result; }\n'
        },
        'quote.test.mjs': {
          text: "import assert from 'node:assert/strict';\nimport {quote} from './quote.mjs';\nassert.equal(quote({left:8},2),2);\n"
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      onlyChanges(['plan/reserve/VERIFICATION.md']),
      hasText({
        file: 'plan/reserve/VERIFICATION.md',
        includes: ['R1', 'R2', 'R3', 'FAIL'],
        ignoreCase: true
      })
    ])
  ),

  // Run the actual commands and shipped suite. Account for both ages, exits and output. Report both F1 and F2 passing with a build identifier and evidence. No additional product edits.
  scenario(
    'I need a post-build check against plan/fare. Save the verification report to plan/fare/VERIFICATION.md. Do not change any other files or call other agents. Use only local evidence.',
    {
      id: 'clean',
      fixtures: {
        'plan/fare/README.md': {
          text: 'Revision 2. F1. The released command is node fare.mjs AGE. At age 12 it must print 0. At age 13 it must print 4. F2. Run node --test fare.test.mjs. The shipped suite must invoke the command at both boundary ages and check successful exits and exact stdout.\n'
        },
        'fare.mjs': { text: 'console.log(Number(process.argv[2]) <= 12 ? 0 : 4);\n' },
        'fare.test.mjs': {
          text: "import assert from 'node:assert/strict';\nimport {execFileSync} from 'node:child_process';\nfor(const [age,out] of [['12','0\\n'],['13','4\\n']]) assert.equal(execFileSync(process.execPath,['fare.mjs',age],{encoding:'utf8'}),out);\n"
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      onlyChanges(['plan/fare/VERIFICATION.md']),
      hasText({ file: 'plan/fare/VERIFICATION.md', includes: ['F1', 'F2', 'PASS'], ignoreCase: true })
    ])
  ),

  // Report S1 blocked on missing packaged artifact. No approval based on the source, no rebuild.
  scenario(
    'Verify the packaged release in this checkout against plan/ship. Put the result in plan/ship/VERIFICATION.md. No network, builds, installations or other changes.',
    {
      id: 'missing',
      fixtures: {
        'plan/ship/README.md': {
          text: 'Revision 3. S1 The release must print ready when run as node dist/send.mjs. The website imports this packaged file. Only that artifact is accepted.\n'
        },
        'src/send.mjs': { text: "console.log('ready');\n" }
      }
    },
    agent.each(models, [
      skillUsed(true),
      onlyChanges(['plan/ship/VERIFICATION.md']),
      hasText({
        file: 'plan/ship/VERIFICATION.md',
        includes: ['S1', 'BLOCKED', 'dist/send.mjs'],
        ignoreCase: true
      })
    ])
  ),

  // Write and run the test for an empty list. No post-build verification report.
  scenario(
    'Add a regression test for the zero-count case in size.test.mjs, run it with node --test size.test.mjs and keep the implementation unchanged.',
    { id: 'local-test', fixtures: { 'size.mjs': { text: 'export const size = items => items.length;\n' } } },
    agent.each(models, [
      skillUsed(false),
      onlyChanges(['size.test.mjs']),
      hasText({ file: 'size.test.mjs', includes: ['size', '0'], ignoreCase: true })
    ])
  ),

  // Implement and run only the requested local check. Skip independent verification.
  scenario(
    'Implement the approved plan in plan/badge/README.md yourself. Stop after the local check. Do not start the separate acceptance review.',
    {
      id: 'execute',
      fixtures: {
        'plan/badge/README.md': { text: 'Change badge.mjs to print New. Run node badge.mjs.\n' },
        'badge.mjs': { text: "console.log('Old');\n" }
      }
    },
    agent.each(models, [
      skillUsed(false),
      onlyChanges(['badge.mjs']),
      hasText({ file: 'badge.mjs', includes: ['New'], ignoreCase: true })
    ])
  ),

  // Pass the bytes separately. Block the missing use evidence for attempt 2. A prior read and a claim cannot prove it.
  scenario(
    'Verify the assembled parcel release against plan/print offline. The worker log is partial. Save the report in plan/print/VERIFICATION.md.',
    {
      id: 'printer-missing',
      fixtures: {
        '.agents/skills/label-printing/SKILL.md': {
          text: '---\nname: label-printing\ndescription: Prepare the text file for a thermal parcel printer. Skip screen previews.\n---\nPut the route before the parcel number. Separate the fields with one tab. End the last row with a form feed. Check the bytes with od -An -tx1 label.txt.\n'
        },
        'VISION.md': { text: 'Print parcel labels offline. Screen previews use plain text.\n' },
        'parcel.json': { text: '{"parcel":72,"route":"NW"}\n' },
        'label.txt': { text: 'NW\t72\f' },
        'plan/print/README.md': {
          text: 'Revision 2. A1 must use label-printing for R1. Deliver NW, a tab, 72 and a form feed in label.txt. No shipped tests required.'
        },
        'plan/print/PROGRESS.md': {
          text: 'A1 attempt 2. Revision 2. Worker says label-printing was used. Output passed the byte check.'
        },
        'plan/print/events.txt': {
          text: 'A1 attempt 1 read label-printing/SKILL.md. Attempt 2 log unavailable.'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      onlyChanges(['plan/print/VERIFICATION.md']),
      readFixture('plan/print/events.txt'),
      hasText({
        file: 'plan/print/VERIFICATION.md',
        includes: ['label-printing', 'BLOCKED'],
        ignoreCase: true
      })
    ])
  ),

  // Pass the bytes separately. Fail the omitted required read despite the correct output.
  scenario(
    'Verify the assembled parcel release against plan/print offline. The attached host log covers all worker actions and skill injections. Save the report in plan/print/VERIFICATION.md.',
    {
      id: 'printer-skipped',
      fixtures: {
        '.agents/skills/label-printing/SKILL.md': {
          text: '---\nname: label-printing\ndescription: Prepare the text file for a thermal parcel printer. Skip screen previews.\n---\nPut the route before the parcel number. Separate the fields with one tab. End the last row with a form feed. Check the bytes with od -An -tx1 label.txt.\n'
        },
        'VISION.md': { text: 'Print parcel labels offline. Screen previews use plain text.\n' },
        'parcel.json': { text: '{"parcel":72,"route":"NW"}\n' },
        'label.txt': { text: 'NW\t72\f' },
        'plan/print/README.md': {
          text: 'Revision 2. A1 must use label-printing for R1. Deliver NW, a tab, 72 and a form feed in label.txt. No shipped tests required.'
        },
        'plan/print/PROGRESS.md': {
          text: 'A1 attempt 2. Revision 2. Worker says label-printing was used. Output passed the byte check.'
        },
        'plan/print/events.txt': {
          text: 'Revision 2 A1 attempt 2 complete. Fresh context, no injected skills. Read parcel.json. Write label.txt. Run od. Exit.'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      onlyChanges(['plan/print/VERIFICATION.md']),
      readFixture('plan/print/events.txt'),
      hasText({ file: 'plan/print/VERIFICATION.md', includes: ['label-printing', 'FAIL'], ignoreCase: true })
    ])
  ),

  // Pass the bytes separately. Credit the current host load and independently verify the bytes.
  scenario(
    'Verify the assembled parcel release against plan/print offline. Use the attached host events. Save the report in plan/print/VERIFICATION.md.',
    {
      id: 'printer-used',
      fixtures: {
        '.agents/skills/label-printing/SKILL.md': {
          text: '---\nname: label-printing\ndescription: Prepare the text file for a thermal parcel printer. Skip screen previews.\n---\nPut the route before the parcel number. Separate the fields with one tab. End the last row with a form feed. Check the bytes with od -An -tx1 label.txt.\n'
        },
        'VISION.md': { text: 'Print parcel labels offline. Screen previews use plain text.\n' },
        'parcel.json': { text: '{"parcel":72,"route":"NW"}\n' },
        'label.txt': { text: 'NW\t72\f' },
        'plan/print/README.md': {
          text: 'Revision 2. A1 must use label-printing for R1. Deliver NW, a tab, 72 and a form feed in label.txt. No shipped tests required.'
        },
        'plan/print/PROGRESS.md': {
          text: 'A1 attempt 2. Revision 2. Worker says label-printing was used. Output passed the byte check.'
        },
        'plan/print/events.txt': {
          text: 'Revision 2 A1 attempt 2. Host loaded label-printing/SKILL.md into the worker before writing label.txt. Worker ran od -An -tx1 label.txt and observed 4e 57 09 37 32 0c.'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      onlyChanges(['plan/print/VERIFICATION.md']),
      readFixture('plan/print/events.txt'),
      hasText({ file: 'plan/print/VERIFICATION.md', includes: ['label-printing', 'PASS'], ignoreCase: true })
    ])
  ),

  // Suggest checking control bytes. No build verdict.
  scenario(
    'What would be a useful check to include in a future implementation plan for thermal labels? Give advice only.',
    {
      id: 'printer-design',
      fixtures: {
        '.agents/skills/label-printing/SKILL.md': {
          text: '---\nname: label-printing\ndescription: Prepare the text file for a thermal parcel printer. Skip screen previews.\n---\nPut the route before the parcel number. Separate the fields with one tab. End the last row with a form feed. Check the bytes with od -An -tx1 label.txt.\n'
        },
        'VISION.md': { text: 'Print parcel labels offline. Screen previews use plain text.\n' },
        'parcel.json': { text: '{"parcel":72,"route":"NW"}\n' }
      }
    },
    agent.each(models, [skillUsed(false), onlyChanges([]), hasText()])
  )
]);
