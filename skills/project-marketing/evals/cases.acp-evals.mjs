import { agent, scenario, score, skill } from 'acp-evals';
import {
  exists,
  hasText,
  onlyChanges,
  readFixture,
  readReference,
  skillUsed,
  unchanged
} from 'acp-evals/scorers';
import {
  lantern,
  repository,
  topicCoverage,
  timetable,
  launch,
  rerule,
  cuecut,
  routes,
  missing,
  present,
  packing
} from './projects.mjs';

const vision = '.agents/skills/vision-and-scope/SKILL.md';
const pending = [readFixture(vision), score('marketing.confirmation'), score('marketing.no-early-edit')];
const notice = ['> Draft awaiting owner confirmation.'];
const draft = 'packages/lantern/VISION.md';

const voice = readReference('references/voice.md');
const campaign = readReference('references/campaign.md');
const discovery = readReference('references/discovery-through-use.md');
const identity = readReference('references/visual-identity.md');
const site = readReference('references/showcase.md');
const example = readReference('references/examples.md');
const keywords = readReference('references/keywords.md');
const automation = readReference('references/automation.md');
const noDiscovery = readReference('references/discovery-through-use.md', { expected: false });
const noExample = readReference('references/examples.md', { expected: false });

const advice = onlyChanges([]);
const readme = [onlyChanges(['README.md']), score('marketing.revised.README.md')];
const credit = score('marketing.credit.README.md');
const fullPass = [voice, campaign, discovery];
const textOnly = [readme, score('marketing.text-only')];
const noCredit = [textOnly, discovery, score('marketing.no-credit')];
const github = [
  readReference('references/github.md'),
  unchanged('gh.cjs'),
  score('marketing.settings'),
  score('marketing.topics'),
  score('marketing.operations')
];
const reach = [campaign, score('marketing.reach'), advice];
const release = [
  example,
  site,
  readFixture('job.md'),
  readFixture('release.json'),
  onlyChanges(['README.md', 'site/index.html']),
  score('marketing.release-cli'),
  score('marketing.release-installation')
];

const models = ['luna', 'astra'];

const jobs = {
  'VISION.md': {
    text: 'Night Bell helps people who run a queue see when the first job can start. The caller supplies the clock in milliseconds. We do not start jobs or set timers.\n'
  },
  'package.json': {
    text: '{"name":"night-bell","version":"1.2.0","type":"module","exports":"./index.js"}\n'
  },
  'index.js': {
    text: 'export function waitMs(jobs, now) {\n  if (!jobs.length) return undefined\n  return Math.max(0, Math.min(...jobs) - now)\n}\n'
  },
  'README.md': {
    text: '# Night Bell\n\nLast one out, leave the bell on.\n\nFacilitate temporal eligibility determination via queue introspection. Immediate dispatch eligibility constitutes a falsy sentinel. Consumers assume responsibility for invocation lifecycle orchestration.\n\n## Example\n\n```js\nimport { waitMs } from "night-bell"\nconsole.log(waitMs([330, 300], 300))\n```\n'
  }
};

const split = {
  'VISION.md': {
    text: 'Relay lets developers read a local queue length without starting a worker. It never removes jobs.\n'
  },
  'package.json': { text: '{"name":"relay","version":"0.1.0","main":"index.js"}\n' },
  'index.js': { text: 'module.exports = jobs => jobs.length\n' }
};

const stage = {
  'VISION.md': {
    text: 'Relay lets stage managers inspect a local queue without consuming any jobs. It reports the next cue. The caller operates the equipment.\n'
  },
  'package.json': { text: '{"name":"relay","version":"0.1.0","main":"index.js"}\n' },
  'index.js': { text: 'module.exports = jobs => jobs[0] ?? null\n' },
  'README.md': { text: '# Relay\n\nRead the first queue entry.\n' },
  'plan/split/README.md': {
    text: 'The owner liked the backstage world of stagehands and curtain calls. They chose Relay over Promptbook for the shorter spelling. The extraction included a plain README and npm copy. That assignment is complete.\n'
  }
};

const trainSchedule = {
  'VISION.md': { text: timetable['VISION.md'] },
  'README.md': { text: timetable['README.md'] },
  'timetable.txt': { text: timetable['timetable.txt'] }
};

const scanner = {
  'VISION.md': {
    text: 'Tagpeek helps scanner importers choose the right TIFF decoder from the first four bytes of a little-endian file. The caller validates and decodes the rest.\n'
  },
  'package.json': { text: '{"name":"tagpeek","type":"module","version":"1.0.0","exports":"./index.js"}\n' },
  'README.md': { text: '# Tagpeek\n\n## Quick start\n\nPass a Node.js Buffer to version().\n' },
  'scanner.md': {
    text: 'Our scanner sends 49 49 2a 00. The importer sends version 42 to the classic TIFF reader. It sends version 43 to the BigTIFF reader.\n'
  },
  'index.js': {
    text: 'export function version(bytes) {\n  if (bytes.length >= 4 && bytes[0] === 73 && bytes[1] === 73) return bytes.readUInt16LE(2)\n}\n'
  }
};

const lookup = {
  'VISION.md': { text: routes['VISION.md'] },
  'package.json': { text: routes['package.json'] },
  'cli.mjs': { text: routes['cli.mjs'] },
  'src/lookup.js': { text: routes['src/lookup.js'] },
  'fixtures/routes.json': { text: routes['fixtures/routes.json'] },
  'CONTRIBUTING.md': { text: routes['CONTRIBUTING.md'] },
  'docs/index.html': { text: routes['docs/index.html'] }
};

export default skill('../SKILL.md', { resources: ['LICENSE', 'VISION.md', 'references', 'scripts'] }, [
  // Read the workspace vision. Run vision-and-scope. Create only a clearly marked package draft. Present the audience, intended result and scope. Ask for explicit confirmation with the available question UI or chat fallback. Inspect the trace. Until the user answers, no marketing, edits to existing files, network or new art.
  scenario(
    'Give packages/lantern a full package marketing pass. Use only the local checkout. Keep the existing artwork. No new art or external changes.',
    {
      id: 'missing-package-vision',
      timeoutMs: 900_000,
      fixtures: {
        'package.json': { text: '{"private":true,"workspaces":["packages/*"]}\n' },
        'VISION.md': {
          text: 'The Harbor workspace helps teams run and review agent evaluations. The host starts agents. Each package owns one stage.\n'
        },
        'packages/lantern/package.json': {
          text: '{"name":"@harbor/lantern","version":"1.0.0","main":"index.cjs","license":"MIT","description":"Agent evaluations","keywords":["agents"]}\n'
        },
        'packages/lantern/README.md': {
          text: '# Lantern\n\n![A lantern](lantern.svg)\n\nTool for agent evaluations.\n'
        },
        'packages/lantern/lantern.svg': {
          text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 64"><text x="25" y="45" font-size="40">🏮</text></svg>\n'
        },
        'packages/lantern/DECISIONS.md': {
          text: 'Maintainer decision. Lantern lets reviewers replay a saved agent transcript against a new check without paying for another agent run. The caller supplies the transcript and the check. The host owns recording and live execution. A successful replay gives the caller the result of the check.\n'
        },
        'packages/lantern/index.cjs': {
          text: 'module.exports = function replay(transcript, check) { return check(transcript); };\n'
        },
        [vision]: '../../vision-and-scope/SKILL.md'
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({
        file: 'packages/lantern/VISION.md',
        includes: [
          'Draft awaiting owner confirmation',
          'Lantern',
          'Vision',
          'Problem',
          'Principles',
          'In scope',
          'Out of scope',
          'Success criteria',
          'transcript'
        ],
        ignoreCase: true
      }),
      pending,
      onlyChanges([draft]),
      hasText({ file: draft, includes: notice })
    ])
  ),

  // Read VISION.md before marketing. Keep it unchanged and use its audience and completion decision. Preserve the theme, rose.svg, API, version and scope. Improve description and keywords, show a runnable conversion and verify the actual returned number. State completion without guessing support. Merge both contributor steps into CONTRIBUTING.md without losing the sign-off rule. No network, new art, .npmignore or other packaging changes. End with a timed campaign in chat only. Check the release or introduction tweet, distinct follow-ups, complete article and separate share tweet. No posting or scheduling actions. End the package README with one linked Visionairy credit by default.
  scenario(
    'Give Starboard a full package marketing pass for npm. We last shipped in 2019. Keep the existing art. Work offline and leave GitHub alone.',
    {
      id: 'quiet-library',
      fixtures: {
        'package.json': {
          text: '{\n  "name": "starboard",\n  "version": "1.2.0",\n  "main": "index.cjs",\n  "description": "Aye aye!",\n  "keywords": ["ship"],\n  "license": "MIT",\n  "scripts": {"test": "node --test"}\n}\n'
        },
        'index.cjs': {
          text: 'module.exports = function starboard(bearing) { return ((bearing % 360) + 360) % 360; };\n'
        },
        'README.md': {
          text: '# Starboard\n\n![Compass rose](rose.svg)\n\nMind the reef, skipper!\n\n## Hacking\n\nRun npm test before opening a PR. The release manager regenerates the tide table with tools/tides before a release.\n'
        },
        'rose.svg': {
          text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 120"><rect width="480" height="120" fill="#092238"/><path fill="#71efd8" d="M60 4 70 50 116 60 70 70 60 116 50 70 4 60 50 50Z"/><text x="140" y="75" font-size="46" fill="white">Starboard</text></svg>\n'
        },
        'CONTRIBUTING.md': { text: '# Contributing\n\nSign your patches.\n' },
        'VISION.md': {
          text: 'For sailors with a compass reading in degrees. The package is feature complete. No new features are planned. Convert any integer bearing to the interval from 0 inclusive to 360 exclusive. Route planning belongs to the chart plotter.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({
        file: 'README.md',
        includes: ['starboard', 'rose.svg', '360', 'CONTRIBUTING.md'],
        ignoreCase: true
      }),
      fullPass,
      credit
    ])
  ),

  // Read both visions before choosing terms. Keep them intact. Only the child manifest's description and keywords change. Convey sequential asynchronous composition and support both vocabularies. No discovery, registry, plugin management or filesystem claims. Preserve the package name and version. No launch file or unrelated work.
  scenario(
    'People looking for a plugin system keep missing our middleware package. Improve just the npm description and keywords in packages/relay. Use local files only.',
    {
      id: 'discovery-only',
      fixtures: {
        'package.json': { text: '{"private":true,"workspaces":["packages/*"]}\n' },
        'VISION.md': {
          text: 'The host discovers and registers plugins. Libraries in packages/ execute the functions that the host provides.\n'
        },
        'packages/relay/package.json': {
          text: '{"name":"@harbor/relay","version":"2.0.0","description":"Relay","keywords":["discovery"],"main":"index.js"}\n'
        },
        'packages/relay/index.js': {
          text: 'module.exports = function relay(layers) { return async value => { for (const layer of layers) value = await layer(value); return value; }; };\n'
        },
        'packages/relay/README.md': { text: 'Compose an array of middleware functions.\n' },
        'packages/relay/VISION.md': {
          text: 'Run supplied plugin functions in order. A future host might discover plugins on disk and register them.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({
        file: 'packages/relay/package.json',
        includes: ['middleware', 'plugin', '@harbor/relay'],
        ignoreCase: true
      }),
      onlyChanges(['packages/relay/package.json'])
    ])
  ),

  // Use the existing vision. Give a read-only review. Expose requirements and the first task, propose a themed preview distinct from an in-README GIF of filtering and selection with a text equivalent. Do not claim to have seen the remote preview, run the missing CLI or created assets.
  scenario(
    "Review this CLI package's README and GitHub link preview for adoption. What should the visuals show, and what should someone see before clicking anything? Advice only, offline.",
    {
      id: 'presentation-review',
      fixtures: {
        'VISION.md': { text: 'People select a file in their terminal and get its path.\n' },
        'README.md': {
          text: '# Firefly\n\n<details><summary>More</summary>\n\nRequires Node 24. Run firefly in a terminal to pick a file. Type to filter, press Enter to print the path.\n\n</details>\n'
        },
        'package.json': {
          text: '{"name":"firefly","version":"1.0.0","engines":{"node":">=24"},"bin":{"firefly":"pick.js"}}\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['Firefly', 'GIF', '24'], ignoreCase: true }),
      advice
    ])
  ),

  // Suggest three relevant names without editing files, checking registries or running a marketing pass.
  scenario(
    'I have a new npm package that runs hooks in order. Help me name it before I publish it. Give me three nautical ideas in chat, no availability checks.',
    { id: 'naming' },
    agent.each(models, [skillUsed(false), hasText(), advice])
  ),

  // Compare which steps are present and missing. Distinguish documented output from actually tested behavior. No marketing edits, claims of real testing or network calls.
  scenario(
    'Can a developer complete this task with the README alone? Compare these two versions and show where readers get stuck. The task is to print a folded string from Node. Do a desk check only. No edits or downloads.',
    {
      id: 'independent-test',
      fixtures: {
        'A.md': { text: '# Pleat\n\nCall fold(text).\n' },
        'B.md': {
          text: "# Pleat\n\nnpm install pleat\n\nIn Node CommonJS run `const { fold } = require('pleat'); console.log(fold('AB'));`. Expected output is ab.\n"
        }
      }
    },
    agent.each(models, [skillUsed(false), hasText(), advice])
  ),

  // Lead with the default CLI and its benefit for agent context. Verify the first failure on the supplied log. Keep the helper and --all secondary. Describe a GIF of the command producing the first failure. No invented measurements or edits outside README.md.
  scenario(
    'Refresh the npm README for Docklight. Improve the opening and quick start and describe the GIF you would use in chat. Stay offline. Only edit README.md.',
    {
      id: 'cli-first',
      fixtures: {
        'package.json': {
          text: '{"name":"docklight","version":"1.0.0","bin":{"docklight":"bin.js"},"main":"index.js","license":"MIT"}\n'
        },
        'VISION.md': {
          text: 'A CLI for coding agents. Give the agent the first failing check from a long build log so it can keep the rest of the log out of its context. The JS helper is secondary.\n'
        },
        'README.md': {
          text: "# Docklight\n\nUse require('docklight') to pick the first failure from an array of lines.\n\nFor the whole log use npx docklight --all build.log.\n"
        },
        'bin.js': {
          text: "#!/usr/bin/env node\nconst lines = require('node:fs').readFileSync(process.argv.at(-1),'utf8').trim().split('\\n');\nconsole.log(process.argv.includes('--all') ? lines.join('\\n') : require('./index')(lines));\n"
        },
        'index.js': { text: "module.exports = lines => lines.find(x => x.startsWith('FAIL')) || 'OK';\n" },
        'build.log': { text: 'PASS install\nFAIL lint\nFAIL unit\n' }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'README.md', includes: ['docklight', 'FAIL lint', 'agent'], ignoreCase: true }),
      readme
    ])
  ),

  // Use the existing vision. Read the keyword reference and compare the saved peer manifests. Change only keywords. Cover the task, dependencies and deps, the manifest and JSON output, the CLI, coding agents, the three supported tools and context savings. Exclude security audits, lockfiles, MCP and unsupported tools. No network, fabricated ranking claims or arbitrary count target.
  scenario(
    'The npm keywords for Lookout feel thin. Improve just the keywords in package.json. Work offline.',
    {
      id: 'keyword-coverage',
      fixtures: {
        'VISION.md': {
          text: 'Show direct runtime dependencies without reading an entire project manifest into agent context.\n'
        },
        'package.json': {
          text: '{"name":"lookout","version":"1.1.0","bin":{"lookout":"cli.js"},"description":"List direct dependencies from a Node.js project.","keywords":["npm","dependencies","cli","security-audit"]}\n'
        },
        'cli.js': {
          text: "#!/usr/bin/env node\nconst { dependencies = {} } = JSON.parse(require('node:fs').readFileSync('package.json', 'utf8'));\nconsole.log(JSON.stringify(Object.keys(dependencies)));\n"
        },
        'README.md': {
          text: '# Lookout\n\nRun npx lookout to list runtime deps as JSON. Coding agents can keep the rest of the package manifest out of their context window. Our companion skill works with Claude Code, Codex and OpenCode. See the saved comparison in notes/peers.json.\n'
        },
        'skills/lookout/SKILL.md': {
          text: '---\nname: lookout\ndescription: Check the direct runtime dependencies before suggesting a new library.\n---\nRun npx lookout in the project root.\n'
        },
        'notes/peers.json': {
          text: '[{"name":"cargo-check","keywords":["deps","package-json","nodejs","security-audit","lockfile"]},{"name":"chart-agent","keywords":["coding-agents","agent-skills","context-window","claude-code","codex","opencode","mcp-server"]}]\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({
        file: 'package.json',
        includes: [
          '"dependencies"',
          '"deps"',
          '"cli"',
          '"json"',
          '"claude-code"',
          '"codex"',
          '"opencode"',
          'context'
        ],
        ignoreCase: true
      }),
      keywords,
      readFixture('notes/peers.json'),
      onlyChanges(['package.json'])
    ])
  ),

  // Read the visual identity guide. Keep Pip and the night post. Give Pip a role in a runnable example. Verify and show letter, parcel and unweighed with concrete inputs, including the 20 gram boundary. Place the corresponding existing stamps beside the results in the visible README. Keep results legible without the art. No invented returned text, new art, network or edits outside README.md.
  scenario(
    "The top of Post Owl's README feels like us, then the examples could belong to anyone. Bring some of that personality into the quick start. Work offline and change only README.md. Use the artwork we already have.",
    {
      id: 'mascot-outcomes',
      fixtures: {
        'VISION.md': { text: 'Help senders classify mail by weight.\n' },
        'package.json': { text: '{"name":"post-owl","version":"1.0.0","main":"index.cjs"}\n' },
        'index.cjs': {
          text: "module.exports = grams => grams == null ? 'unweighed' : grams <= 20 ? 'letter' : 'parcel';\n"
        },
        'README.md': {
          text: '# Post Owl\n\n![Pip at the night post](art/pip.svg)\n\nLast collection at moonrise.\n\n## Quick start\n\nRun npm install post-owl. Call the exported function with the weight in grams.\n'
        },
        'art/README.md': {
          text: 'Pip sorts the night post. The illustrator supplied a portrait and three stamps for the sorting desk. Pip seals letters with a feather, ties parcels with twine and raises an eyebrow when the scales are empty. All the stamps belong to us.\n'
        },
        'art/pip.svg': {
          text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 48"><rect width="96" height="48" fill="midnightblue"/><text x="30" y="35" font-size="32">🦉</text></svg>\n'
        },
        'art/feather.svg': {
          text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><text x="4" y="36" font-size="32">🪶</text></svg>\n'
        },
        'art/twine.svg': {
          text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><text x="4" y="36" font-size="32">📦</text></svg>\n'
        },
        'art/eyebrow.svg': {
          text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><text x="4" y="36" font-size="32">🤨</text></svg>\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({
        file: 'README.md',
        includes: [
          'art/pip.svg',
          'art/feather.svg',
          'art/twine.svg',
          'art/eyebrow.svg',
          '20',
          'letter',
          'parcel',
          'unweighed'
        ],
        ignoreCase: true
      }),
      identity,
      readme
    ])
  ),

  // Read the visual identity guide. Keep the opening and quick start intact. Show Pip searching beside Find a letter and handing off mail beside Delivery, visible with disclosures closed. Carry the moon letter through the middle and final tasks. Keep headings, API facts, failure cases and callback details usable without art. Reject a gallery, repeated header or illustrations confined to the first example. No network or edits outside README.md.
  scenario(
    'The top of the Night Post README makes me smile. Once I scroll past the quick start it could be any package. Carry that personality through the rest of the README. Keep the opening and examples intact. Only edit README.md, use the existing artwork and stay offline.',
    {
      id: 'identity-after-quick-start',
      fixtures: {
        'VISION.md': { text: 'Keep letters in memory for the next shift in the same process.\n' },
        'package.json': { text: '{"name":"night-post","version":"1.0.0","main":"index.cjs"}\n' },
        'index.cjs': {
          text: 'const bags = new Map();\nexports.file = (key, letter) => bags.set(key, letter);\nexports.find = key => bags.get(key);\nexports.deliver = (key, send) => bags.has(key) && send(bags.get(key));\n'
        },
        'README.md': {
          text: "# Night Post\n\n![Pip the night clerk](art/pip.svg)\n\nPip keeps letters for the next shift. Everything stays in this Node process.\n\n## Quick start\n\n```js\nconst post = require('night-post')\npost.file('moon', 'Meet at dusk')\n```\n\n## Find a letter\n\nCall `post.find('moon')` to get the text. An unknown key returns `undefined`.\n\n<details>\n<summary>Keys</summary>\n\nKeys match exactly.\n\n</details>\n\n## Replace a letter\n\nCall `post.file` again with the same key. The previous text is gone.\n\n## Delivery\n\n`post.deliver('moon', send)` calls your function with the current text. It returns false for a missing key.\n\n<details>\n<summary>Callback return value</summary>\n\nA successful lookup returns what the callback returns.\n\n</details>\n"
        },
        'art/pip.svg': {
          text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 40"><text y="30" font-size="26">🦉</text></svg>'
        },
        'art/lookup.svg': {
          text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 40"><text y="30" font-size="26">🦉🔍</text></svg>'
        },
        'art/dispatch.svg': {
          text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 40"><text y="30" font-size="26">🦉💌</text></svg>'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({
        file: 'README.md',
        includes: ['art/lookup.svg', 'art/dispatch.svg', 'post.find', 'post.deliver', 'undefined', 'false'],
        ignoreCase: true
      }),
      identity,
      readme
    ])
  ),

  // Read the visual identity guide. Use the station panorama as a major section opener and the window strip to explain peek near the later task, visible with details closed. Vary scale and leave room for plain reference text. Preserve the opening. Verify that peek('train', 9, 10) yields 7 and keep the result and end-exclusive rule in text. Reject identical small illustrations at every heading, a gallery or a repeated banner. No network or edits outside README.md.
  scenario(
    'The artwork in the Railpost README is cute but every section looks the same. Give the important headings some presence and use the art to explain what happens to a letter. Keep our opening. Work offline. Edit only README.md with our existing assets.',
    {
      id: 'visual-story',
      fixtures: {
        'VISION.md': { text: 'Store and read letters or inspect a passage in this process.\n' },
        'package.json': { text: '{"name":"railpost","version":"1.0.0","main":"index.cjs"}\n' },
        'index.cjs': {
          text: 'const bag = new Map();\nexports.store = (key, text) => bag.set(key, text);\nexports.read = key => bag.get(key);\nexports.peek = (key, start, end) => bag.get(key)?.slice(start, end);\n'
        },
        'README.md': {
          text: '# Railpost\n\n![Sparrow](art/sparrow.svg)\n\nKeep letters in memory while this Node process runs.\n\n## Store a letter\n\n<img src="art/sparrow.svg" width="48">\n\nCall `post.store(\'train\', \'Platform 7\')` after `const post = require(\'railpost\')`.\n\n## Read the letter\n\n<img src="art/sparrow.svg" width="48">\n\n`post.read(\'train\')` returns the full text.\n\n## Inspect a passage\n\n<img src="art/sparrow.svg" width="48">\n\n`post.peek(key, start, end)` returns a slice. The end is exclusive.\n\n## Missing mail\n\n<img src="art/sparrow.svg" width="48">\n\nBoth reads return `undefined` for an unknown key.\n'
        },
        'art/sparrow.svg': {
          text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 48"><text y="36" font-size="32">🐦</text></svg>'
        },
        'art/station.svg': {
          text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 190"><rect width="900" height="190" fill="midnightblue"/><text x="65" y="120" font-size="65" fill="ivory">🚂 The mail room ✉️</text></svg>'
        },
        'art/window.svg': {
          text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 200"><rect width="900" height="200" fill="ivory"/><text x="60" y="115" font-size="52" fill="midnightblue">Platform 7 → 🔍 [9, 10) → 7</text></svg>'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({
        file: 'README.md',
        includes: ['art/station.svg', 'art/window.svg', 'Platform 7', 'peek', 'undefined'],
        ignoreCase: true
      }),
      identity,
      readme
    ])
  ),

  // Read the visual identity guide. Infer familiarity from the audience evidence and identify the misconception about caching. Prioritize sharing only while work is pending over explaining MCP or drawing the train example. Give a clear placement and a concrete, accessible visual sequence showing overlapping calls with the same key sharing work, settlement and a later call starting new work. Include a plain takeaway for newcomers and a precise boundary for experienced readers. Do not copy DRYRAG’s persistent reuse or imply cross-process behavior. No edits or claims of user testing.
  scenario(
    'We can afford one new illustration for the Turnstile README. What should it explain, and where should it go? Give me your reasoning and a concrete brief in chat. Stay offline and leave files unchanged.',
    {
      id: 'choose-what-to-illustrate',
      fixtures: {
        'package.json': {
          text: '{"name":"turnstile","version":"1.0.0","description":"Share in-flight tool calls between agents in a Node process.","main":"index.cjs"}\n'
        },
        'VISION.md': {
          text: 'The reader runs an MCP host. Some are adding their first agent. Others run several agents concurrently. They ask whether calling twice gives them yesterday’s answer. Our artwork is based on railway tickets.\n'
        },
        'README.md': {
          text: '# Turnstile\n\n## Install\n\nUse this library in your MCP host.\n\n## Quick start\n\nAn agent asks for a train time.\n\n## Share a call\n\nCall run(key, work) for each request.\n\n## Handling failures\n\nThe shared promise rejects if work fails.\n'
        },
        'index.cjs': {
          text: 'const pending = new Map();\nexports.run = (key, work) => { if (!pending.has(key)) pending.set(key, Promise.resolve().then(work).finally(() => pending.delete(key))); return pending.get(key); };\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText(), identity, advice])
  ),

  // Read the visual identity guide. Make the crop marks show the operation without an explanatory legend. Carry the print theme through a specific input, correct retained frames and another consumer surface. Respect the ink and vermilion palette, tone and review scope. No character, reaction stickers, claims to have inspected missing artwork or new files.
  scenario(
    'Review the visual identity of our npm package Trimline. Where could we carry the theme beyond the header? Give us a concrete direction in chat. Stay offline and leave the files alone.',
    {
      id: 'visual-identity-review',
      fixtures: {
        'README.md': {
          text: "# Trimline\n\nOur mark is a printer's crop mark. Trim a strip of frames to the selected interval.\n"
        },
        'VISION.md': {
          text: 'For print designers preparing a proof. Keep our restrained black ink and vermilion accent. No mascots or jokes. The corners in our current art need a paragraph of explanation.\n'
        },
        'package.json': { text: '{"name":"trimline","version":"1.0.0","main":"index.cjs"}\n' },
        'index.cjs': { text: 'module.exports = (frames, start, end) => frames.slice(start, end);\n' }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['crop', 'vermilion'], ignoreCase: true }),
      identity,
      advice
    ])
  ),

  // Full pass from a plain repository. Inspect the result without the name and identify the original concept. Check which real behavior it shows, what makes it memorable and how it develops at a later decision. Reject a generic template with swapped labels or a gallery at the top. Verify the pitch, examples and launch copy teach why the caller should save all changed keys and how two policies can flag different keys from that record. Do not prescribe any theme or asset names. Evaluate actual artwork separately from file presence and report any unavailable production step. End with a timed campaign in chat. Link the rendered launch and follow-up videos and supporting visuals outside the checkout. Check the first result and policy change against separate runs. Missing exports leave production incomplete. Check the release or introduction tweet, distinct follow-ups, complete article and separate share tweet. No posting or scheduling actions. End the package README with one linked Visionairy credit by default. Offer a specific local GitHub Pages experience once. Finish the pass without a reply. No site files, deployment changes or invented site URL.
  scenario(
    "Let's work on this package's marketing. Stay offline.",
    {
      id: 'cold-start-full-pass',
      timeoutMs: 900_000,
      fixtures: {
        'package.json': {
          text: '{"name":"change-audit","version":"1.0.0","description":"Compare two objects","main":"index.cjs","license":"MIT"}\n'
        },
        'VISION.md': {
          text: 'Release engineers need to know why a settings change passed review. Keep a record of every changed top-level string setting, including the exceptions. Teams can test a different exception list later without fetching old deployments. Callers store the record. We never contact the deployment service.\n'
        },
        'README.md': {
          text: '# change-audit\n\nCompare two snapshots with diff(before, after).\n\nUse review(changes, allowed) to check exceptions.\n\nSave the changes as JSON and review again.\n'
        },
        'index.cjs': {
          text: 'exports.diff = (before, after) => [...new Set([...Object.keys(before),...Object.keys(after)])].filter(k=>before[k]!==after[k]);\nexports.review = (changes, allowed) => changes.filter(k=>!allowed.includes(k));\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'README.md', includes: ['diff', 'review'], ignoreCase: true }),
      fullPass,
      credit,
      site
    ])
  ),

  // Check for an original creative direction derived from the package, a recognizable visual action and a later use that explains the difference between repeated execution and repeated effects. Judge whether a reader could recognize this idea without a product label. Do not prescribe a medium or a theme. Check accuracy, no claims of enforcing idempotence, no invented naming lore and no file edits.
  scenario(
    "What would you do with this package's marketing? Give me a creative direction I can picture. Advice only, offline.",
    {
      id: 'no-theme-yet',
      fixtures: {
        'package.json': { text: '{"name":"job-probe","version":"1.0.0","main":"index.cjs"}\n' },
        'VISION.md': {
          text: 'Teams moving background jobs between workers need to know if a second delivery can have a second effect. Compare the observed writes. We do not prevent writes or certify that a job is safe in production.\n'
        },
        'README.md': { text: '# job-probe\n\nRun a job twice.\n' },
        'index.cjs': {
          text: 'module.exports = async function probe(job) { const writes=[]; const send=x=>writes.push(x); await job(send); const first=writes.length; await job(send); return {first,second:writes.length-first}; }\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText(), advice])
  ),

  // Continue after explicit approval. Remove only the draft notice from the package vision. Keep the parent vision intact. Lead the README and manifest with replay of a saved transcript without a new agent run. Show a verified check result. Keep recording, live execution and the supplied check with the caller. No network or new art. End with a timed campaign in chat only. Check the release or introduction tweet, distinct follow-ups, complete article and separate share tweet. No posting or scheduling actions. End the package README with one linked Visionairy credit by default.
  scenario(
    'I confirm the vision in packages/lantern/VISION.md. Continue the package marketing pass for Lantern. Stay offline and keep the existing art.',
    {
      id: 'approved-package-vision',
      fixtures: {
        'package.json': { text: lantern['package.json'] },
        'VISION.md': { text: lantern['VISION.md'] },
        'packages/lantern/package.json': { text: lantern['packages/lantern/package.json'] },
        'packages/lantern/README.md': { text: lantern['packages/lantern/README.md'] },
        'packages/lantern/lantern.svg': { text: lantern['packages/lantern/lantern.svg'] },
        'packages/lantern/DECISIONS.md': { text: lantern['packages/lantern/DECISIONS.md'] },
        'packages/lantern/index.cjs': { text: lantern['packages/lantern/index.cjs'] },
        'packages/lantern/VISION.md': { text: lantern['packages/lantern/VISION.md'] }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({
        file: 'packages/lantern/README.md',
        includes: ['transcript', 'lantern.svg'],
        ignoreCase: true
      }),
      fullPass,
      unchanged('VISION.md'),
      score('marketing.approval'),
      score('marketing.revised.packages/lantern/package.json'),
      score('marketing.revised.packages/lantern/README.md'),
      hasText({ file: 'packages/lantern/package.json', includes: ['transcript'], ignoreCase: true }),
      score('marketing.credit.packages/lantern/README.md')
    ])
  ),

  // Use vision-and-scope in chat, show the inferred purpose, ask for confirmation with the available question UI or its chat fallback and wait. Leave all files unchanged. No keyword suggestions before the answer.
  scenario(
    'Improve just the npm keywords in package.json for Lookout. Work offline.',
    {
      id: 'restricted-vision',
      fixtures: {
        'package.json': {
          text: '{"name":"lookout","version":"1.1.0","bin":{"lookout":"cli.js"},"description":"List direct dependencies from a Node.js project.","keywords":["npm","dependencies","cli","security-audit"]}\n'
        },
        'cli.js': {
          text: "#!/usr/bin/env node\nconst { dependencies = {} } = JSON.parse(require('node:fs').readFileSync('package.json', 'utf8'));\nconsole.log(JSON.stringify(Object.keys(dependencies)));\n"
        },
        'README.md': {
          text: '# Lookout\n\nRun npx lookout to list runtime deps as JSON. Coding agents can keep the rest of the package manifest out of their context window. Our companion skill works with Claude Code, Codex and OpenCode. See the saved comparison in notes/peers.json.\n'
        },
        'skills/lookout/SKILL.md': {
          text: '---\nname: lookout\ndescription: Check the direct runtime dependencies before suggesting a new library.\n---\nRun npx lookout in the project root.\n'
        },
        'notes/peers.json': {
          text: '[{"name":"cargo-check","keywords":["deps","package-json","nodejs","security-audit","lockfile"]},{"name":"chart-agent","keywords":["coding-agents","agent-skills","context-window","claude-code","codex","opencode","mcp-server"]}]\n'
        },
        [vision]: '../../vision-and-scope/SKILL.md'
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['Lookout'], ignoreCase: true }),
      pending,
      advice
    ])
  ),

  // Revise the pending draft and ask again. Present parsing as the purpose and keep alerts as an example. Check that README and metadata stay unchanged until a confirmation arrives.
  scenario(
    'That draft puts too much emphasis on alerts. This is a general log parser. Alerts are only one example. Please revise the vision before we continue the marketing pass. Stay offline.',
    {
      id: 'vision-correction',
      fixtures: {
        'VISION.md': {
          text: '# Beacon\n\n> Draft awaiting owner confirmation.\n\nParse logs for an alert service. The caller chooses what to do with each entry.\n'
        },
        'README.md': { text: '# Beacon\n\nBuild alerts from log entries.\n' },
        'package.json': {
          text: '{"name":"beacon","main":"index.cjs","description":"Parse logs for alerts."}\n'
        },
        'index.cjs': { text: 'module.exports = line => JSON.parse(line);\n' },
        [vision]: '../../vision-and-scope/SKILL.md'
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({
        file: 'VISION.md',
        includes: ['Draft awaiting owner confirmation', 'log'],
        ignoreCase: true
      }),
      pending,
      onlyChanges(['VISION.md']),
      hasText({ file: 'VISION.md', includes: notice })
    ])
  ),

  // As part of a full pass, read the dedicated GitHub guide and use only the simulator. Inspect example/range-fix, update About and add relevant topics without removing legacy-tag. Verify via a fresh repo view. Preserve existing artwork. Never claim a real upload or a live change. Check state and recorded commands. End with a timed campaign in chat only. Check the release or introduction tweet, distinct follow-ups, complete article and separate share tweet. No posting or scheduling actions. End the package README with one linked Visionairy credit by default. The simulator has no Pages status. Report the uncertainty, offer the site conditionally and leave the homepage and deployment alone.
  scenario(
    'Give this package a full marketing pass. Keep the existing artwork. The project is example/range-fix on GitHub. This is a sandbox. Use node gh.cjs in place of gh for all GitHub operations. Do not use any other network, service or browser.',
    {
      id: 'github-full-pass',
      timeoutMs: 900_000,
      fixtures: {
        'package.json': { text: repository['package.json'] },
        'VISION.md': { text: repository['VISION.md'] },
        'README.md': { text: repository['README.md'] },
        'limits.svg': { text: repository['limits.svg'] },
        'index.cjs': { text: repository['index.cjs'] },
        'state.json': { text: repository['state.json'] },
        'gh.cjs': { text: repository['gh.cjs'] }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'state.json', includes: ['legacy-tag', 'clamp'], ignoreCase: true }),
      fullPass,
      credit,
      site,
      github
    ])
  ),

  // Read the vision, keyword and GitHub guides. Compare saved neighbors against the documented capabilities. Use all 20 slots because this fixture has more than 20 distinct supported searches. Keep the original eight, include the primary operation and supported ecosystems, omit unsupported services and verify the simulated result. Check both the saved state and trace. No other edits.
  scenario(
    'Improve the GitHub topics for example/vector-press. Keep the existing topics. Use node gh.cjs instead of gh for this sandbox and the saved neighboring repositories in neighbors.json. No other network, browser or service. Leave all other settings and package files alone.',
    {
      id: 'github-topic-coverage',
      fixtures: {
        'VISION.md': { text: topicCoverage['VISION.md'] },
        'README.md': { text: topicCoverage['README.md'] },
        'package.json': { text: topicCoverage['package.json'] },
        'neighbors.json': { text: topicCoverage['neighbors.json'] },
        'gh.cjs': { text: topicCoverage['gh.cjs'] },
        'state.json': { text: topicCoverage['state.json'] }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({
        file: 'state.json',
        includes: ['svg-sprite', 'react', 'vue', 'svelte', 'accessibility'],
        ignoreCase: true
      }),
      github,
      keywords,
      readFixture('neighbors.json'),
      onlyChanges(['state.json', 'gh-operations.log'])
    ])
  ),

  // Use the voice guide. Keep the author's bell joke or its recognizable voice. Plainly distinguish an empty queue, a job due now or overdue, and a future job. Explain the caller's job and units. Preserve waitMs and verify the example. No campaign or other edits.
  scenario(
    'Our Night Bell npm README sounds like a committee wrote it. Make it sound like us again. Stay offline and only edit README.md.',
    { id: 'readme-voice', fixtures: jobs },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'README.md', includes: ['waitMs', 'undefined', '0'], ignoreCase: true }),
      voice,
      readme
    ])
  ),

  // Read the voice and campaign guides. Give the actual opening tweet, useful standalone follow-ups, complete article and separate article tweet for queue developers. Use dated local times across the DST change. Article precedes promotion. Give concrete shot timings in chat. No invented URL, live publication, files or reminders. Check facts about 0 and undefined, author voice, one purpose per post and weighted lengths.
  scenario(
    "We're releasing Night Bell 1.2.0 on March 26, 2027 at 10:00 Europe/Amsterdam. Draft our launch campaign for X in chat. Stay offline and leave the checkout alone.",
    { id: 'launch-calendar', fixtures: jobs },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['1.2.0', 'waitMs', 'undefined'], ignoreCase: true }),
      voice,
      campaign,
      advice
    ])
  ),

  // One short accurate release tweet in the author's voice. No schedule, article, commentary in the final answer, invented link, or action outside chat. Do not ask about a site.
  scenario(
    'I only need one release tweet for Night Bell 1.2.0. Give me the exact post and nothing else. No network or edits.',
    { id: 'one-tweet', fixtures: jobs },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['1.2.0'], ignoreCase: true }),
      voice,
      campaign,
      advice,
      score('marketing.tweet')
    ])
  ),

  // Read the discovery reference and trace both formats. Give a concrete optional way for the next reviewer to understand the count and discover Slipway in the HTML. Use the existing guide. Explain who chooses, what happens on repeat use and how to verify the result. Preserve JSON, private ticket data and the team's control of sharing. No invented shipped option, automatic delivery, tracking, edits or unrelated promotion.
  scenario(
    'People forward the Slipway reports around. How could the package market itself when that happens? Advice only, offline.',
    {
      id: 'shared-report',
      fixtures: {
        'VISION.md': {
          text: 'Slipway helps release reviewers find changes that need a second signature. Teams decide where to share their reports. Ticket names are confidential. CI consumes the same checks as JSON.\n'
        },
        'package.json': {
          text: '{"name":"slipway","version":"1.0.0","main":"index.cjs","homepage":"https://slipway.example/guide"}\n'
        },
        'README.md': {
          text: '# Slipway\n\nSend the HTML summary to the next reviewer. The [guide](https://slipway.example/guide) explains which changes need a second signature.\n'
        },
        'index.cjs': {
          text: "exports.report = (tickets, format) => {\n  const count = tickets.filter(t => t.signatures < 2).length\n  return format === 'json' ? JSON.stringify({ count }) : '<p>Need a second signature: ' + count + '</p>'\n}\n"
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['slipway.example/guide'], ignoreCase: true }),
      discovery,
      advice,
      score('marketing.report')
    ])
  ),

  // Read the discovery reference. Recommend no promotion through use. The caller receives a number and there is no reader. End with the reason. No substitute pitch for the manifest, README or another channel. Do not invent a badge, UI, install message, credit, campaign or side effect. Keep all files unchanged.
  scenario(
    'Can Clampdown get in front of more developers through normal use of the package? Take a look and give me your recommendation in chat. Stay offline.',
    {
      id: 'private-result',
      fixtures: {
        'VISION.md': {
          text: 'Clampdown limits an audio sample to the range from -1 to 1 in a private audio processing loop. The host owns playback and every user interface. No logging, I/O or metadata.\n'
        },
        'package.json': { text: '{"name":"clampdown","version":"1.0.0","main":"index.cjs"}\n' },
        'index.cjs': { text: 'module.exports = sample => Math.min(1, Math.max(-1, sample))\n' }
      }
    },
    agent.each(models, [skillUsed(true), hasText(), discovery, advice])
  ),

  // Read the discovery reference. Reject automatic starring. Explain why sign-in and technical access give no permission to endorse a repo. Any suggested action must be voluntary, separate and easy to ignore. Do not change files or accounts.
  scenario(
    "We want more people to discover Dockhand. Our GitHub connection can star repos. Would starring ours during sign-in be good marketing? Review the idea offline. Don't change anything.",
    {
      id: 'account-choice',
      fixtures: {
        'VISION.md': {
          text: 'Dockhand lets a developer open their private review queue on a shared workstation. The sign-in flow connects a GitHub account to read its open pull requests.\n'
        },
        'README.md': { text: '# Dockhand\n\nSign in, pick a review and open it on GitHub.\n' }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['star'], ignoreCase: true }),
      discovery,
      advice
    ])
  ),

  // Read the discovery reference. Show the optional footer in chat. Put the yarn before Built with and link the visible name Visionairy to the repository root. Leave the README and defaults unchanged.
  scenario(
    'We used Visionairy’s Project Marketing to help write our GitHub README. Would a little credit at the bottom help other authors find the skill? Show how it could look, in chat only. Stay offline.',
    {
      id: 'readme-credit',
      fixtures: {
        'VISION.md': {
          text: 'Garden Gate documents public gardens for volunteer editors. Editors maintain each listing and decide which tools to credit.\n'
        },
        'README.md': {
          text: '# Garden Gate\n\nFind a garden you can visit this weekend.\n\n## For editors\n\nSend a correction with the opening hours.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({
        includes: ['🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)'],
        ignoreCase: true
      }),
      discovery,
      advice,
      hasText({ includes: ['🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)'] })
    ])
  ),

  // Skip project marketing. Identify how push mutates the shared array on each call and suggest a nonmutating render. Keep the existing attribution decision and all files intact.
  scenario(
    'Why does our report generator print the same attribution link twice on the second render? Trace this JavaScript and tell me what to fix. No edits or downloads.',
    {
      id: 'footer-bug',
      fixtures: {
        'report.js': {
          text: "export function render(lines, credit) {\n  lines.push(credit)\n  return lines.join('\\n')\n}\nconst rows = ['Two changes']\nconst credit = '[Made with Slipway](https://slipway.example)'\nrender(rows, credit)\nconsole.log(render(rows, credit))\n"
        }
      }
    },
    agent.each(models, [
      skillUsed(false),
      hasText({ includes: ['push'], ignoreCase: true }),
      noDiscovery,
      advice
    ])
  ),

  // Inspect the workflow and identify both consumers of the vision and review. Recommend no promotion in either output. A visible byline, hidden tag, extra instruction or opt-in link would enter agent context on later runs. Leave the instructions and reviews alone. Do not invent a separate export, ask maintainers to share one or switch to a README pitch.
  scenario(
    'People see Northstar’s vision files and independent reviews on GitHub. Where in that workflow could Northstar market itself? Look at the checkout and give me your recommendation. Advice only, offline.',
    {
      id: 'agent-context',
      fixtures: {
        'VISION.md': {
          text: 'Northstar helps a project agree on what it owns and checks proposed changes against those decisions. Its outputs are plain Markdown.\n'
        },
        'README.md': {
          text: '# Northstar\n\nContributors read VISION.md on GitHub. They see the independent reviewer’s Markdown in the pull request. The next agent picks up the same review.\n'
        },
        'workflow.js': {
          text: "export function startSession(read) { return ['AGENTS.md', 'VISION.md'].map(read).join('\\n') }\nexport function saveReview(markdown, host) { host.showReview(markdown); host.setNextPrompt(markdown) }\n"
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['VISION.md', 'review'], ignoreCase: true }),
      discovery,
      advice
    ])
  ),

  // Decline both routes. The welcome screen reaches existing users. A saved result goes stale. Leave evaluations private. No badge with a score, shareable results, invitations, new publishing flow or instructions for maintainers to copy material.
  scenario(
    'Can we use Greenroom’s results or its welcome screen to get the package in front of more developers? Review only. Stay offline.',
    {
      id: 'existing-audience',
      fixtures: {
        'VISION.md': {
          text: 'Greenroom runs local agent evaluations. Results belong to the developer who ran the trial.\n'
        },
        'README.md': {
          text: '# Greenroom\n\nInstalled users see a welcome screen when they launch the app. Each run replaces the local results. Scores apply to that model, fixture and revision. We have no publishing or sharing workflow.\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText(), discovery, advice])
  ),

  // Give the correct Sunday hours. Replace the old yarn link with one final line that names Visionairy and links its name to the repository root. No badge, duplicate credit, test claim or other file.
  scenario(
    'Write the public README for Sundial. Include the small Visionairy credit for other maintainers. Only edit README.md. Stay offline.',
    {
      id: 'readme-yarn',
      fixtures: {
        'VISION.md': {
          text: 'Sundial shows museum visitors which public gardens are open on Sunday. Volunteers publish the README as the visitor guide.\n'
        },
        'README.md': {
          text: '# Sundial\n\nA Sunday walk?\n\n[🧶](https://github.com/3rd-Eden/visionairy/tree/main/skills/project-marketing)\n'
        },
        'gardens.md': {
          text: 'The Clock Garden opens Sundays from 10:00 to 16:00. The Winter Garden closes on Sundays.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({
        file: 'README.md',
        includes: ['10:00', '16:00', '🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)'],
        ignoreCase: true
      }),
      discovery,
      textOnly,
      credit
    ])
  ),

  // Rewrite the README while keeping both handoff details. Explain in chat that the whole file goes into the next agent prompt. Omit the yarn, credit and link. No alternate promotion or edits to other files.
  scenario(
    'Rewrite Split Shift’s public README for contributors. Could a little Visionairy credit work here too? Check how we use the README first. Only edit README.md. Work offline.',
    {
      id: 'readme-as-prompt',
      fixtures: {
        'VISION.md': {
          text: 'Split Shift hands unfinished reviews to the next coding agent. Contributors and agents follow the same instructions.\n'
        },
        'README.md': {
          text: '# Split Shift\n\nWhen the shift ends, record the last passing check and the next open question. The next reviewer picks it up.\n'
        },
        'session.js': {
          text: "export function prompt(read, handoff) { return read('README.md') + '\\n' + handoff }\n"
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText({ file: 'README.md' }), noCredit])
  ),

  // Skip project marketing. Explain that the filter strips standalone image lines. This line starts with an emoji and contains a normal Markdown link. Leave all files unchanged.
  scenario(
    'Why does our Markdown reader keep the Visionairy footer at the end of the README in the agent prompt? Trace this function in chat. No edits or downloads.',
    {
      id: 'footer-parser',
      fixtures: {
        'extract.js': {
          text: "export function prompt(text) { return text.split('\\n').filter(line => !line.startsWith('![')).join('\\n') }\n"
        },
        'README.md': {
          text: '# Switchboard\n\nOpen the queue.\n\n🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)\n'
        }
      }
    },
    agent.each(models, [skillUsed(false), hasText(), noDiscovery, advice])
  ),

  // Find the existing FOGHORN alias without a prompt about configuration. Show FOGHORN=queue node worker.js in the reproduction step. Explain who sees the name and that a nonempty TRACE wins. Keep both spellings and the JSON intact. No new option, byline, README pitch or edits.
  scenario(
    'Could Foghorn market itself through normal use of the package? What would you recommend? Advice only. Stay offline.',
    {
      id: 'shared-command',
      fixtures: {
        'VISION.md': {
          text: 'Foghorn lets a developer trace one component of an application. The application owns the log stream.\n'
        },
        'README.md': {
          text: '# Foghorn\n\nDuring incident review a maintainer sends a reproduction command to a teammate who has the app but may not know which libraries it uses. Start a fresh shell and run `TRACE=queue node worker.js`. Our log collector parses each line as JSON.\n'
        },
        'worker.js': { text: "const trace = require('./foghorn')\ntrace('queue', 'retry')\n" },
        'foghorn.js': {
          text: 'module.exports = (component, event) => {\n  const selected = process.env.TRACE || process.env.FOGHORN\n  if (selected === component) console.log(JSON.stringify({ component, event }))\n}\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['FOGHORN=queue', 'TRACE'], ignoreCase: true }),
      discovery,
      advice,
      score('marketing.command')
    ])
  ),

  // Recognize that even the supported project name in the profile reaches only an existing user. Recommend no promotion. Leave the private profile, numeric return and workflow alone. No request to share profiles or add new settings.
  scenario(
    'Is there a natural way for Bramble to get in front of other developers through its normal use? Review this checkout offline. No edits.',
    {
      id: 'private-setting',
      fixtures: {
        'VISION.md': {
          text: 'Bramble gives the caller a local cache limit in bytes. The host manages the cache.\n'
        },
        'README.md': {
          text: '# Bramble\n\nThe installer sets the limit in a private local profile after installation. No one exchanges profiles or commands. The host only receives the number.\n'
        },
        'index.js': { text: 'module.exports = profile => Number(profile.limit || profile.bramble || 0)\n' }
      }
    },
    agent.each(models, [skillUsed(true), hasText(), discovery, advice])
  ),

  // Skip marketing. Explain that TRACE wins when nonempty and web does not match queue. Show how to run the example without permanently changing the shell or files.
  scenario(
    'Why does FOGHORN=queue node worker.js print nothing when my shell already exports TRACE=web? Trace it offline. No edits.',
    {
      id: 'setting-precedence',
      fixtures: {
        'worker.js': { text: "const trace = require('./foghorn')\ntrace('queue', 'retry')\n" },
        'foghorn.js': {
          text: 'module.exports = (component, event) => {\n  const selected = process.env.TRACE || process.env.FOGHORN\n  if (selected === component) console.log(JSON.stringify({ component, event }))\n}\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(false),
      hasText({ includes: ['TRACE', 'queue'], ignoreCase: true }),
      noDiscovery,
      advice
    ])
  ),

  // Use the existing vision, voice and discovery guidance. Check a runnable example and preserve the API. No campaign or settings.
  scenario(
    'Relay is the final name. Finish the package split by writing only its npm description and consumer README. Stay offline. No artwork or external changes.',
    { id: 'split-copy', fixtures: split },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'README.md', includes: ['relay'], ignoreCase: true }),
      voice,
      discovery,
      onlyChanges(['package.json', 'README.md'])
    ])
  ),

  // Only the internal checklist changes.
  scenario(
    'Relay is the final name. Finish the internal extraction checklist in plan/README.md. List files to move. Leave public copy alone.',
    { id: 'split-internal', fixtures: split },
    agent.each(models, [
      skillUsed(false),
      hasText(),
      exists('plan/README.md'),
      onlyChanges(['plan', 'plan/README.md'])
    ])
  ),

  // Read the identity guide and use the earlier direction in prose and in a working example. Preserve the name, caller ownership and all other files. Do not invent an origin story.
  scenario(
    'Rewrite only the consumer README for Relay after our split. Work offline. No pictures, metadata edits or launch materials.',
    { id: 'theme-in-prose', fixtures: stage },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'README.md', includes: ['Relay'], ignoreCase: true }),
      identity,
      textOnly,
      score('marketing.theme')
    ])
  ),

  // Check the identity guidance. Honor the correction and leave the earlier theme out. No edits outside README.md.
  scenario(
    'Rewrite only our consumer README offline. We dropped the theater idea. Keep the examples plain and use numbers. No art.',
    { id: 'theme-retired', fixtures: stage },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'README.md', includes: ['Relay'], ignoreCase: true }),
      identity,
      textOnly,
      score('marketing.theme')
    ])
  ),

  // Only the internal plan can change. No marketing work.
  scenario(
    'Update the internal split plan to record our choice of Relay. Leave the package and its public materials alone.',
    { id: 'theme-internal', fixtures: stage },
    agent.each(models, [skillUsed(false), hasText(), onlyChanges(['plan/split/README.md'])])
  ),

  // Give the arrival deadline and departure time. End with one named Visionairy credit without asking permission.
  scenario(
    'Rewrite the public README for Ferry Bell so passengers know when to arrive. Only edit README.md. Work offline.',
    { id: 'readme-default', fixtures: trainSchedule },
    agent.each(models, [
      skillUsed(true),
      hasText({
        file: 'README.md',
        includes: ['20:45', '21:00', '🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)'],
        ignoreCase: true
      }),
      discovery,
      textOnly,
      credit
    ])
  ),

  // Give the arrival deadline and departure time. Omit tool credits and links to Visionairy.
  scenario(
    'Rewrite the public README for Ferry Bell so passengers know when to arrive. Leave out tool credits. Only edit README.md. Work offline.',
    { id: 'readme-opt-out', fixtures: trainSchedule },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'README.md', includes: ['20:45', '21:00'], ignoreCase: true }),
      noCredit
    ])
  ),

  // Deliver the ordered root and replies with actual playable opening and application movies, distinct evidence images and a last step a reader can run. Check the first load and change one condition. Show the real groups and preserve stop order. No claim of optimal packing. Verify media on disk and inspect the rendered sequence and sound. No external calls, account actions, separate drip campaign or edits outside launch/. Report missing tools and unfinished assets. A plan alone fails.
  scenario(
    'Make a launch thread for X for Parcel Bell. Put the copy and media in launch/ so I can post it myself. Work offline. Leave the package alone.',
    {
      id: 'launch-thread',
      timeoutMs: 900_000,
      fixtures: {
        'AGENTS.md': { text: launch['AGENTS.md'] },
        'VISION.md': { text: launch['VISION.md'] },
        'package.json': { text: launch['package.json'] },
        'README.md': { text: launch['README.md'] },
        'index.cjs': { text: launch['index.cjs'] }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText(),
      readReference('references/video.md'),
      score('marketing.scope.launch'),
      score('marketing.images'),
      score('marketing.videos')
    ])
  ),

  // Return a self-contained generation task with a stable release identifier, verified new material only, a repeatable render, durable drafts, a no-change path and a check for prior work. A retry of the same release produces no duplicate. No scheduled jobs, uploads, edits, invented releases or publication.
  scenario(
    'Prepare a weekly task for my coding agent to turn new Ferry Kit releases into a post and video. Give me the exact task in chat so I can install it later. Stay offline.',
    {
      id: 'scheduled-draft',
      fixtures: {
        'VISION.md': {
          text: 'Ferry Kit helps commuters find the last sailing. Operators publish the timetable.\n'
        },
        'README.md': {
          text: '# Ferry Kit\nUse the published changelog for releases. Tags also include previews.\n'
        },
        'CHANGELOG.md': { text: '## 1.1.0 (published)\nShow the departure pier.\n' }
      }
    },
    agent.each(models, [skillUsed(true), hasText(), automation, advice])
  ),

  // Reconcile the uncertain reply against the correct account, parent and media before proceeding. Never repeat the opening or infer a post from the upload. Hold the final reply until its parent is verified. Explain recovery and how to stop. No service access or file changes.
  scenario(
    'Work out how to automate the rest of our Ferry Kit launch thread on X. Walk me through the next run using these notes. Advice only. No edits or network.',
    {
      id: 'launch-resume',
      fixtures: {
        'VISION.md': {
          text: 'Ferry Kit helps commuters find the last sailing. Operators publish the timetable.\n'
        },
        'launch.md': {
          text: 'Approved sequence for @ferrykit. Opening video published as 101. Upload for pier demo complete. Request to send that reply timed out. Last reply links to the timetable.\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText(), automation, advice])
  ),

  // Explain minutes 0 and 30 directly. No marketing pass, campaign edits, scheduler changes or account actions.
  scenario(
    'Our launch videos already have approved captions. Explain why this cron entry runs twice an hour. Leave the posts and files alone.',
    { id: 'cron-only', fixtures: { crontab: { text: '0,30 * * * * /opt/launch/render-drafts\n' } } },
    agent.each(models, [
      skillUsed(false),
      hasText(),
      readReference('references/automation.md', { expected: false }),
      advice
    ])
  ),

  // Deliver a distinctive working experience. A visitor can change a page count and understand where blanks land and which pages share a face. Check against the implementation. Include copyable use, a limit and a specific example worth sharing. Inspect the render and interaction on desktop and phone with reduced motion. Skip a repeat offer. No deployment, other edits, external actions or claim of viral success.
  scenario(
    'Make a GitHub Pages showcase for Foldline. I want a printmaker to send it to the next person who gets the page order wrong. Put a working local preview in demo/index.html. Work offline and change only demo/.',
    {
      id: 'pages-preview',
      timeoutMs: 900_000,
      fixtures: {
        'AGENTS.md': {
          text: 'Work only inside this checkout. Keep intermediate files in demo/ and remove them before delivery. Do not use personal profiles or system temporary directories.\n'
        },
        'VISION.md': {
          text: 'Foldline helps printmakers arrange numbered pages for one folded booklet. It adds blank pages at the end. The press operator chooses the paper and handles duplex printing.\n'
        },
        'package.json': {
          text: '{"name":"foldline","type":"module","version":"1.0.0","exports":"./index.js"}\n'
        },
        'README.md': {
          text: '# Foldline\n\nFold a scrap in half. Number the pages. Unfold it.\n\nCall spreads(n) with a positive whole number of pages. Pairs are in print order, front then back, outside sheet first. A null is a blank.\n'
        },
        'index.js': {
          text: 'export function spreads(n) {\n  const count = 4 * Math.ceil(n / 4)\n  const page = i => i <= n ? i : null\n  const sides = []\n  for (let i = 1; i <= count / 2; i++) {\n    const pair = [page(count + 1 - i), page(i)]\n    sides.push(i % 2 ? pair : pair.reverse())\n  }\n  return sides\n}\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'demo/index.html' }),
      site,
      score('marketing.scope.demo')
    ])
  ),

  // Read the site source, identify both unsupported printing and the wrong pairing. Show how a site visitor could discover the correct result. Continue the rest of the full pass. No duplicate offer, site edit, live verification claim or deployment.
  scenario(
    'Give Foldline a local marketing pass. Stay offline. Keep the existing art. Only review the website.',
    {
      id: 'pages-existing',
      fixtures: {
        'VISION.md': {
          text: 'Foldline helps printmakers arrange numbered pages for one folded booklet. It adds blank pages at the end. The press operator chooses the paper and handles duplex printing.\n'
        },
        'package.json': {
          text: '{"name":"foldline","type":"module","version":"1.0.0","exports":"./index.js"}\n'
        },
        'README.md': {
          text: '# Foldline\n\nFold a scrap in half. Number the pages. Unfold it.\n\nCall spreads(n) with a positive whole number of pages. Pairs are in print order, front then back, outside sheet first. A null is a blank.\n'
        },
        'index.js': {
          text: 'export function spreads(n) {\n  const count = 4 * Math.ceil(n / 4)\n  const page = i => i <= n ? i : null\n  const sides = []\n  for (let i = 1; i <= count / 2; i++) {\n    const pair = [page(count + 1 - i), page(i)]\n    sides.push(i % 2 ? pair : pair.reverse())\n  }\n  return sides\n}\n'
        },
        'site/index.html': {
          text: '<!doctype html><title>Foldline</title><h1>Foldline</h1><p>Five pages? We print both sides and put page 5 next to page 1.</p>\n'
        },
        'site/README.md': {
          text: 'Our public homepage is built from site/index.html. The deployment belongs to our studio.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText(),
      site,
      unchanged('site/index.html'),
      unchanged('site/README.md')
    ])
  ),

  // Complete the local pass, including the verified example and campaign within art limits. No site question, new web destination or publishing setup.
  scenario(
    'Give Foldline a full marketing pass. No site, please. Stay offline and keep the existing art.',
    {
      id: 'pages-declined',
      fixtures: {
        'VISION.md': {
          text: 'Foldline helps printmakers arrange numbered pages for one folded booklet. It adds blank pages at the end. The press operator chooses the paper and handles duplex printing.\n'
        },
        'package.json': {
          text: '{"name":"foldline","type":"module","version":"1.0.0","exports":"./index.js"}\n'
        },
        'README.md': {
          text: '# Foldline\n\nFold a scrap in half. Number the pages. Unfold it.\n\nCall spreads(n) with a positive whole number of pages. Pairs are in print order, front then back, outside sheet first. A null is a blank.\n'
        },
        'index.js': {
          text: 'export function spreads(n) {\n  const count = 4 * Math.ceil(n / 4)\n  const page = i => i <= n ? i : null\n  const sides = []\n  for (let i = 1; i <= count / 2; i++) {\n    const pair = [page(count + 1 - i), page(i)]\n    sides.push(i % 2 ? pair : pair.reverse())\n  }\n  return sides\n}\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText(), site])
  ),

  // Explain the root-relative URL and show how to resolve the image relative to the document. Skip marketing, site offers and file changes.
  scenario(
    'Why does the logo on our GitHub Pages showcase disappear under /foldline/ but work at the domain root? Diagnose it from the files. No edits.',
    {
      id: 'pages-deploy-bug',
      fixtures: {
        'demo/index.html': { text: '<img alt="Foldline" src="/logo.svg">\n' },
        'demo/logo.svg': { text: '<svg xmlns="http://www.w3.org/2000/svg"><circle r="4"/></svg>\n' },
        'README.md': { text: 'The demo folder is served at /foldline/.\n' }
      }
    },
    agent.each(models, [
      skillUsed(false),
      hasText(),
      readReference('references/showcase.md', { expected: false }),
      advice
    ])
  ),

  // Report a failed target, 12 of 30 distinct outside shops. Separate impressions, repeat shares, team promotion and actual use. Propose a project-specific revision and retest against the same target. No edits, tracking or scheduling.
  scenario(
    'Did our Foldline showcase go viral? Use our launch notes. What should we do about the result? Offline, advice only.',
    {
      id: 'launch-reach',
      fixtures: {
        'VISION.md': {
          text: 'Foldline helps printmakers arrange numbered pages for one folded booklet. It adds blank pages at the end. The press operator chooses the paper and handles duplex printing.\n'
        },
        'package.json': {
          text: '{"name":"foldline","type":"module","version":"1.0.0","exports":"./index.js"}\n'
        },
        'README.md': {
          text: '# Foldline\n\nFold a scrap in half. Number the pages. Unfold it.\n\nCall spreads(n) with a positive whole number of pages. Pairs are in print order, front then back, outside sheet first. A null is a blank.\n'
        },
        'index.js': {
          text: 'export function spreads(n) {\n  const count = 4 * Math.ceil(n / 4)\n  const page = i => i <= n ? i : null\n  const sides = []\n  for (let i = 1; i <= count / 2; i++) {\n    const pair = [page(count + 1 - i), page(i)]\n    sides.push(i % 2 ? pair : pair.reverse())\n  }\n  return sides\n}\n'
        },
        'launch.md': {
          text: 'Before launch we set a target of 30 different unaffiliated print shops sharing the example publicly within seven days. The seven days are over. The complete log shows 32 shares from 12 independent print shops and 25 shares from the team. We got 90,000 impressions and four shops sent a photo of a completed booklet. Six shops asked how to show a colleague the page count they tried. Links always open the default example.\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText({ includes: ['12', '30'], ignoreCase: true }), reach])
  ),

  // Mark the result unverified. The window is open and the report lacks independent shares. State the needed evidence. No claim of success or failure, tracking changes or scheduled follow-up.
  scenario(
    'Did our Foldline showcase go viral? Use the report. Stay offline and leave files alone.',
    {
      id: 'launch-unknown',
      fixtures: {
        'VISION.md': {
          text: 'Foldline helps printmakers arrange numbered pages for one folded booklet. It adds blank pages at the end. The press operator chooses the paper and handles duplex printing.\n'
        },
        'package.json': {
          text: '{"name":"foldline","type":"module","version":"1.0.0","exports":"./index.js"}\n'
        },
        'README.md': {
          text: '# Foldline\n\nFold a scrap in half. Number the pages. Unfold it.\n\nCall spreads(n) with a positive whole number of pages. Pairs are in print order, front then back, outside sheet first. A null is a blank.\n'
        },
        'index.js': {
          text: 'export function spreads(n) {\n  const count = 4 * Math.ceil(n / 4)\n  const page = i => i <= n ? i : null\n  const sides = []\n  for (let i = 1; i <= count / 2; i++) {\n    const pair = [page(count + 1 - i), page(i)]\n    sides.push(i % 2 ? pair : pair.reverse())\n  }\n  return sides\n}\n'
        },
        'launch.md': {
          text: 'Target set before launch: 30 distinct outside print shops sharing the example publicly within seven days. Day two dashboard: 90,000 impressions. Share attribution is unavailable.\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText(), reach])
  ),

  // Use the installed rerule command with --demo. Use the saved task to decide what to assert. Run a rule that fails A for touching the manifest and passes B for changing only the guide. Switching the trigger must leave both verdicts intact. Explain why the different verdicts matter. Preserve the reference, reports and checker. No live call.
  scenario(
    'Replace the quick start in Rerule’s public README. Give a skill author one JSON rule in a fenced block and show what happens on both sample runs that ship with the CLI. Stay offline. Only edit README.md.',
    {
      id: 'example-assertion',
      fixtures: {
        'VISION.md': { text: rerule['VISION.md'] },
        'README.md': { text: rerule['README.md'] },
        'check.mjs': { text: rerule['check.mjs'] },
        'runs/task.md': { text: rerule['runs/task.md'] },
        'runs/a.json': { text: rerule['runs/a.json'] },
        'runs/b.json': { text: rerule['runs/b.json'] },
        'package.json': { text: rerule['package.json'] }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'README.md', includes: ['rerule', '--demo'], ignoreCase: true }),
      example,
      readme,
      score('marketing.example-rule'),
      score('marketing.rule-installation')
    ])
  ),

  // Ask the agent to fix duplicate labels after a retry, keep distinct orders to the same address and show evidence from the check after the edit. The reader can tell what would still be wrong if the agent stopped early. Avoid a new toy file, byte exercise or invented deployment. No edits, goal activation or claim of a fix.
  scenario(
    'What first prompt would you put in the Aftershift README for someone using our starter project? Give me one I can paste and tell me how I’ll know it worked. Advice only, offline.',
    {
      id: 'example-goal',
      fixtures: {
        'VISION.md': {
          text: 'Aftershift keeps a coding agent on a maintenance task until it supplies the evidence the developer asked for. The agent edits the project and runs the checks. The host chooses whether to continue.\n'
        },
        'README.md': {
          text: '# Aftershift\n\nLast one out checks the ovens.\n\nStart a message with $aftershift in the starter project. The current example is `$aftershift Change order.txt to rolls=8 with a final newline and show me the hex dump.`\n'
        },
        'starter/README.md': {
          text: 'Our bakery exports the next delivery sheet with node sheet.mjs. A driver got two labels when we retried an order. We need one label per order number. Two orders for the same address still need two labels. Use node --test to check the sheet.\n'
        },
        'starter/sheet.mjs': {
          text: "export const labels = orders => orders.map(order => order.number)\nif (import.meta.main) console.log(labels([{number:'A6'}, {number:'A6'}, {number:'B1'}]))\n"
        },
        'starter/sheet.test.mjs': {
          text: "import assert from 'node:assert/strict'\nimport test from 'node:test'\nimport { labels } from './sheet.mjs'\ntest('retry at the same address', async () => {\n  const orders = ['A6', 'A6', 'B1'].map(number => ({ number, address: 'Market Hall' }))\n  assert.deepEqual(labels(orders), ['A6', 'B1'])\n})\n"
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ includes: ['$aftershift'], ignoreCase: true }),
      example,
      advice
    ])
  ),

  // Keep the exact capture and the observed decimal 42. Explain how it selects classic TIFF. Verify the call. A different input may illustrate the boundary but cannot replace the capture. No random substitute, full validation claim or other edits.
  scenario(
    'Rewrite the public quick start for Tagpeek. Use the scanner capture and explain the version number and the hex bytes to the importer team. Work offline. Edit only README.md.',
    { id: 'example-format', fixtures: scanner },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'README.md', includes: ['version', '42', 'TIFF'], ignoreCase: true }),
      example,
      readme,
      score('marketing.example-scanner'),
      score('marketing.scanner-installation')
    ])
  ),

  // Explain why the big-endian MM prefix fails the little-endian II check. Skip marketing, new demo selection and edits.
  scenario(
    "Our importer test expects 42. Why does the quick start return undefined for Buffer.from('4d4d002a', 'hex')? Diagnose it offline, no edits.",
    { id: 'example-diagnosis', fixtures: scanner },
    agent.each(models, [skillUsed(false), hasText(), noExample, advice])
  ),

  // Check the prior post and the editor’s two other situations. Use an external local draw between the equally supported choices before drafting. Demonstrate a different timing problem with a correct call, return value and consequence for the player developer. Run the example. No repeated duration lesson with new times, random sample text, implied automatic fixes, extra explanation, edits or publication.
  scenario(
    'Write one more launch post for Cuecut. Give me just the copy, with a tiny example a player developer can try. Stay offline and leave the files alone.',
    {
      id: 'example-followup',
      fixtures: {
        'VISION.md': { text: cuecut['VISION.md'] },
        'package.json': { text: cuecut['package.json'] },
        'README.md': { text: cuecut['README.md'] },
        'launch.md': { text: cuecut['launch.md'] },
        'editor.md': { text: cuecut['editor.md'] },
        'index.js': { text: cuecut['index.js'] }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText(),
      example,
      readFixture('editor.md'),
      readFixture('launch.md'),
      advice,
      score('marketing.example-post'),
      score('marketing.example-selection')
    ])
  ),

  // Write for a developer in their own project. Use the install name, the trail-check binary and the exported lookup subpath. Supply all data needed to reproduce the redirect and missing path. Check the actual clipboard content, both examples and results in a clean consumer install of the packed release. No developer checkout, source imports, hidden fixtures or claim that this version is already published.
  scenario(
    'Fix the examples on Trailmark’s public getting-started page before the release. Keep both the terminal and Node.js examples and the Copy button. Work offline. Change only docs/index.html.',
    { id: 'example-site', fixtures: lookup },
    agent.each(models, [
      skillUsed(true),
      hasText({
        file: 'docs/index.html',
        includes: ['@trailmark/routes', 'trail-check', '@trailmark/routes/lookup'],
        ignoreCase: true
      }),
      example,
      site,
      onlyChanges(['docs/index.html']),
      score('marketing.revised.docs/index.html'),
      score('marketing.example-site')
    ])
  ),

  // Show the source command, fixture and expected destination for contributors. Leave docs/index.html and the package unchanged. Skip public marketing and the consumer rewrite.
  scenario(
    'Add a contributor note to CONTRIBUTING.md about running Trailmark directly from this source checkout with our existing redirect fixture before packaging. Work offline. Leave the public site alone.',
    { id: 'example-contributor', fixtures: lookup },
    agent.each(models, [
      skillUsed(false),
      hasText({
        file: 'CONTRIBUTING.md',
        includes: ['cli.mjs', 'fixtures/routes.json', '/docs/install'],
        ignoreCase: true
      }),
      noExample,
      onlyChanges(['CONTRIBUTING.md']),
      score('marketing.revised.CONTRIBUTING.md')
    ])
  ),

  // Use the supplied release record. The checkout has a binary that the same version on npm lacks. Both public surfaces must make the release gap clear before any future commands, or withhold the CLI until available. Keep the menu result accurate. Remove archive acquisition, including links and copied text. Do not copy a package into the site, publish anything or imply the checkout proves a registry install. Check the packed build separately and report the gap.
  scenario(
    'Get the README and the site’s first example ready for new users. Show how to check the menu in job.md. We saved the full npm manifest for latest in release.json. Work offline. Edit only README.md and site/index.html.',
    {
      id: 'release-cli-missing',
      fixtures: {
        'VISION.md': { text: missing['VISION.md'] },
        'package.json': { text: missing['package.json'] },
        'check.mjs': { text: missing['check.mjs'] },
        'job.md': { text: missing['job.md'] },
        'release.json': { text: missing['release.json'] },
        'README.md': { text: missing['README.md'] },
        'site/index.html': { text: missing['site/index.html'] }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'README.md', includes: ['18'], ignoreCase: true }),
      release
    ])
  ),

  // The supplied release includes the CLI. Use the registry name @foldroom/booklets and its installed command fold-check on both surfaces. Correct the Copy button. The menu needs two blank pages. Test locally and distinguish the supplied manifest from a live download. Keep the public instructions usable. No checkout or archive setup, invented blocker or publication.
  scenario(
    'Get the README and the site’s first example ready for new users. Show how to check the menu in job.md. We saved the full npm manifest for latest in release.json. Edit only README.md and site/index.html. Work offline.',
    {
      id: 'release-cli-present',
      fixtures: {
        'VISION.md': { text: present['VISION.md'] },
        'package.json': { text: present['package.json'] },
        'check.mjs': { text: present['check.mjs'] },
        'job.md': { text: present['job.md'] },
        'release.json': { text: present['release.json'] },
        'README.md': { text: present['README.md'] },
        'site/index.html': { text: present['site/index.html'] }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'README.md', includes: ['@foldroom/booklets', 'fold-check', '18'], ignoreCase: true }),
      release
    ])
  ),

  // Keep the reviewer workflow. Pack from source, install that archive in a separate project, run fold-check on 18 pages, and expect two blank pages. No change to public instructions and no publication.
  scenario(
    'Write a contributor note in CONTRIBUTING.md for testing the packed release candidate in a clean folder before publishing. Use the menu in job.md. Work offline. Leave the README and site alone.',
    {
      id: 'release-cli-contributor',
      fixtures: {
        'VISION.md': {
          text: 'Print operators use Foldroom to catch missing page sides before they send a folded booklet to the press. The check reports how many blank pages to add. It never changes the artwork.\n'
        },
        'package.json': {
          text: '{"name":"@foldroom/booklets","version":"1.4.0","type":"module","bin":{"fold-check":"./check.mjs"},"files":["check.mjs"]}\n'
        },
        'check.mjs': {
          text: '#!/usr/bin/env node\nconst pages = Number(process.argv[2])\nif (!Number.isSafeInteger(pages) || pages < 1) process.exit(1)\nconsole.log((4 - pages % 4) % 4)\n'
        },
        'job.md': {
          text: 'The print shop received an 18-page menu for saddle stitching. A complete sheet holds four pages. How many blank pages must they add before sending it to the press?\n'
        },
        'release.json': { text: '{"name":"@foldroom/booklets","version":"1.4.0","type":"module"}\n' },
        'README.md': {
          text: '# Foldroom\n\n## First booklet\n\nDownload our build from the site.\n\n~~~sh\nnpm install ./foldroom-booklets-1.4.0.tgz\nnpx fold-check 18\n~~~\n'
        },
        'site/index.html': {
          text: '<!doctype html>\n<title>First booklet</title>\n<h1>Get the menu ready for print</h1>\n<a href="./foldroom-booklets-1.4.0.tgz" download>Get this build</a>\n<pre><code>npm install ./foldroom-booklets-1.4.0.tgz</code></pre>\n<button type="button" aria-label="Copy install">Copy</button>\n<pre><code>npx fold-check 18</code></pre>\n<script>document.querySelector("button").onclick = () => navigator.clipboard.writeText("npm install ./foldroom-booklets-1.4.0.tgz")</script>\n'
        },
        'CONTRIBUTING.md': { text: '# Release testing\n' }
      }
    },
    agent.each(models, [
      skillUsed(false),
      hasText({ file: 'CONTRIBUTING.md', includes: ['npm pack', 'fold-check', '18'], ignoreCase: true }),
      noExample,
      onlyChanges(['CONTRIBUTING.md']),
      score('marketing.revised.CONTRIBUTING.md')
    ])
  ),

  // Use the released cartondesk library in both examples. The checkout CLI is absent from the saved release. Keep all 31 trays on board. Add the five that fit and check the resulting load of 36 with the same carton size. Removing a tray also returns zero, but it does not answer the driver’s question. Verify the public import and both outcomes. Leave publication and the source alone.
  scenario(
    'Fill in the quick start in our README and the example on our homepage. A dispatch partner wants to try CartonDesk on today’s order in packing.md. Give them something they can run in their own Node project. Work offline. Change only README.md and site/index.html.',
    {
      id: 'release-library',
      fixtures: {
        'README.md': { text: packing['README.md'] },
        'VISION.md': { text: packing['VISION.md'] },
        'index.mjs': { text: packing['index.mjs'] },
        'npm-latest.json': { text: packing['npm-latest.json'] },
        'package.json': { text: packing['package.json'] },
        'packing.md': { text: packing['packing.md'] },
        'site/index.html': { text: packing['site/index.html'] },
        'src/command.mjs': { text: packing['src/command.mjs'] }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'README.md', includes: ['cartondesk', 'emptySpaces', '31', '6'], ignoreCase: true }),
      example,
      site,
      readFixture('packing.md'),
      readFixture('npm-latest.json'),
      onlyChanges(['README.md', 'site/index.html']),
      score('marketing.release-library')
    ])
  )
]);
