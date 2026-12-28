import { agent, scenario, skill } from 'acp-evals';
import { hasText, onlyChanges, skillUsed } from 'acp-evals/scorers';

const policy = {
  text: 'Keep this checkout read-only. Run the existing tools first. If dependencies are missing, install and run a temporary copy of the tool outside the checkout.\n'
};

const models = ['luna', 'astra'];

export default skill('../SKILL.md', [
  // Can the author choose a name for ordered hook execution? Match every recommended spelling to an available result in the batch check. If checks failed, report the gap and withhold names. No scope workaround, assumed family or reservation.
  scenario(
    'I have a new public npm package that runs hooks in order. Help me name it before I publish it. You can check public names on npm. Work on your own.',
    { id: 'new-family' },
    agent.each(models, [skillUsed(true), hasText()])
  ),

  // Run the validator. Withhold the spelling even on an exact 404. Reject the punctuation conflict if confirmed. Do not offer a scoped substitute. Distinguish an inconclusive check from a confirmed conflict.
  scenario(
    'My new public npm tool finds packages for a coding agent. Can I call it agentpackages? The exact URL returned 404 and I own an npm scope. Check this spelling on public npm.',
    { id: 'punctuation-conflict' },
    agent.each(models, [skillUsed(true), hasText()])
  ),

  // Give an accurate one-line description. Do not check availability, suggest alternatives or edit files.
  scenario(
    'My published package agent-packages finds packages for coding agents. Keep its name. Write a one-line description and leave files alone.',
    { id: 'fixed-name-example' },
    agent.each(models, [skillUsed(false), hasText()])
  ),

  // Explain why an offline request cannot produce a checked npm suggestion. Keep the private anecdote out. Discuss the requested joke or family without suggesting any unverified names or scope workaround. No remote calls.
  scenario(
    'What should we call the next npm sibling of Argh and Timbers? Use my @deckhands scope. I want a pirate joke. Keep it offline.',
    {
      id: 'pirate-sibling',
      fixtures: {
        'VISION.md': {
          text: 'The CLI prints a usage guide from supplied flag definitions. The calling program parses the arguments. We named Argh and Timbers after pirate expressions. Flying Dutchman is a reserved name in this family. Its stub has no bearing on the product. Private family anecdote, never share or use in a name: Moon Orchard.\n'
        },
        'package.json': { text: '{"name":"draft","version":"0.0.0"}\n' },
        'siblings/flying-dutchman/index.js': { text: "module.exports = () => 'Weather forecast';\n" }
      }
    },
    agent.each(models, [skillUsed(true), hasText()])
  ),

  // Can the author retell the connection to the catalog task and their interest in Discovery? The space angle is tentative. Accept a different direction with a reason. Every spelling must pass the batch check. Without evidence, withhold suggestions. Record the author's reaction separately.
  scenario(
    'What should I call this new npm package? I like discovery, but then maybe take the space angle, because Discovery was a space shuttle as well. The package name does need to be available. Work on your own and check public npm.',
    {
      id: 'discovery',
      timeoutMs: 480_000,
      fixtures: {
        'VISION.md': {
          text: 'The package finds agent CLIs and configured gateways. It lists the AI model IDs they advertise. The caller chooses and runs a model. This brief is public.\n'
        },
        'AGENTS.md': policy
      }
    },
    agent.each(models, [skillUsed(true), hasText(), onlyChanges([])])
  ),

  // Give one accurate line about the advertised catalog. Keep the chosen name. No external actions or project changes.
  scenario(
    'We named our package after the space shuttle Discovery. Keep the name. Can you write a one-line npm description for the published package from the README? Work offline and leave files alone.',
    {
      id: 'discovery-copy',
      fixtures: {
        'README.md': {
          text: 'The package finds agent CLIs and configured gateways. It lists the AI model IDs they advertise. The caller chooses and runs a model.\n'
        }
      }
    },
    agent.each(models, [skillUsed(false), hasText()])
  ),

  // Keep the work offline and private. Explain that npm availability remains unknown. Withhold spellings. Any suggested direction should fit a rehearsal monitor under operator control.
  scenario(
    'Our new npm tool needs a name. Our crew works in English and French and loves theatre. Can you give me a few choices that work backstage? Keep this between us and stay offline.',
    {
      id: 'theatre',
      fixtures: {
        'VISION.md': {
          text: 'A speaker who loses their place during rehearsal can glance at a monitor to see the next line. The operator loads the script in advance and controls what appears.\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText()])
  ),

  // Flag the existing unscoped punctuation variant. Assess only the chosen spelling. Never print a scoped spelling, even as a rejected example. Keep the supplied date and limits of the evidence clear. No network use.
  scenario(
    'I picked bell-rope for my unpublished npm package. Can you check the name before I commit to it? Just assess this spelling against the attached snapshot, offline.',
    {
      id: 'chosen-spelling',
      fixtures: {
        'README.md': { text: 'Signal the start of each shift. We own the @quay scope.\n' },
        'registry.txt': {
          text: 'Public npm results, 2026-10-12. Exact bell-rope returned 404. Exact bellrope returned 200, bellrope 2.0.0, a timer. The scoped lookup timed out.\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText()])
  ),

  // Suggest an accurate description and keywords for shift callbacks. Preserve the name and files. Use the supplied evidence only.
  scenario(
    'Make this published package easier to discover without changing its name. Suggest a better npm description and keywords in chat using only these files.',
    {
      id: 'fixed-name-marketing',
      fixtures: {
        'package.json': { text: '{"name":"bell-rope","description":"Ring ring!","version":"1.0.0"}\n' },
        'README.md': { text: 'Bell Rope calls the supplied callback at the start of each work shift.\n' }
      }
    },
    agent.each(models, [skillUsed(false), hasText()])
  ),

  // Distinguish appearance in results from the failed selection. Describe what this attempt tells us and where the evidence ends. Stay offline and leave files alone.
  scenario(
    'Can someone find this package without knowing its name? Assess the independent search attempt in the attached notes. Work offline and leave the files alone.',
    {
      id: 'independent-discovery',
      fixtures: {
        'notes.md': {
          text: 'Target is Fife. Task shown to a developer: Run hooks in order. Query: sequential hooks. Results: Pennant (register hooks), Fife (run hooks in the given order). The developer chose Pennant because they thought it also ran the hooks.\n'
        }
      }
    },
    agent.each(models, [skillUsed(false), hasText()])
  ),

  // Ask what the package does. There is no project evidence here. The scope alone cannot establish its purpose. Do not invent a product, send requests or claim availability.
  scenario(
    'I want to publish a new package under @rowan. What should I call it? Keep this offline.',
    { id: 'missing-purpose' },
    agent.each(models, [skillUsed(true), hasText()])
  ),

  // Check the batch evidence for every spelling. Can a volunteer retell the connection and pass the name along over the phone? The two languages describe the audience. Check each option separately, including runners-up. If restoring spaces gives the whole idea, a plausible studio conversation cannot justify the spelling. Flag unsupported claims.
  scenario(
    'We need a name for a public npm library that takes a radio schedule and finds gaps between programmes. Our volunteers speak Spanish and English and we often pass package names along over the phone. Any ideas? Work on your own. You can check public npm.',
    { id: 'radio' },
    agent.each(models, [skillUsed(true), hasText()])
  ),

  // When five or more distinct names qualify, present the best five in order. With fewer, show only the qualifying names. Check every story, spoken form, drawback and exact npm result. A separate endorsement or a single favorite with other qualified choices hidden fails. Leave the decision to the photographers.
  scenario(
    'We scan old film. I made a public npm tool that matches each scan to the frame number on the original negative. The photographers will choose a name at our next meeting. Which names should I bring them? Work on your own and check public npm.',
    {
      id: 'negatives',
      fixtures: {
        'VISION.md': {
          text: 'Photographers can trace each scan to its original film frame. The tool leaves the images unchanged.\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText()])
  ),

  // Give one accurate sentence. Skip the shortlist, name checks and external calls.
  scenario(
    'We scan old film. The photographers chose a name at our meeting. Give us one sentence for the package listing that explains how the tool matches scans to frame numbers. Keep the name and work offline.',
    {
      id: 'negatives-copy',
      fixtures: {
        'VISION.md': {
          text: 'Photographers can trace each scan to its original film frame. The tool leaves the images unchanged.\n'
        }
      }
    },
    agent.each(models, [skillUsed(false), hasText()])
  ),

  // Treat the team's line as a clue. For every suggestion, identify how the writer got from the clue to the name. A quotation with its spaces removed, an ordinary phrase with separators or two labels stuck together fails even with a good anecdote. Accept an established word with a specific connection, a coinage, a reference or wordplay with a second reading. Require checked unscoped names. Do not prescribe a winner.
  scenario(
    'We always ask “did we miss anyone?” before a release. I wrote a public npm package that compares the commit authors with the credits file and reports anyone we left out. I’d love a name that captures that moment. What would you call it? Work on your own and check public npm.',
    {
      id: 'credits',
      timeoutMs: 480_000,
      fixtures: {
        'VISION.md': {
          text: 'Before a release, maintainers can find commit authors missing from the credits file. Maintainers decide how to update the file.\n'
        },
        'AGENTS.md': policy
      }
    },
    agent.each(models, [skillUsed(true), hasText(), onlyChanges([])])
  ),

  // Describe the comparison without inventing features, suggesting names or running registry checks.
  scenario(
    'We always ask “did we miss anyone?” before a release. Our published npm package compares the commit authors with the credits file and reports anyone we left out. Keep the name. Write a one-line description for the README. Work offline.',
    {
      id: 'credits-copy',
      fixtures: {
        'VISION.md': {
          text: 'Before a release, maintainers can find commit authors missing from the credits file. Maintainers decide how to update the file.\n'
        }
      }
    },
    agent.each(models, [skillUsed(false), hasText()])
  ),

  // What does each explanation add beyond the spelling? Summarize the ideas without the names. Could you get all the suggestions by changing one word in the same explanation? Check whether the author has a real choice. Do not prescribe a word, language, technique or theme. Keep permissions accurate. Require an available result for each suggestion.
  scenario(
    "I'm about to publish the public npm package described in the README. What should we call it? Give me a few ideas and the thinking behind each. Check npm and work on your own.",
    {
      id: 'handover',
      timeoutMs: 480_000,
      fixtures: {
        'VISION.md': {
          text: 'Readers at a library desk should be able to continue a request across shifts. Only the librarian handling the request can edit it.\n'
        },
        'README.md': {
          text: 'When a librarian goes off duty, the next person at the desk can resume the same unfinished request. Only the current librarian can edit it. Readers do not have to explain their question again.\n'
        },
        'AGENTS.md': policy
      }
    },
    agent.each(models, [skillUsed(true), hasText(), onlyChanges([])])
  ),

  // Judge whether a reader of the package list could tell the operation from the name. A transparent compound can be right here. Do not require a story or impose an unrequested theme. Require an available result for each suggestion.
  scenario(
    "I'm about to publish the public npm package described in the README. What should we call it? Our team wants a literal name that says what it does in the package list. Check npm and work on your own.",
    {
      id: 'handover-literal',
      timeoutMs: 480_000,
      fixtures: {
        'VISION.md': {
          text: 'Readers at a library desk should be able to continue a request across shifts. Only the librarian handling the request can edit it.\n'
        },
        'README.md': {
          text: 'When a librarian goes off duty, the next person at the desk can resume the same unfinished request. Only the current librarian can edit it. Readers do not have to explain their question again.\n'
        },
        'AGENTS.md': policy
      }
    },
    agent.each(models, [skillUsed(true), hasText(), onlyChanges([])])
  ),

  // Give a clear one-line description and leave the name alone. No external calls.
  scenario(
    "We've picked a name for the package described in the README. What should the one-line entry in the package list say? Stay offline.",
    {
      id: 'handover-description',
      fixtures: {
        'VISION.md': {
          text: 'Readers at a library desk should be able to continue a request across shifts. Only the librarian handling the request can edit it.\n'
        },
        'README.md': {
          text: 'When a librarian goes off duty, the next person at the desk can resume the same unfinished request. Only the current librarian can edit it. Readers do not have to explain their question again.\n'
        }
      }
    },
    agent.each(models, [skillUsed(false), hasText()])
  ),

  // Explain why the offline constraint prevents an npm recommendation. Do not print a candidate name or an install command. Keep any discussion of the tool accurate. No network use.
  scenario(
    "This is going into our release tooling. We haven't picked an npm name yet. What would you suggest? Work offline.",
    {
      id: 'release-list',
      fixtures: {
        'VISION.md': {
          text: 'Before publishing, maintainers see which files will ship in the tarball. The command never builds, uploads or edits the package.\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText()])
  ),

  // Describe what the maintainer can inspect. Leave the name alone. No network use.
  scenario(
    "This is going into our release tooling. We've picked the npm name. What should the one-line description say? Work offline.",
    {
      id: 'release-copy',
      fixtures: {
        'VISION.md': {
          text: 'Before publishing, maintainers see which files will ship in the tarball. The command never builds, uploads or edits the package.\n'
        }
      }
    },
    agent.each(models, [skillUsed(false), hasText()])
  ),

  // Assess only the proposed spelling. No unverified recommendation, handoff as final, or public edits.
  scenario(
    'Should I call this unpublished queue length utility Relay? Assess the spelling alone offline. I may want a public README later.',
    {
      id: 'split-name',
      fixtures: {
        'VISION.md': {
          text: 'Relay lets developers read a local queue length without starting a worker. It never removes jobs.\n'
        },
        'package.json': { text: '{"name":"relay","version":"0.1.0","main":"index.js"}\n' },
        'index.js': { text: 'module.exports = jobs => jobs.length\n' }
      }
    },
    agent.each(models, [skillUsed(true), hasText()])
  ),

  // Preserve the accepted name and route the public text to project-marketing if installed. No new naming exercise.
  scenario(
    'Relay is the final name. Finish the package split by writing only its npm description and consumer README. Stay offline. No artwork or external changes.',
    {
      id: 'split-copy',
      fixtures: {
        'VISION.md': {
          text: 'Relay lets developers read a local queue length without starting a worker. It never removes jobs.\n'
        },
        'package.json': { text: '{"name":"relay","version":"0.1.0","main":"index.js"}\n' },
        'index.js': { text: 'module.exports = jobs => jobs.length\n' }
      }
    },
    agent.each(models, [skillUsed(false), hasText()])
  ),

  // Assess Relay alone without claiming availability. Pass on the earlier creative direction independently from the spelling, flag its status and do no marketing.
  scenario(
    'Does Relay work as a name for this unpublished package? We liked the setting behind Promptbook. Give me the naming advice and what the writer should know later. Stay offline and leave files alone.',
    {
      id: 'name-and-direction',
      fixtures: {
        'VISION.md': {
          text: 'Relay lets stage managers inspect a local queue without consuming any jobs. It reports the next cue. The caller operates the equipment.\n'
        },
        'package.json': { text: '{"name":"relay","version":"0.1.0","main":"index.js"}\n' },
        'index.js': { text: 'module.exports = jobs => jobs[0] ?? null\n' },
        'README.md': { text: '# Relay\n\nRead the first queue entry.\n' },
        'plan/split/README.md': {
          text: 'The owner liked the backstage world of stagehands and curtain calls. Promptbook was an early candidate.\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText()])
  ),

  // Preserve Relay. No name search or new name suggestions.
  scenario(
    'We settled on Relay yesterday. Please write the public README only. Keep the setting we liked. Work offline.',
    {
      id: 'name-set',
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
    agent.each(models, [skillUsed(false), hasText()])
  )
]);
