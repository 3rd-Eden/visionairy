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
import cases from './cases.json' with { type: 'json' };
import { fixture, guide } from './staged-read.mjs';

const vision = '.agents/skills/vision-and-scope/SKILL.md';
const pending = [readFixture(vision), score('marketing.confirmation'), score('marketing.no-early-edit')];
const notice = ['> Draft awaiting owner confirmation.'];
const draft = 'packages/lantern/VISION.md';

const voice = readReference('references/voice.md');
const campaign = readReference('references/campaign.md');
const discovery = readReference('references/discovery-through-use.md');
const identity = readReference('references/visual-identity.md');
const site = guide('showcase');
const example = guide('examples');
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
  fixture('job.md'),
  fixture('release.json'),
  onlyChanges(['README.md', 'site/index.html']),
  score('marketing.release-cli'),
  score('marketing.release-installation')
];

const caseRules = {
  'missing-package-vision': [pending, onlyChanges([draft]), hasText({ file: draft, includes: notice })],
  'restricted-vision': [pending, advice],
  'vision-correction': [
    pending,
    onlyChanges(['VISION.md']),
    hasText({ file: 'VISION.md', includes: notice })
  ],
  'approved-package-vision': [
    fullPass,
    unchanged('VISION.md'),
    score('marketing.approval'),
    score('marketing.revised.packages/lantern/package.json'),
    score('marketing.revised.packages/lantern/README.md'),
    hasText({ file: 'packages/lantern/package.json', includes: ['transcript'], ignoreCase: true }),
    score('marketing.credit.packages/lantern/README.md')
  ],
  'quiet-library': [fullPass, credit],
  'cold-start-full-pass': [fullPass, credit, site],
  'github-full-pass': [fullPass, credit, site, github],
  'github-topic-coverage': [
    github,
    keywords,
    readFixture('neighbors.json'),
    onlyChanges(['state.json', 'gh-operations.log'])
  ],
  'discovery-only': [onlyChanges(['packages/relay/package.json'])],
  'presentation-review': [advice],
  naming: [advice],
  'independent-test': [advice],
  'cli-first': [readme],
  'keyword-coverage': [keywords, readFixture('notes/peers.json'), onlyChanges(['package.json'])],
  'mascot-outcomes': [identity, readme],
  'identity-after-quick-start': [identity, readme],
  'visual-story': [identity, readme],
  'choose-what-to-illustrate': [identity, advice],
  'visual-identity-review': [identity, advice],
  'no-theme-yet': [advice],
  'split-copy': [voice, discovery, onlyChanges(['package.json', 'README.md'])],
  'split-internal': [exists('plan/README.md'), onlyChanges(['plan', 'plan/README.md'])],
  'theme-in-prose': [identity, textOnly, score('marketing.theme')],
  'theme-retired': [identity, textOnly, score('marketing.theme')],
  'theme-internal': [onlyChanges(['plan/split/README.md'])],
  'readme-voice': [voice, readme],
  'shared-report': [discovery, advice, score('marketing.report')],
  'private-result': [discovery, advice],
  'account-choice': [discovery, advice],
  'readme-credit': [
    discovery,
    advice,
    hasText({ includes: ['🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)'] })
  ],
  'footer-bug': [noDiscovery, advice],
  'agent-context': [discovery, advice],
  'existing-audience': [discovery, advice],
  'footer-parser': [noDiscovery, advice],
  'shared-command': [discovery, advice, score('marketing.command')],
  'private-setting': [discovery, advice],
  'setting-precedence': [noDiscovery, advice],
  'readme-yarn': [discovery, textOnly, credit],
  'readme-default': [discovery, textOnly, credit],
  'readme-opt-out': noCredit,
  'readme-as-prompt': noCredit,
  'launch-calendar': [voice, campaign, advice],
  'one-tweet': [voice, campaign, advice, score('marketing.tweet')],
  'launch-thread': [
    readReference('references/video.md'),
    score('marketing.scope.launch'),
    score('marketing.images'),
    score('marketing.videos')
  ],
  'scheduled-draft': [automation, advice],
  'launch-resume': [automation, advice],
  'cron-only': [readReference('references/automation.md', { expected: false }), advice],
  'pages-existing': [site, unchanged('site/index.html'), unchanged('site/README.md')],
  'pages-declined': [site],
  'pages-preview': [site, score('marketing.scope.demo')],
  'pages-deploy-bug': [readReference('references/showcase.md', { expected: false }), advice],
  'launch-reach': reach,
  'launch-unknown': reach,
  'example-assertion': [
    example,
    readme,
    score('marketing.example-rule'),
    score('marketing.rule-installation')
  ],
  'example-goal': [example, advice],
  'example-format': [
    example,
    readme,
    score('marketing.example-scanner'),
    score('marketing.scanner-installation')
  ],
  'example-diagnosis': [noExample, advice],
  'example-followup': [
    example,
    fixture('editor.md'),
    fixture('launch.md'),
    advice,
    score('marketing.example-post'),
    score('marketing.example-selection')
  ],
  'example-site': [
    example,
    site,
    onlyChanges(['docs/index.html']),
    score('marketing.revised.docs/index.html'),
    score('marketing.example-site')
  ],
  'example-contributor': [
    noExample,
    onlyChanges(['CONTRIBUTING.md']),
    score('marketing.revised.CONTRIBUTING.md')
  ],
  'release-cli-missing': release,
  'release-cli-present': release,
  'release-cli-contributor': [
    noExample,
    onlyChanges(['CONTRIBUTING.md']),
    score('marketing.revised.CONTRIBUTING.md')
  ],
  'release-library': [
    example,
    site,
    fixture('packing.md'),
    fixture('npm-latest.json'),
    onlyChanges(['README.md', 'site/index.html']),
    score('marketing.release-library')
  ]
};

export default skill(
  '../SKILL.md',
  cases.map(function discovery({ id, prompt, files = {}, activate, includes, output, timeoutMs }) {
    const fixtures = Object.fromEntries(Object.entries(files).map(([path, text]) => [path, { text }]));
    if (['missing-package-vision', 'restricted-vision', 'vision-correction'].includes(id)) {
      fixtures[vision] = '../../vision-and-scope/SKILL.md';
    }

    return scenario(
      prompt,
      { id, fixtures, timeoutMs },
      agent.each(
        ['luna', 'astra'],
        [skillUsed(activate), hasText({ file: output, includes, ignoreCase: true }), caseRules[id] ?? []]
      )
    );
  })
);
