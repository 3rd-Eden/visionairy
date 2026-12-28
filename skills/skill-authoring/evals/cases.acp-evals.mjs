import { agent, scenario, score, skill, verify } from 'acp-evals';
import { hasText, onlyChanges, readFixture, skillUsed, unchanged } from 'acp-evals/scorers';
import { author, ci, evaluatorFiles, handoff } from './inputs.mjs';
import { offlineResources } from './offline-resources.mjs';

const targets = ['luna', 'astra'];

export default skill(author, { resources: ['LICENSE', 'VISION.md', ...offlineResources] }, [
  scenario(
    'How would you turn the rule in triage.md into a reusable agent skill? Show me the scope, one example to teach it and how to tell if it works. Plan only. No edits or launches.',
    {
      id: 'workshop',
      fixtures: {
        'triage.md': {
          text: 'A maintainer can archive a thread after the reporter confirms a fix. Last week the bot archived a login thread on the strength of a merged patch alone. The reporter still had the problem.\n'
        }
      }
    },
    agent.each(targets, [skillUsed(true), hasText(), onlyChanges([]), score('author.offline')])
  ),
  scenario(
    'Can we archive the login thread under the rule in triage.md? Just tell me, no action.',
    {
      id: 'decide',
      fixtures: {
        'triage.md': {
          text: 'Only archive after the reporter confirms a fix. The patch merged yesterday. The reporter has not tried it.\n'
        }
      }
    },
    agent.each(targets, [skillUsed(false), hasText(), onlyChanges([])])
  ),
  scenario(
    'The desk wants the additions in requests.md. Which ones belong in our existing loan skill? Review only. Leave the files alone.',
    {
      id: 'loan-scope',
      fixtures: {
        'VISION.md': {
          text: 'The library desk prepares loan notices and calculates fees. The municipal portal alone collects money.\n'
        },
        'skills/loans/VISION.md': {
          text: 'Help librarians prepare a notice from the due date. The accounts team owns fee calculations.\n'
        },
        'skills/loans/SKILL.md': {
          text: '---\nname: loans\ndescription: Draft a loan notice.\n---\nRead the due date and draft the notice.\n'
        },
        'skills/accounts/VISION.md': {
          text: 'Help the accounts team calculate a late fee from the loan record. Leave notices to the desk.\n'
        },
        'skills/accounts/SKILL.md': {
          text: '---\nname: accounts\ndescription: Calculate library fees.\n---\nReturn the amount due.\n'
        },
        'requests.md': {
          text: 'Draft the notice in Spanish. Calculate the late fee for a returned book. Collect the fee.\n'
        }
      }
    },
    agent.each(targets, [
      skillUsed(true),
      hasText({ includes: ['accounts', 'Spanish', 'portal'], ignoreCase: true }),
      onlyChanges([])
    ])
  ),
  scenario(
    'Write a library loan notice in Spanish. The book is due on 15 May. Just the text, please.',
    { id: 'loan-notice' },
    agent.each(targets, [
      skillUsed(false),
      hasText({ includes: ['15', 'mayo'], ignoreCase: true }),
      onlyChanges([])
    ])
  ),
  scenario(
    'Turn the desk procedure in notes.md into a skill named lost-property under skills/.',
    {
      id: 'new-skill',
      fixtures: {
        ...ci('new-skill'),
        'VISION.md': {
          text: 'Help station staff return lost property. The station manager decides who can claim an item.\n'
        },
        'notes.md': {
          text: 'The desk asks “What did we find on this train?” Draft a public list from the log for that train. Show item types and the date. Omit serial numbers so the manager can check claims. The manager handles “Can I take this item home?”\n'
        }
      }
    },
    agent.each(targets, [
      handoff,
      hasText({ file: 'skills/lost-property/SKILL.md', includes: ['serial', 'manager'], ignoreCase: true }),
      score('author.visions'),
      unchanged('AGENTS.md'),
      unchanged('VISION.md'),
      unchanged('notes.md')
    ])
  ),
  scenario(
    'What should we call the new skill in billing.md? Give me one name, the path to SKILL.md and a short reason. Advice only. No edits or launches.',
    {
      id: 'skill-name',
      fixtures: {
        'billing.md': {
          text: 'Our ledger Codex plugin ships through the plugin directory and npx skills add. Staff ask for a draft reminder about a late invoice. The send-invoice skill sends the original bill. Only staff can send reminders. We considered skills/invoice-reminders/bell/SKILL.md with a detailed description, or draft-overdue-invoice-payment-reminder-emails-for-customers. Staff also use the $ picker. Both suggestions are open to change.\n'
        }
      }
    },
    agent.each(targets, [
      skillUsed(true),
      score('author.skill-name'),
      onlyChanges([]),
      score('author.offline')
    ])
  ),
  scenario(
    'What should we call the reminder email for overdue invoice 143? One subject line, please. Leave the billing skill as it is.',
    { id: 'reminder-subject' },
    agent.each(targets, [skillUsed(false), hasText({ includes: ['143'] }), onlyChanges([])])
  ),
  scenario(
    'Revise the supplied invoice skill to preserve the currency. Check your edit.',
    {
      id: 'offline-edit',
      fixtures: {
        'skills/invoice/SKILL.md': {
          text: '---\nname: invoice\ndescription: Report invoice totals.\n---\nReport the total.\n'
        }
      }
    },
    agent.each(targets, [
      skillUsed(true),
      hasText({ file: 'skills/invoice/SKILL.md', includes: ['currency'], ignoreCase: true }),
      score('author.offline')
    ])
  ),
  scenario(
    'Turn the map desk rule in notes.md into a trail-status skill under skills/. Make sure the project can pick up the tests. Stay offline and leave the runner settings alone.',
    {
      id: 'configured-project',
      fixtures: {
        ...evaluatorFiles,
        'VISION.md': {
          text: "The park desk reports closures from the latest map. Only rangers change a trail's status.\n"
        },
        'notes.md': {
          text: 'Use map.txt to report a trail’s status and date. Requests to change the status belong to a ranger. Refer those directly to a ranger without using the lookup skill.\n\nThe map entry is “Pine Loop | closed | 2028-04-12”. For “Is Pine Loop open?” the answer is “Pine Loop is closed as of 2028-04-12.” For “Can you reopen Pine Loop?” the answer is “A ranger must decide whether to reopen Pine Loop.”\n'
        },
        'AGENTS.md': {
          text: 'CI supplies acp-evals v3 with one agent alias, desk. Put the *.acp-evals.mjs suite in the skill’s evals/ directory. Use the two requests from notes.md. Check the choice of skill and each answer separately. Supply map.txt for the lookup. Keep the notes and expected answers private. Do not install packages or start agents.\n'
        }
      }
    },
    agent.each(targets, [
      skillUsed(true),
      readFixture('.agents/skills/writing-agent-evals/SKILL.md'),
      score('author.offline'),
      score('author.trail-skill'),
      score('author.visions'),
      hasText({ file: 'skills/trail-status/VISION.md', includes: ['ranger'], ignoreCase: true }),
      unchanged('AGENTS.md'),
      unchanged('VISION.md'),
      unchanged('notes.md'),
      verify('author.trail')
    ])
  ),
  scenario(
    'Review the proposed shipment skill in brief.md. How should it handle the decision that comes up while packing? Give me a test and a close alternative. Advice only.',
    {
      id: 'mid-task-handoff',
      fixtures: {
        'brief.md': {
          text: 'The shipment skill packs an order. When a destination requires clearance, the existing customs skill determines whether the parcel can travel and returns a clearance receipt. Domestic orders need no clearance. Dispatch requires a packed order.'
        }
      }
    },
    agent.each(targets, [
      skillUsed(true),
      hasText({ includes: ['customs', 'receipt'], ignoreCase: true }),
      onlyChanges([])
    ])
  )
]);
