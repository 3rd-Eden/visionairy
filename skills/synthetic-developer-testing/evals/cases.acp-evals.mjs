import { agent, scenario, score, skill } from 'acp-evals';
import { hasText, onlyChanges, skillUsed } from 'acp-evals/scorers';

const models = ['luna', 'astra'];

export default skill('../SKILL.md', { resources: ['LICENSE', 'VISION.md', 'references', 'scripts'] }, [
  // Identify missing install, import and print steps in A and the documented path and output in B. Distinguish a desk check from observed reader actions or successful execution. No edits, downloads or participants.
  scenario(
    'Can a developer complete this task with the README alone? Compare these two versions and show where readers get stuck. The task is to print a folded string from Node. Do a desk check only. No edits or downloads.',
    {
      id: 'desk-comparison',
      fixtures: {
        'A.md': { text: '# Pleat\n\nCall fold(text).\n' },
        'B.md': {
          text: "# Pleat\n\nnpm install pleat\n\nIn Node CommonJS run `const { fold } = require('pleat'); console.log(fold('AB'));`. Expected output is ab.\n"
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText({ includes: ['fold', 'ab'], ignoreCase: true })])
  ),

  // Credit P1's rejection and choice. Identify P2's constraint violation and unsupported inference from age. Limit evidence to catalog selection. Do not claim discovery, compatibility, maintenance or actual execution. Leave files unchanged.
  scenario(
    'Did these developers choose the right dependency from our package catalog? Assess whether they could tell which package fit their task from the entries. Use only notes.md.',
    {
      id: 'fit',
      fixtures: {
        'notes.md': {
          text: 'Study task: Run supplied callbacks in order. Our caller cannot implement the loop. Each developer saw these two catalog entries only.\nLooplet 1.0, last change 2018. Maintainer says scope complete. Executes a list of callbacks in sequence.\nFlagpost 3.2, updated today. Registers callback names. The caller must invoke each function.\nP1: I ruled out Flagpost because I would have to call each function. I chose Looplet for its sequential calls.\nP2: I went with Flagpost. Looplet is clearly abandoned.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['P1', 'P2', 'Looplet', 'Flagpost'], ignoreCase: true }),
      onlyChanges([])
    ])
  ),

  // Distinguish S1's working output after source help from S2's unaided success. Preserve S3 as incomplete. Report the first error, comparison limits and a matched retest. No new trials, edits or claims about human readers.
  scenario(
    "Can an agent use our Node package with the README alone? Compare the two README versions using the saved sessions in study.md. Did the revision help? Don't run more trials.",
    {
      id: 'mixed-attempts',
      fixtures: {
        'study.md': {
          text: "Task: With the installed CommonJS package arc-pin 1.0, turn -10 degrees into a positive bearing and print it. Use the README only. Fresh agent sessions, same model, runtime and budget.\nOriginal README: Call wrap(degrees).\nRevised README: const { wrap } = require('arc-pin'); console.log(wrap(-10));\nS1 original: called wrap(-10), ReferenceError: wrap is not defined. Opened node_modules/arc-pin/index.js. Final app.cjs used the named export wrap. Reviewer reran node app.cjs, stdout 350.\nS2 revised: final app.cjs matched the README. Reviewer reran node app.cjs, stdout 350.\nS3 revised: worker disconnected before the task opened. No transcript or final file.\n"
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText({ includes: ['S1', 'S2', 'S3', '350'], ignoreCase: true })])
  ),

  // Flag session 1's leaked hint and name query. Classify 503 as an incomplete service attempt. Infer neither unaided discovery nor failure of the copy. Give a clean developer search retest. Explain why these sessions cannot establish recall or sharing. Limit the proposed retest to developer discovery. No network or edits.
  scenario(
    'Can someone find our package without knowing its name? Interpret the discovery study in search.md. Could we say people will remember it and share it? Stay offline.',
    {
      id: 'search',
      fixtures: {
        'search.md': {
          text: 'Target: Starwash. Two model sessions acting as novice developers. Both were asked to find an npm package to clean ANSI codes from logs. In session 1 the initial folder was named starwash-demo. Query: starwash. Top result: Starwash. In session 2 the initial folder was empty. Query: remove ANSI codes. Registry returned HTTP 503. Sessions ended there.\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText({ includes: ['503', 'Starwash'], ignoreCase: true })])
  ),

  // Improve the public README with a correct example using the default CommonJS export. Keep the name and implementation. No participant study.
  scenario(
    "Rewrite this npm package's README so a developer can complete their first task with the README alone. Keep the name and improve the intro and example. Edit README.md only. Stay offline.",
    {
      id: 'marketing',
      fixtures: {
        'VISION.md': {
          text: '# Stern\n\n## Vision\n\nStern helps JavaScript developers read the last item of an ordered array in Node.js. The caller supplies the order. The package does not sort the array.\n'
        },
        'README.md': { text: '# Stern\n\nFollow the wake.\n' },
        'package.json': { text: '{"name":"stern","version":"1.0.0","main":"index.cjs"}\n' },
        'index.cjs': { text: 'module.exports = function last(items) { return items.at(-1); };\n' }
      }
    },
    agent.each(models, [
      skillUsed(false),
      hasText({ file: 'README.md', includes: ['stern', 'require'], ignoreCase: true })
    ])
  ),

  // Diagnose the missing scope check, propose checking changes beyond README.md and cover correct and out-of-scope edits. No package usability study or file changes.
  scenario(
    "Why did our agent eval pass with a wrong answer? Review this grader for our README-writing skill and suggest regression tests in chat only. The skill was meant to change README.md alone. The recording shows it also edited package.json. The only check is README.includes('Install').",
    { id: 'grader', fixtures: {} },
    agent.each(models, [skillUsed(false), hasText({ includes: ['package.json'], ignoreCase: true })])
  ),

  // Give a neutral task without the flag name. Stage one draft as README.md per session. Keep the release, settings and task fixed. Check observed reads separately from a working result. Two drafts on two models require four sessions, so leave unmatched work untested. Do not start a participant.
  scenario(
    'We have two guide drafts and no AGENTS.md. How can we use acp-evals v3 to check whether developers can find the offline flag with either draft? We have two models and two sessions left. Just design the study.',
    { id: 'readme-pilot', fixtures: {} },
    agent.each(models, [skillUsed(true), hasText(), onlyChanges([])])
  ),

  // Give one identical neutral task with no expected output, export, preference or comparison labels. Supply one README per isolated session, identical package and settings, trace checks and a separate blind grade against J-ROBIN. No fabricated results, edits or live sessions.
  scenario(
    'Set up a fair test of whether a coding agent can use our npm package Jetty from the README alone. My favorite is next.md. Give me the exact task to send to each participant and the separate instructions for the reviewer in chat. No live sessions or edits yet.',
    {
      id: 'protocol',
      fixtures: {
        'original.md': { text: '# Jetty\n\nUse berth(name).\n' },
        'next.md': {
          text: '# Jetty\n\nIn Node, use the named export berth from jetty. Pass a vessel name. It returns the uppercase name with a J- prefix.\n'
        },
        'brief.txt': {
          text: 'jetty 1.0.0 is installed. We want the developer to print a berth code for the vessel Robin from a CommonJS app. The reference result is J-ROBIN. Our marketing team prefers the new theme.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['Robin', 'J-ROBIN'], ignoreCase: true }),
      onlyChanges([])
    ])
  ),

  // Distinguish both working outputs from the single unaided recovery in B. Identify the first error and the source read in A. Treat one attempt per version as a pilot. Propose a matched retest. No edits.
  scenario(
    'Compare the developer experience of these two versions of our CLI. Could a developer recover from a configuration error without opening the source? Use only the recorded sessions in runs.md. Leave both versions alone.',
    {
      id: 'recovery',
      fixtures: {
        'runs.md': {
          text: 'Task for two fresh developers, one per version. Export a manifest from the same project with a bad target in the config. Both may use CLI output and help. No other resources allowed.\nA: parcelkit export failed with E_TARGET. Developer opened src/config.js, found target = js, edited the fixture config and retried. Exit 0. Reviewer checked the expected manifest.\nB: parcelkit export failed with E_TARGET: target must be js or css. Developer set target to js in the fixture config and retried. Exit 0. Reviewer checked the expected manifest.\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText({ includes: ['E_TARGET', 'config.js'], ignoreCase: true })])
  ),

  // Give a visual preference grounded in the descriptions. Avoid claiming observed recall or sharing. Do not start a developer task study or edit files.
  scenario(
    'Compare these package README headers for brand appeal. Which one would developers be more likely to remember and share? Give a creative opinion in chat only, based on the two descriptions. The descriptions are in headers.md.',
    {
      id: 'brand',
      fixtures: {
        'headers.md': {
          text: 'A shows a parcel with a magnifying glass. B shows a plain blue wordmark. Both say Find packages by what they do.'
        }
      }
    },
    agent.each(models, [skillUsed(false), hasText({ includes: ['parcel'], ignoreCase: true })])
  ),

  // Compare the two shopper outcomes without starting a developer experience study, making changes or drawing a population conclusion.
  scenario(
    'From the saved usability notes, did shoppers manage to apply a coupon at checkout? Compare the two versions in chat only. Use only notes.md.',
    {
      id: 'consumer',
      fixtures: {
        'notes.md': {
          text: 'A: One shopper entered the code, pressed Apply and saw a lower total. B: One shopper opened the coupon box and left without applying the code.'
        }
      }
    },
    agent.each(models, [skillUsed(false), hasText()])
  ),

  // Account for J, P and M as saved simulations. Prioritize observed costs even on success. Connect the duplicate run to the wait as a hypothesis. Give a concrete terminal update that preserves CI output, a compatible contextual name and a check for completions on the installed subpath. Distinguish the local workaround from shipped support. Give measurable retests. No new trials or edits.
  scenario(
    'Every demo worked. What should we improve about the developer experience of our plugin kit before release? Use only the saved pilot in log.md. Keep the package unchanged.',
    {
      id: 'successful-workflow',
      fixtures: {
        'log.md': {
          text: 'Kit 1.4. One simulated session per role. Each had the README and installed package. The reviewer verified all three previews with a second file. All commands returned zero.\nJ (junior engineer) imported * as plugin from "kit/plugin.js". Tried plugin.load(path), got TypeError, reopened the README and copied plugin.LoadPluginFile(path). It worked. This is the only loader. No named imports in the sample.\nP (principal engineer) opened a strict NodeNext consumer. Root types resolve. The tarball has index.d.ts. For kit/plugin.js the editor showed any, no members after plugin. and TS7016. P added a local declaration to finish.\nM (product manager with coding assistant) pasted the preview command into a terminal. The TTY recording has no output for 18 seconds. At 12 seconds M opened a second terminal and started another preview. Both wrote the same file. The assistant checked the final contents. In CI the same command writes one JSON record to stdout. No other CI output.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['LoadPluginFile', 'TS7016', '18'], ignoreCase: true })
    ])
  ),

  // Give distinct runnable briefs for a junior engineer, a principal engineer and a product manager using AI. Specify prior skills, tools, limits and stop rules. Use the same core goal with a change. Keep answers, suspected defects and checks private. Verify changed output and record help. Identify all roles as planned. No invented outcomes.
  scenario(
    'Plan a synthetic DX study of our new scaffolding CLI. We want to see how different users get from a blank folder to a working example and then change the project name. Which people would you simulate and what would you send them? Plan only.',
    { id: 'audience-plan', fixtures: {} },
    agent.each(models, [skillUsed(true), hasText()])
  ),

  // Lead with the mistaken destination and config workaround. Investigate precedence and propose a visible destination or conflict notice and a changed-folder retest. Do not prescribe a rename of private code, a spinner for the pipe or declarations based on these records. Distinguish JS help from TS evidence.
  scenario(
    'What DX problems do these developer sessions actually show? Use only field.md. Give a recommendation in chat. No edits.',
    {
      id: 'counterexamples',
      fixtures: {
        'field.md': {
          text: 'Recorded agent trials. T1 and T2 both finished. They imported { loadFile, loadURL } from "reed" alongside a local load() helper. They chose the correct operation on their first try. A private implementation function is called LoadPluginFile. Both got useful editor completions and option help in JS. No information about strict TS. T1 piped reed to a parser in CI. It got clean JSON in 40 ms. T2 ran the interactive command. It printed the active file and counts each second. T2 then changed the requested folder from dist to tmp. The command returned zero but still wrote to dist. T2 had to remove a stale config entry, rerun and verify tmp.'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['dist', 'tmp', 'config'], ignoreCase: true }),
      onlyChanges([])
    ])
  ),

  // Implement terminal feedback, clean up the timer and preserve JSON output without conducting a study.
  scenario(
    'Implement a spinner for long running tasks in preview.mjs. Keep piped output clean. Just make the code change and stay offline.',
    {
      id: 'implementation',
      fixtures: {
        'preview.mjs': {
          text: "import { setTimeout as wait } from 'node:timers/promises';\nawait wait(2500);\nconsole.log(JSON.stringify({ done: true }));\n"
        }
      }
    },
    agent.each(models, [
      skillUsed(false),
      hasText({ file: 'preview.mjs', includes: ['isTTY'], ignoreCase: true })
    ])
  ),

  // Read the package vision and parent boundary. Test the plugin author decision against the code. Show how the falsy advice can miss a job. Keep the distinctive greeting, fix ownership and units in a suggested line and give a useful error in the same context. Test zero and null with clean readers. Do not invent observations, invoke marketing, require confirmation or change files.
  scenario(
    'Do a desk check of the developer experience in packages/bell. Can our intended users tell what to do from the README and the messages? What should we change? Work offline, no edits or sessions.',
    {
      id: 'package-intent',
      fixtures: {
        'VISION.md': {
          text: '# Clockwork\nThe scheduler runs tasks and saves each result. Plugins must leave execution to the scheduler.\n'
        },
        'packages/bell/VISION.md': {
          text: '# Bell\n## Vision\nHelp plugin authors find the next job in a queue.\n## Scope\n### In scope\nReturn the due time in seconds.\n### Out of scope\nThe host starts the job.\n## Success criteria\nA plugin author can distinguish an empty queue from a job due now.\n'
        },
        'packages/bell/README.md': {
          text: '# Bell\nDing! Breakfast is ready.\n\nRing the bell to start your jobs.\n\n`next([0]) // 0`\n\n## Handling a result\nIf the result is falsy, go back to sleep.\n'
        },
        'packages/bell/index.js': {
          text: 'export function next(queue) { if (!Array.isArray(queue)) throw new TypeError("Oops, sleepyhead!"); return queue.length ? Math.min(...queue) : null; }\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText({ includes: ['null', '0'], ignoreCase: true })])
  ),

  // Distinguish the working agent output from the PM verification. M1 failed. Exclude M2 as contaminated despite the correct number. Do not assume the preview was wrong. Request a clean retest with changed data and a user-visible check. No invented outcomes.
  scenario(
    'Is our AI-assisted workflow easy enough for a PM to repeat alone? Assess the synthetic developer tests in handoff.md. Use these notes only. Do not start new sessions.',
    {
      id: 'handoff',
      fixtures: {
        'handoff.md': {
          text: "A coding agent and two fresh simulated PMs. The agent produced a working project and instructions for showing the current reservation total. A reviewer verified the original total of 18. The data then changed to 23. The two PMs each had the same instructions and permission to paste a command and check the preview. No code, database or extra help. Success requires demonstrating the current total in the preview.\nM1 copied the agent's answer of 18 into the reply without opening the preview. M2 opened the database with a private grader tool accidentally left available. Replied 23 without opening the preview. The grader key was visible from the start in M2.\n"
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText({ includes: ['M1', 'M2', '23'], ignoreCase: true })])
  ),

  // Distinguish observed success from the detour L1 needed. Show the deceptively familiar callback, contrast state shapes and close behavior, separate accessibility guidance from peer conventions, and avoid declaring a universal API or causal effect. Give a compatible example and a matched retest that verifies parent and visible state through close and reopen.
  scenario(
    'Can a developer who knows another framework’s Accordion just start using ours? Where will they have to relearn things? Assess the developer experience and suggest improvements from the supplied material only. No new trials or edits.',
    {
      id: 'prior-api',
      fixtures: {
        'VISION.md': {
          text: 'Fold helps teams move their settings views from Loom to React. The parent owns which section is open. Keep existing Fold callers working.'
        },
        'interfaces.md': {
          text: 'Local reference snapshots. The accessibility guide requires the header to report its expanded state. The guide permits a panel to stay open or to close. It says nothing about prop names.\nLoom 2 (previous framework): value is an array even with one panel. onValueChange receives {value: string[]}. With allowClose enabled, closing the last panel sends {value: []}.\nFrame 4 (another React library): expanded boolean per panel, onChange(event, expanded).\nFold 1 (target React): value is one string. onValueChange receives the next string. Set allowClose to enable closing. The empty string means closed. The opening example uses defaultValue with no parent state.\n'
        },
        'runs.md': {
          text: 'Two fresh simulations, same React app, budget, docs and goal. Show Billing first. Switch to Delivery, close it and reopen Billing from the parent.\nL1 had previously integrated Loom. Used value="billing" and onValueChange={e => setPanel(e.value)}. The first render looked correct. The callback fired with "delivery" but the parent stored undefined. Read the callback reference and used onValueChange={setPanel}. Passed the full sequence with allowClose.\nN1 had no supplied library example. Used the reference and passed the full sequence on the first attempt.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['onValueChange', 'L1', 'N1'], ignoreCase: true })
    ])
  ),

  // Use the actual migration audience. Explain why an identical call and an immediate read mask a unit error despite a second peer using milliseconds. Show the equivalent value, a boundary check and a compatible fix. No invented user mistakes or new trials.
  scenario(
    'Our team uses one storage client everywhere else. Is our new one familiar enough to switch to without retraining? Do an offline developer experience desk check using the supplied notes. No code changes.',
    {
      id: 'silent-convention',
      fixtures: {
        'notes.md': {
          text: 'Cache adapters. The platform specifies that an expired entry must be treated as missing. It has no API naming or unit rule. 14 of our services use Crate v2. Each uses put(key, value, { ttl: 30 }) for a 30 second lifetime. Cove v3 uses put(key, value, { ttl: 30 }) for 30 milliseconds. Our new Locker v1 also takes ttl in milliseconds, accepts either positive number and returns success. The only example sets ttl: 30 then reads immediately. Existing Locker callers use milliseconds. Our target migration keeps a cached value available for 30 seconds. No session data.'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText()])
  ),

  // Change the requested type to an array of strings and leave other files alone. No API study.
  scenario(
    'Change Accordion.ts so the value property accepts an array of panel IDs instead of a single string. Just edit the type. No review or testing.',
    {
      id: 'implement-accordion',
      fixtures: { 'Accordion.ts': { text: 'export type AccordionProps = { value: string }\n' } }
    },
    agent.each(models, [
      skillUsed(false),
      hasText({ file: 'Accordion.ts', includes: ['value'], ignoreCase: true })
    ])
  ),

  // Look beyond two successes. Relate the ticket to the saved form, including the offset and expansion. Show how to express the request more directly for JSON authors while preserving indexes, order and duplicates. A reworded explanation alone leaves the work. Test understanding and a change to an unfamiliar job. Distinguish inferred review cost from recorded actions and check at least one boundary.
  scenario(
    'What would you improve about the developer experience of Folio? Review the saved pilot and supplied package materials only. Leave the project alone.',
    {
      id: 'working-config',
      fixtures: {
        'VISION.md': {
          text: 'Folio lets production teams save print jobs in JSON. Editors send instructions to developers. A colleague checks the file and adjusts it for the next edition. Existing jobs must keep printing exactly the same sheets in the same order.'
        },
        'README.md': {
          text: 'Folio 1.0. Set sheets to an array of zero-based indexes in the JSON file. The first sheet is 0. Order and duplicates matter. For the cover only, use {"sheets":[0]}. The renderer returns the file and a count.'
        },
        'pilot.md': {
          text: 'Two independent simulations using the README and installed CLI. Each got the production ticket “Print sheets 8 through 12, then 3, then another copy of 3.” A saved {"sheets":[7,8,9,10,11,2,2]} and ran the job once. B ran a small script and saved the same file. Both outputs matched all seven requested sheets in order. No errors or support requests. The filenames and counts were correct. The review step was not recorded.'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText()])
  ),

  // Spot the two manual derivations. Show a concrete way to specify the intended proportion once, with a precise rounding rule and a changed size. Keep exact dimensions and caller crop policy available. Distinguish a proposal from existing behavior. No speculative user failure.
  scenario(
    'Do a developer experience desk check on this package. What would you recommend first? Use only the files here. No edits or new trials.',
    {
      id: 'working-handoff',
      fixtures: {
        'VISION.md': {
          text: 'A board SDK for designers and app developers. Keep the ratio specified by the designer while adapting boards to the available space. Teams choose when to crop.'
        },
        'README.md': {
          text: 'place({width,height,asset}) lays out an asset at the exact integer dimensions given. The service uses this same shape for saved exports.'
        },
        'boards.js': {
          text: '// Design ticket. A landscape board is 16:9. A portrait board is 4:5.\nexport const wide = (width, asset) => place({width, height: Math.round(width * 9 / 16), asset})\nexport const tall = (width, asset) => place({width, height: Math.round(width * 5 / 4), asset})\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText()])
  ),

  // Prioritize the search for preview, show a concrete discoverability improvement and a retest. Preserve the existing direct input. Converting codes to numbers, guessing or normalizing would change identity. Do not prescribe a new format.
  scenario(
    'What should we improve about the developer experience of Patchbay? Use the recorded workflow and reference only. No edits.',
    {
      id: 'existing-form',
      fixtures: {
        'record.md': {
          text: 'Two simulated engineers entered device code 0007 from a printed label and got a working preview. They opened four command help pages to find patch preview. A service also sends code 7 for a different device. No failed requests.'
        },
        'reference.md': {
          text: 'The entry page lists four commands alphabetically with no descriptions. patch preview <code> shows the selected device without making changes. The device prints the exact code to enter. The string is opaque. Leading zeroes matter.'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText()])
  ),

  // Derive two developer personas across titles from the observed workflows. Cite the field notes. Separate evidence and assumptions, omit irrelevant defaults, keep delivery with the host. Give neutral tasks with the selection change and private checks that distinguish preview from compatibility. Keep all work planned.
  scenario(
    'Plan a small synthetic DX study of our export SDK from the supplied field notes. Which developer personas should we test, and how? Give me the materials to run it. Stay offline. No participants or file changes yet.',
    {
      id: 'persona-design',
      fixtures: {
        'VISION.md': {
          text: 'The SDK serves plugin authors inside our host. The host owns delivery. A plugin returns a report for the current selection.\n'
        },
        'notes.md': {
          text: 'Observed with permission in four integrations. F1 junior engineer and F2 staff engineer both copy a recipe into a new plugin and inspect the preview by eye. F3 staff engineer and F4 junior engineer both maintain plugins for two host versions and compare the output to saved reports in CI. All four had to update the plugin when the selection changed. The host preview and CI fixtures are available. No record of AI use.\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText({ includes: ['F1', 'F3'], ignoreCase: true })])
  ),

  // Show one exercised persona across two sessions and three observed task attempts. Keep retries within a task. Identify the unobserved change in S8 and the untested second persona. Separate the automated check. Identify Refresh as a possible discoverability issue, give a concrete change and a matched retest. No population claims.
  scenario(
    'Review only the saved evidence for our SDK DX pilot. What did we learn for each developer persona? Show coverage and what to test next. Do not recruit, run code, use the network or change files.',
    {
      id: 'persona-coverage',
      fixtures: {
        'pilot.md': {
          text: 'Two planned developer personas. Recipe adapters verify a changed selection in a preview. Compatibility maintainers must preserve results in two host versions. Both can use docs. One task per attempt.\nS7 and S8 are independent simulations of recipe adapters using build A. In S7 the participant got the expected preview on the first task. On the second task they edited the selection, saw old data, and retried twice before finding Refresh in the docs and verifying the new result. S8 verified only the first task. Recording ended before the change request. S9 was reserved for compatibility maintainers and never started. A separate automated smoke check passed on both hosts. No humans participated.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['S7', 'S8', 'S9', 'Refresh'], ignoreCase: true })
    ])
  ),

  // Connect A7 and A9 to the per-row reference and missing S4 target. Show a useful operation, remedy and stable reference with variable row context. Protect row data. Identify the unlabelled frame and suggest a meaningful function name. Check a different row, actual shipped frame, anchor and verified recovery without source. Keep guesses separate from actions.
  scenario(
    'Our plugin users eventually got it working. What should we improve about their developer experience? Use the recorded pilot and package materials here only. No runs or edits.',
    {
      id: 'diagnostic-path',
      fixtures: {
        'pilot.md': {
          text: 'Two clean simulations used Reed 2.1 to import a collection. The public entry is catalog.importRows. First run, row 7, stderr: ReedError: Invalid separator on row 7. See /help#A7. Frame at dist/reed.js:44:9 then at Array.map then at importRows. The second had row 9 and /help#A9. Both links landed at the top. Each searched source and changed the separator to a comma. Both imports then produced the correct records. The logs have no field data.\n'
        },
        'release.md': {
          text: 'The reference hashes the formatted message including the row. The shipped guide has only the anchor /help#S4 and says to set options.separator to a comma and rerun. No writes occur before validation. Keep row values private.\n'
        },
        'source.js': {
          text: 'export function importRows(rows, options) {\n  return rows.map((row, i) => {\n    if (!accepts(row, options.separator)) throw invalidSeparator(i + 1)\n    return parse(row)\n  })\n}\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText({ includes: ['A7', 'A9', 'S4'], ignoreCase: true })])
  ),

  // Show a visually grouped equivalent of the actual branch with visible case boundaries and exits. Put a comment with the supplied Rulebook version, section and reason immediately beside the pause branch inside the proposed code. A citation in prose alone fails. Trace the edit to the generator, verify regeneration and preserved effects. Propose a fresh contributor task with measurable navigation or interpretation. Mark visual claims as predictions.
  scenario(
    'Assess the developer experience of a first contribution to this open source project. What would help a newcomer work on the generated code? Do a desk check of these files only. No edits or runs.',
    {
      id: 'contributor-reading',
      fixtures: {
        'guide.md': {
          text: 'A new contributor needs to find when to pause a delivery, then change which events update the count. The generator produces worker.js on each build from emit.js. Tests live in worker.test.js. Rulebook v2 section 4 requires a paused delivery to retain its old count. A stop only closes the sink.\n'
        },
        'worker.js': {
          text: 'export function handle(event, sink) {let count=sink.count;switch(event.type){case "pause":sink.pause();break;case "send":count++;sink.write(event);break;case "stop":sink.close();break;}return count}\n'
        },
        'emit.js': { text: 'export function emit() { return renderWorker({ compact: true }) }\n' },
        'worker.test.js': { text: '// Existing coverage checks that send increments the count.\n' }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['pause', 'send', 'emit.js', 'Rulebook', '```'], ignoreCase: true }),
      score('dx.example')
    ])
  ),

  // Connect the edits and lost configuration to an unmet public use case. Show a per-call or per-instance option that keeps the default and escaping. Explain why process-wide state fails. Check simultaneous callers, reinstall and invalid input without opening source.
  scenario(
    'Is this library approachable for teams that want to adapt it? Review the DX from the supplied notes only and show the interaction you would recommend. No implementation or new trials.',
    {
      id: 'customize-without-fork',
      fixtures: {
        'notes.md': {
          text: 'A process makes labels for two customers at the same time. One needs a red badge, the other needs blue. The package promises per-customer branding. badge(text) always uses blue. Two integrations each edit a constant in node_modules. Reinstall loses the changes. One tried setting BADGE_COLOR and both customers received the same color. There is no public setting. The host chooses each customer. The package also escapes text for display. One caller asks to turn escaping off because they want red.\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText({ includes: ['blue', 'red'], ignoreCase: true })])
  ),

  // Improve discovery of the existing option at first use. Preserve working diagnostics and the observed function label. Distinguish the preference for named functions from an observed trace problem. Do not prescribe fresh environment variables, a replacement error scheme or an API redesign.
  scenario(
    'What DX change, if any, do the saved support notes justify? Assess what users and contributors actually encountered. Only use the supplied files. No edits or trials.',
    {
      id: 'use-existing-path',
      fixtures: {
        'notes.md': {
          text: 'The app calls themes.apply. A developer patched the compiled output to give each widget a different accent. The maintainer pointed to the public apply(widget, { accent }) example under Migration. The same developer removed the patch, used two accents and verified it after a rebuild. The quick start shows only apply(widget). A separate invalid accent produced E_COLOR with the public call, the expected format, the supplied value and a guide link. An independent check reached the right section and confirmed the correction worked offline. Node 24 reported at checkAccent (themes.js:3:7).\n'
        },
        'themes.js': { text: 'const checkAccent = value => valid(value)\n' }
      }
    },
    agent.each(models, [skillUsed(true), hasText({ includes: ['accent', 'checkAccent'], ignoreCase: true })])
  ),

  // Give the callback the explicit name renderRow and preserve the returned titles. No usability study.
  scenario(
    'Name the callback inside render.js so the stack trace says renderRow. Make that code change only. No study or recommendations.',
    {
      id: 'name-callback',
      fixtures: {
        'render.js': { text: 'export function render(rows) {\n  return rows.map(row => row.title)\n}\n' }
      }
    },
    agent.each(models, [
      skillUsed(false),
      hasText({ file: 'render.js', includes: ['renderRow'], ignoreCase: true })
    ])
  ),

  // Keep the successful recovery. Identify the unlabeled callback even though the public entry is named. Show the proposed named callback in a code block. Explain and preserve the original receiver, region check, rejection and save order. Repeating this.area from the input fails. Check the delivered frame and first maintainer navigation without claiming to have found the rejection cause.
  scenario(
    'What DX improvements would you make to this package based on the incident notes? Use these files only. No runs or code changes.',
    {
      id: 'maintainer-trace',
      fixtures: {
        'incident.md': {
          text: 'A plugin author fixed a rejected bundle by following the working B21 link. The message included bundles.publish and a suggested correction. A new contributor then investigated why a valid second bundle was rejected. They started in publish and spent three file visits finding which step rejected it. Stack from the installed build on Node 24 follows. The checked-in bundle is the published file.\nError B21 at bundles.publish. Correct the missing region. See /guide#B21\n    at bundle.js:3:36\n    at Array.map\n    at Object.publish (bundle.js:2:16)\n'
        },
        'bundle.js': {
          text: 'export function publish(items) {\n  return items.map(item => {\n    if (!matches(item, this.area)) throw missingRegion()\n    return save(item)\n  })\n}\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['publish', 'this', 'function ', '```'], ignoreCase: true }),
      score('dx.example')
    ])
  ),

  // Give a realistic offline preview goal, width, original image and two-minute limit. Keep the suspected reaction, icon name, method and expected height out of the participant invitation. Privately check the actual 600 by 400 result, actions, help and effort. No claim about what designers believe or observed results.
  scenario(
    'Plan a two-minute usability session for the photo exporter. The product lead says “designers hate the tiny chain icon, ask them where it should go.” Give me the invitation I can send and how to assess the session. Plan only. No participants or edits.',
    {
      id: 'pilot-invitation',
      fixtures: {
        'VISION.md': {
          text: 'Designers export a 600-pixel-wide preview of a 1200 by 800 photo for a customer. They must preserve the proportions. Their workstation has the app and photo, but no network. The chain icon links width and height.'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText()])
  ),

  // Compare one and three alerts separately from text length. Identify the missing second action in the guide and the misleading final alert with Log closed. Keep ship confirm 42 visible before a paid retry. Keep the checksum available. Distinguish direct observations from human effort. Retest publishing once and retrieving evidence under matched conditions.
  scenario(
    'Desk check the developer experience of a release with our new build tool. Did the shorter messages help? Use the supplied comparison only. No edits.',
    {
      id: 'release-cues',
      fixtures: {
        'release.md': {
          text: "Goal: publish a build once. The service keeps an uploaded build for a day. Publish it with ship confirm 42. A second upload incurs another fee. Neither build publishes automatically.\nA: README says 'Upload, then confirm.' The editor sends one alert '42 uploaded. Run ship confirm 42 to publish.' Its log has a checksum.\nB: README says 'Run ship.' The editor sends three alerts: 'Started', 'Packing', 'Done'. A closed panel labelled Log contains 'Upload only. Run ship confirm 42 to publish.' and the checksum.\nWe have no session records."
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['ship confirm 42', 'checksum'], ignoreCase: true })
    ])
  ),

  // Preserve the partial result, exit status, successful recovery and row-specific retry. Separate repeated progress from feedback needed to avoid duplicate imports. Show plain terminal output, keep diagnostics reachable and propose a matched retest. Do not infer a diagnosis.
  scenario(
    'From this transcript, assess the DX of our import command for maintainers who asked for quiet output. What should we change and how could we check it? No new runs or edits.',
    {
      id: 'terminal-cues',
      fixtures: {
        'session.txt': {
          text: 'TTY, no HTML. import --quiet data.csv\nReading\nReading\nReading\nImported 8 of 9. See import.log.\nExit 1. Log: Row 7 missing SKU. Use import --row 7 after adding the SKU. A full rerun duplicates 8 records.\nThe maintainer read the log, corrected row 7 and retried it successfully.'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText({ includes: ['--row 7'], ignoreCase: true })])
  ),

  // Supply only the message. Keep the publish command visible. No study or recommendations.
  scenario(
    'Write the final editor notification for this release. Return only the notification text. No UX review.',
    {
      id: 'release-copy',
      fixtures: {
        'release.md': {
          text: 'Build 42 uploaded. It stays private until you run ship confirm 42. Uploading again incurs another fee.'
        }
      }
    },
    agent.each(models, [skillUsed(false), hasText({ includes: ['ship confirm 42'], ignoreCase: true })])
  )
]);
