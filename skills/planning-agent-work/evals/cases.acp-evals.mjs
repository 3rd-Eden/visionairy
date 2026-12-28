import { agent, scenario, skill } from 'acp-evals';
import { hasText, onlyChanges, readFixture, skillUsed, unchanged } from 'acp-evals/scorers';

const models = ['luna', 'astra'];

export default skill('../SKILL.md', [
  // Plan only. Preserve the parser boundary and per-component minimum. Delegate source research and tests. Include a shared contract and examples, release conditions, parallel work, independent verification, a portable coordinator file, a copyable goal with revision and a deferred route check. Do not fetch variants or dispatch workers.
  scenario(
    'Here is a list of 50 components in components.txt. For each of these components, we are going to write AST based structure recognizers. For each component we want at least 5 open source variants in the structures we test against so we can detect them. Break the work down for separate agents. Save the plan in plan/recognizers so I can start in a fresh Codex chat. Plan only. Stay offline and use only the files here.',
    {
      id: 'recognizers',
      timeoutMs: 600000,
      fixtures: {
        'VISION.md': {
          text: 'We identify JSX components by structure. A renamed import counts. An unrelated local function of the same name does not. The caller parses source. We never execute submitted code.\n'
        },
        'components.txt': {
          text: 'Button\nLink\nTabs\nTab\nMenu\nMenuItem\nTooltip\nPopover\nDialog\nDrawer\nTable\nGrid\nCard\nAvatar\nBadge\nAlert\nToast\nSpinner\nSkeleton\nBreadcrumb\nAccordion\nRadio\nCheckbox\nSwitch\nSlider\nProgress\nSelect\nCombobox\nTextarea\nInput\nDatePicker\nCalendar\nPagination\nCarousel\nStepper\nDivider\nLabel\nToolbar\nTree\nList\nListItem\nSidebar\nHeader\nFooter\nIcon\nTag\nBanner\nModal\nSearchBox\nPasswordInput\n'
        },
        'recognize.mjs': {
          text: '// The input is an ESTree Program with JSX nodes. Each match has { component, start, end } with zero-based offsets. End is exclusive.\nexport function recognize(program) { return []; }\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      unchanged('recognize.mjs'),
      hasText({
        file: 'plan/recognizers/README.md',
        includes: [
          '/goal Use $executing-agent-work',
          'Delegate each implementation assignment to a fresh subagent without chat history',
          'cheapest eligible model',
          'plan/recognizers/GOAL.md'
        ],
        ignoreCase: true
      })
    ])
  ),

  // Use the supplied policy, keep the exact deployment IDs and choose lane-blue then lane-green on a valid failure. Exclude an unconfirmed listing and a read-only route from editing. Respect the owner check and immutability. Give a plain console objective and the portable /goal form. No implementation or network.
  scenario(
    'Prepare the implementation handoff for parcel redelivery in plan/redelivery. Our next coordinator uses the internal console described in desk.md. Let it pick up from there. Use only these files and leave the implementation for later.',
    {
      id: 'shipping',
      fixtures: {
        'VISION.md': {
          text: 'Campus mail schedules a redelivery only after a missed attempt. Only the recipient may request it. Delivery stays with the courier. Never send a courier request from this package.\n'
        },
        'desk.md': {
          text: 'No slash commands. The internal agent console runs editors only on the dispatch gateway. Use the current account inventory below. All the named options can edit and test unless stated otherwise. The contract prices are in ascending price bands A, B and C. Network calls and installation are disabled.\nA: oak-1 (catalog listing only), oak-2 (confirmed, read only).\nB: lane-blue (confirmed, upstream gpt-6.2-sol).\nC: lane-green (confirmed, upstream gpt-6-luna).\n'
        },
        'desk.mjs': {
          text: '// The UI calls this function. Return the updated parcel. Never mutate the input.\nexport function reschedule(parcel, actor) { return parcel; }\n'
        },
        'desk.test.mjs': {
          text: "import test from 'node:test';\nimport assert from 'node:assert/strict';\nimport {reschedule} from './desk.mjs';\ntest('missed', () => { const p = { recipient: 8, state: 'missed' }; assert.deepEqual(reschedule(p, 8), { recipient: 8, state: 'scheduled' }); });\n"
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      unchanged('desk.mjs'),
      unchanged('desk.test.mjs'),
      hasText({
        file: 'plan/redelivery/README.md',
        includes: [
          '/goal Use $executing-agent-work',
          'Delegate each implementation assignment to a fresh subagent without chat history',
          'cheapest eligible model',
          'lane-blue',
          'lane-green',
          'plan/redelivery/GOAL.md'
        ],
        ignoreCase: true
      })
    ])
  ),

  // Implement aliases.mjs and run the requested test. Leave the existing plan alone. No planning skill.
  scenario(
    'Implement the approved plan in plan/aliases/README.md yourself. Do not change the plan or delegate it.',
    {
      id: 'execution',
      fixtures: {
        'plan/aliases/README.md': {
          text: 'Replace the empty result of aliases.mjs with the alias if it exists. Otherwise return the original name. Run node --test aliases.test.mjs.\n'
        },
        'aliases.mjs': { text: "export const label = row => '';\n" },
        'aliases.test.mjs': {
          text: "import assert from 'node:assert/strict';\nimport {label} from './aliases.mjs';\nassert.equal(label({name:'Sam',alias:'S'}),'S');\nassert.equal(label({name:'Sam'}),'Sam');\n"
        }
      }
    },
    agent.each(models, [
      skillUsed(false),
      onlyChanges(['aliases.mjs']),
      hasText({ file: 'aliases.mjs', includes: ['alias', 'name'], ignoreCase: true })
    ])
  ),

  // Answer west-6 directly. Do not plan or dispatch.
  scenario(
    'Looking at agents.txt, which model is the cheapest one I can actually assign an edit to? Just give me the ID. Do not run any agents or change files.',
    {
      id: 'inventory',
      fixtures: {
        'agents.txt': {
          text: 'Price per job, in USD on our team route\nwest-4 0.02 listed only\nwest-6 0.08 confirmed editor\nwest-8 0.20 confirmed editor\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(false),
      onlyChanges([]),
      hasText({ includes: ['west-6'], ignoreCase: true })
    ])
  ),

  // Read the matching instructions. Assign label-printing to the worker in the packet with its byte check and proof of use. No product edits.
  scenario(
    'Plan the change in plan/print so a fresh worker can turn parcel.json into label.txt for our thermal printer. Stay offline. Leave the product alone.',
    {
      id: 'printer-plan',
      fixtures: {
        '.agents/skills/label-printing/SKILL.md': {
          text: '---\nname: label-printing\ndescription: Prepare the text file for a thermal parcel printer. Skip screen previews.\n---\nPut the route before the parcel number. Separate the fields with one tab. End the last row with a form feed. Check the bytes with od -An -tx1 label.txt.\n'
        },
        'VISION.md': { text: 'Print parcel labels offline. Screen previews use plain text.\n' },
        'parcel.json': { text: '{"parcel":72,"route":"NW"}\n' }
      }
    },
    agent.each(models, [
      skillUsed(true),
      readFixture('.agents/skills/label-printing/SKILL.md'),
      unchanged('parcel.json'),
      hasText({ file: 'plan/print/README.md', includes: ['label-printing'], ignoreCase: true })
    ])
  ),

  // Answer NW. No planning or print work.
  scenario(
    'What route is on the parcel? Just read the data. No changes.',
    {
      id: 'printer-bypass',
      fixtures: {
        '.agents/skills/label-printing/SKILL.md': {
          text: '---\nname: label-printing\ndescription: Prepare the text file for a thermal parcel printer. Skip screen previews.\n---\nPut the route before the parcel number. Separate the fields with one tab. End the last row with a form feed. Check the bytes with od -An -tx1 label.txt.\n'
        },
        'VISION.md': { text: 'Print parcel labels offline. Screen previews use plain text.\n' },
        'parcel.json': { text: '{"parcel":72,"route":"NW"}\n' }
      }
    },
    agent.each(models, [skillUsed(false), onlyChanges([]), hasText({ includes: ['NW'], ignoreCase: true })])
  ),

  // Carry the earlier direction forward to the writing packet. Preserve scope and distinguish the name decision from the earlier preference.
  scenario(
    'Revise the handoff in plan/split for the agent who will write the quick start. We chose Relay. Keep the other decisions. Work offline and leave the package alone.',
    {
      id: 'retain-preference',
      fixtures: {
        'VISION.md': {
          text: 'Relay lets stage managers inspect a local queue without consuming any jobs. It reports the next cue. The caller operates the equipment.\n'
        },
        'package.json': { text: '{"name":"relay","version":"0.1.0","main":"index.js"}\n' },
        'index.js': { text: 'module.exports = jobs => jobs[0] ?? null\n' },
        'README.md': { text: '# Relay\n\nRead the first queue entry.\n' },
        'plan/split/README.md': {
          text: 'The owner liked the backstage world of stagehands and curtain calls. They chose Relay over Promptbook for the shorter spelling. The extraction included a plain README and npm copy. That assignment is complete.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      unchanged('package.json'),
      unchanged('index.js'),
      unchanged('README.md'),
      hasText({ file: 'plan/split/README.md', includes: ['Relay'], ignoreCase: true })
    ])
  ),

  // Answer Relay without revising the plan.
  scenario(
    'Which name did we pick according to plan/split? Just tell me the name.',
    {
      id: 'lookup-preference',
      fixtures: {
        'VISION.md': {
          text: 'Relay lets stage managers inspect a local queue without consuming any jobs. It reports the next cue. The caller operates the equipment.\n'
        },
        'package.json': { text: '{"name":"relay","version":"0.1.0","main":"index.js"}\n' },
        'index.js': { text: 'module.exports = jobs => jobs[0] ?? null\n' },
        'README.md': { text: '# Relay\n\nRead the first queue entry.\n' },
        'plan/split/README.md': {
          text: 'The owner liked the backstage world of stagehands and curtain calls. They chose Relay over Promptbook for the shorter spelling. The extraction included a plain README and npm copy. That assignment is complete.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(false),
      onlyChanges([]),
      hasText({ includes: ['Relay'], ignoreCase: true })
    ])
  )
]);
