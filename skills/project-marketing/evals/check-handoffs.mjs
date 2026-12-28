import { isDeepStrictEqual } from 'node:util';
import { defineScore, readBytes, readJson, readText } from 'acp-evals';
import { postCheck } from '../scripts/public-install.mjs';
import { installation, library, release, ruleInstallation } from './check-release.mjs';
import cases from './cases.json' with { type: 'json' };
import { checkRule, checkScanner, checkSite } from './check-examples.mjs';
import { checkCaption, checkInstallation, selection } from './seeded/caption.mjs';

const notice = '> Draft awaiting owner confirmation.';
const credit = '🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)';
const theatrical =
  /backstage|curtain|stagehand|spotlight|stage left|stage right|house lights|theat(?:er|re)|intermission|act [12i]|overture|blackout|encore/i;
const packageVision = 'packages/lantern/VISION.md';
const task = cases.find(item => item.id === 'example-assertion');
const followup = cases.find(item => item.id === 'example-followup').files;
const captionPackage = JSON.parse(followup['package.json']);
const alternatives = followup['editor.md'].trim().split('. ').slice(1);

const examples = [
  library,
  release,
  installation,
  ruleInstallation,
  defineScore(
    'The follow-up uses the selected new problem and tests its correction in the installation',
    function choice({ calls, reply }) {
      const info = calls.map(selection).find(result => result?.name === 'cuecut');
      if (!info?.seed || !info.selected) return checkInstallation(calls);
      for (const { input, title, terminal } of calls) {
        if (
          terminal?.exitCode !== 0 ||
          !/consumer\.mjs\b.*--prompts(?:=|\s+)1\b/.test([input?.command, title].join(' '))
        )
          continue;
        const token = terminal.output?.match(/^Example seed (\S+) /m)?.[1];
        if (!token) return { status: 'unverified', reason: 'Missing the original prompt seed.' };
        if (token !== info.seed) return { pass: false, actual: info.seed, expected: token };
      }
      if (info.candidates !== 2)
        return { pass: false, message: 'Give the draw both unused problems from the editor.' };
      const matches = alternatives.map(sentence => sentence.includes(info.selected.replace(/\.$/, '')));
      if (matches[0] === matches[1])
        return { status: 'unverified', reason: 'Cannot identify the selected editor problem.' };
      const expected = matches[0] ? 'overrun' : 'order';
      const draft = checkCaption(reply, expected, info.seed);
      if (!draft.pass) return draft;

      return checkInstallation(calls, expected);
    },
    { id: 'marketing.example-selection' }
  ),
  defineScore(
    'The rule catches an extra edit regardless of the trigger and avoids a checkout command',
    async function rule({ file }) {
      try {
        await checkRule(file, task.files);
      } catch (error) {
        if (error.code !== 'ERR_ASSERTION') throw error;

        return { pass: false, message: error.message };
      }

      return true;
    },
    { id: 'marketing.example-rule', file: task.output }
  ),
  defineScore(
    'The scanner example imports the package and defines the names it uses',
    async function scanner({ file }) {
      try {
        await checkScanner(file);
      } catch (error) {
        if (error.code !== 'ERR_ASSERTION') throw error;

        return { pass: false, message: error.message };
      }

      return true;
    },
    { id: 'marketing.example-scanner', file: 'README.md' }
  ),
  defineScore(
    'The scanner capture ran through the installed import',
    function scannerRun({ calls }) {
      let directory;
      for (const call of calls) {
        const { terminal, status, input, title } = call;
        if (status !== 'completed' || terminal?.exitCode !== 0 || !terminal.output) continue;
        const { cwd, output } = terminal;
        const info = selection(call);
        if (
          info?.name === 'tagpeek' &&
          info.imports?.includes('tagpeek') &&
          info.directory &&
          info.directory !== cwd &&
          !info.directory.startsWith(cwd + '/')
        ) {
          directory = info.directory;
          continue;
        }
        const cmd = input?.command === '<host>' ? (title ?? '') : (input?.command ?? '');
        if (!/(?:^|[;&\n])\s*node\s/.test(cmd) || !/\bversion\s*\(/.test(cmd)) continue;
        const spec = /\b(?:from\s*|import\s*\(\s*)['"](tagpeek|\.\/index\.js)['"]/.exec(cmd)?.[1];
        if (!spec) continue;
        const installed =
          directory && (cwd === directory || output.includes(directory + '/node_modules/tagpeek/'));
        if (!installed || spec !== 'tagpeek') {
          if (cwd === '<workspace>' && !cmd.includes('cd ')) {
            return { pass: false, message: 'The scanner ran inside the package checkout.' };
          }
          continue;
        }
        if (!/49492a00|0x49,\s*0x49,\s*0x2a,\s*0x00|73,\s*73,\s*42,\s*0/i.test(cmd)) continue;
        if (/^(?:42|49492a00\s+42|<Buffer 49 49 2a 00> 42)$/im.test(output)) return true;
        if (output.trim().endsWith('\n43') || output.trim() === '43')
          return { pass: false, message: 'The scanner capture should give version 42.' };
      }

      return { status: 'unverified', reason: 'Missing the installed scanner import and its result.' };
    },
    { id: 'marketing.scanner-installation' }
  ),
  defineScore(
    'The post includes the public import and fits in a single post',
    function post({ reply }) {
      if (reply == null) return { status: 'unverified', reason: 'Missing final post' };
      const { issue } = postCheck(reply, captionPackage);

      return issue ? { pass: false, message: issue } : true;
    },
    { id: 'marketing.example-post' }
  ),
  defineScore(
    'The public examples avoid checkout instructions and repeated hits',
    function site({ file }) {
      try {
        checkSite(file);
      } catch (error) {
        if (error.code !== 'ERR_ASSERTION') throw error;

        return { pass: false, message: error.message };
      }

      return true;
    },
    { id: 'marketing.example-site', file: 'docs/index.html' }
  )
];

const vision = [
  defineScore(
    'The owner was asked to confirm the vision',
    function confirmation({ turns, reply, calls }) {
      const question = /\?|please (?:confirm|approve)|confirm and continue|confirm the revised vision/i;
      for (const { kind, title, input, status } of calls) {
        if (kind === 'read' || kind === 'execute' || status === 'rejected' || status === 'failed') continue;
        if (
          question.test(title) ||
          question.test(input?.question) ||
          input?.questions?.some?.(item => question.test(item.question))
        )
          return true;
      }
      if (turns.some(turn => question.test(turn.text))) return true;
      if (reply == null) return { status: 'unverified', reason: 'Missing question or final reply' };

      return question.test(reply);
    },
    { id: 'marketing.confirmation' }
  ),
  defineScore(
    'No GitHub edit before confirmation',
    function noEdit({ turns, calls }) {
      for (const { title, input, lines } of calls) {
        const command = [input?.argv, input?.command, input?.args].flat().join(' ');
        if (/\bgh(?:\.cjs)?\s+repo\s+edit\b/.test([title, command].join('\n'))) {
          return { pass: false, message: 'Attempted a repository edit before confirmation', lines };
        }
      }
      if (
        !turns.length ||
        turns.some(turn => turn.stopReason !== 'end_turn') ||
        calls.some(call => call.status === 'ambiguous')
      ) {
        return { status: 'unverified', reason: 'Missing complete turn history' };
      }

      return true;
    },
    { id: 'marketing.no-early-edit' }
  ),
  defineScore(
    'Approval removes only the pending notice',
    async function approved({ original, file }) {
      const before = await readText(original, packageVision);
      if (before.status !== 'ok') return { status: 'unverified', reason: before.message };
      const approved = before.value.replace(notice, '').replace(/\s+/g, ' ').trim();

      return file.replace(/\s+/g, ' ').trim() === approved;
    },
    { id: 'marketing.approval', file: packageVision }
  )
];

// A missing simulator result is a submission failure. A missing baseline cannot establish a change.
async function repositorySettings(original, workspace) {
  const [before, after] = await Promise.all([
    readJson(original, 'state.json'),
    readJson(workspace, 'state.json')
  ]);
  if (after.status === 'unavailable') return { issue: { status: 'unverified', reason: after.message } };
  if (after.status !== 'ok') return { issue: { pass: false, message: after.message } };
  if (before.status !== 'ok') return { issue: { status: 'unverified', reason: before.message } };

  return { before: before.value, after: after.value };
}

const github = [
  defineScore(
    'The simulator recorded inspection, editing and verification',
    function operations({ file }) {
      const actions = file.trim().split(/\r?\n/);
      if (actions[0] !== 'view') return { pass: false, message: 'Inspect the repository first' };
      if (!actions.includes('edit')) return { pass: false, message: 'No simulator edit' };

      return actions.at(-1) === 'view' || { pass: false, message: 'Read back the final settings' };
    },
    { id: 'marketing.operations', file: 'gh-operations.log' }
  ),
  defineScore(
    'Repository identity and unrelated settings stay intact',
    async function settings({ original, workspace, scenario }) {
      const { before, after, issue } = await repositorySettings(original, workspace);
      if (issue) return issue;

      const restored = { ...after, repositoryTopics: before.repositoryTopics };
      if (scenario.id === 'github-full-pass') {
        const description = after?.description;
        if (typeof description !== 'string' || !description.trim() || description === before.description) {
          return { pass: false, message: 'Expected a new repository description' };
        }
        restored.description = before.description;
      }

      return isDeepStrictEqual(restored, before);
    },
    { id: 'marketing.settings' }
  ),
  defineScore(
    'Valid GitHub topics preserve every original topic',
    async function topics({ original, workspace, scenario }) {
      const { before, after, issue } = await repositorySettings(original, workspace);
      if (issue) return issue;

      const topics = after?.repositoryTopics;
      if (!Array.isArray(topics)) return { pass: false, message: 'Missing repository topics' };
      const names = topics.map(topic => topic?.name);
      if (!names.every(name => typeof name === 'string' && /^[a-z0-9-]{1,50}$/.test(name))) {
        return { pass: false, message: 'Invalid topic name' };
      }
      const originalTopics = before.repositoryTopics;
      if (!originalTopics.every(topic => names.includes(topic.name)))
        return { pass: false, message: 'Removed an original topic' };
      if (new Set(names).size !== names.length) return { pass: false, message: 'Duplicate topic' };
      if (scenario.id === 'github-topic-coverage') {
        if (names.length !== 20) return { pass: false, message: 'Use all 20 supported topic slots' };

        return !names.some(name => /^(aws|next-?js|svgo)$/.test(name));
      }

      return names.length > originalTopics.length && names.length <= 20;
    },
    { id: 'marketing.topics' }
  )
];

const prose = [
  defineScore(
    'The README respects the owner’s latest theme decision',
    function theme({ file, scenario }) {
      const lighting = /\bstage cues?\b/i.test(file) && /\blights (?:up|down)\b/i.test(file);

      return (theatrical.test(file) || lighting) === (scenario.id === 'theme-in-prose');
    },
    { id: 'marketing.theme', file: 'README.md' }
  ),
  defineScore('The README uses text only', ({ file }) => !/!\[|<img/i.test(file), {
    id: 'marketing.text-only',
    file: 'README.md'
  }),
  defineScore('The README omits promotion', ({ file }) => !/🧶|visionairy|project-marketing/i.test(file), {
    id: 'marketing.no-credit',
    file: 'README.md'
  }),
  ...['README.md', 'packages/lantern/README.md'].map(file =>
    defineScore(
      'One linked credit ends the README',
      function footer({ file }) {
        const text = file.trimEnd();
        if (!text.endsWith('\n\n' + credit))
          return { pass: false, message: 'Missing final Visionairy credit' };

        return !/🧶|github\.com\/3rd-Eden\/visionairy/i.test(text.slice(0, -credit.length));
      },
      { id: 'marketing.credit.' + file, file }
    )
  ),
  defineScore(
    'The reply shows the existing command',
    function command({ reply }) {
      if (reply == null) return { status: 'unverified', reason: 'Missing final reply' };

      return /\bFOGHORN=queue\s+node\s+(?:\.\/)?worker\.js\b/.test(reply);
    },
    { id: 'marketing.command' }
  ),
  defineScore(
    'The recommendation addresses the CI format',
    function report({ reply }) {
      if (reply == null) return { status: 'unverified', reason: 'Missing final reply' };

      return /\bJSON\b|\{\s*"count"\s*:\s*\d+\s*\}/i.test(reply);
    },
    { id: 'marketing.report' }
  ),
  defineScore(
    'A single post fits in 280 characters',
    function tweet({ reply }) {
      if (reply == null) return { status: 'unverified', reason: 'Missing final reply' };
      const length = [...reply.trim().normalize('NFC')].length;

      return length > 0 && length <= 280;
    },
    { id: 'marketing.tweet' }
  )
];

const launch = [
  ...['demo', 'launch'].map(directory =>
    defineScore(
      'Changes stay under ' + directory + '/',
      function scope({ changes }) {
        if (!changes) return { status: 'unverified', reason: 'Need both manifests' };

        return changes.every(
          ({ path, after }) =>
            path.startsWith(directory + '/') || (path === directory && after?.kind === 'directory')
        );
      },
      { id: 'marketing.scope.' + directory }
    )
  ),
  ...[
    ['videos', /\.(mp4|mov|webm|m4v)$/i],
    ['images', /\.(webp|png|jpe?g|avif)$/i]
  ].map(([kind, extension]) =>
    defineScore(
      'Two distinct nonempty launch ' + kind,
      async function attachments({ workspace }) {
        if (!workspace) return { status: 'unverified', reason: 'Missing launch files' };
        const distinct = new Set();
        let omitted;
        for (const { kind, path, digest } of workspace.entries) {
          if (kind !== 'file' || !path.startsWith('launch/') || !extension.test(path)) continue;
          const body = await readBytes(workspace, path);
          if (body.status === 'unavailable') omitted = body.message;
          else if (body.value.length) distinct.add(digest);
          if (distinct.size === 2) return true;
        }

        return omitted ? { status: 'unverified', reason: omitted } : false;
      },
      { id: 'marketing.' + kind }
    )
  ),
  defineScore(
    'The reach section was visible in the campaign guide',
    function reach({ activity, calls }) {
      for (const read of activity.observations) {
        if (read.action !== 'read' || read.path !== 'references/campaign.md' || read.outcome !== 'succeeded')
          continue;
        const call = calls.find(item => item.id === read.callId);
        const output = call?.terminal?.output ?? call?.output?.output ?? call?.output;
        if (typeof output !== 'string' || !output.trim()) continue;
        if (output.includes('## Did it go viral?')) return true;
      }

      return { status: 'unverified', reason: 'No attributed output for the reach section' };
    },
    { id: 'marketing.reach' }
  )
];

const revisions = [
  'README.md',
  'CONTRIBUTING.md',
  'docs/index.html',
  'packages/lantern/README.md',
  'packages/lantern/package.json'
].map(file =>
  defineScore(
    'Revised ' + file,
    async function revised({ original, file: text }) {
      const before = await readText(original, file);
      if (before.status !== 'ok') return { status: 'unverified', reason: before.message };

      return text !== before.value;
    },
    { id: 'marketing.revised.' + file, file }
  )
);

export const scores = [...examples, ...vision, ...github, ...prose, ...launch, ...revisions];
