import { configurations } from '../../../scripts/eval-models.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import * as acp from 'acp-evals';
import { observe } from '../../writing-agent-evals/scripts/run-cases.mjs';

const read = file => readFileSync(file, 'utf8');
const fixture = file => join(import.meta.dirname, 'extraction', file);
const source = name => join(import.meta.dirname, '../..', name);
const destination = name => '.agents/skills/' + name;
const marketing = 'project-marketing';
const naming = 'project-naming';
const planning = 'planning-agent-work';
const execution = 'executing-agent-work';

function companion(name) {
  const files = ['SKILL.md', ...readdirSync(join(source(name), 'references')).map(f => 'references/' + f)];
  return Object.fromEntries(files.map(file => [join(destination(name), file), join(source(name), file)]));
}

function loaded(name) {
  const skill = read(join(source(name), 'SKILL.md'));
  return ctx => assert.ok(observe(acp, destination(name), {}, ctx, skill).read, 'Missing load of ' + name);
}

const common = {
  'AGENTS.md': fixture('AGENTS.md'),
  'VISION.md': fixture('VISION.md'),
  'package.json': fixture('package.json'),
  'index.js': fixture('index.js'),
  ...companion(marketing)
};

export const suite = {
  id: 'extraction-handoff',
  graderRevision: createHash('sha256').update(read(import.meta.filename))
    .update(read(join(source('writing-agent-evals'), 'scripts/run-cases.mjs'))).digest('hex'),
  configurations: configurations({
    harness: 'codex', agentCommand: 'codex-acp', timeoutMs: 300000
  }),
  cases: [
    {
      id: 'plan',
      prompt: read(fixture('request.txt')).trim(),
      modes: ['discovery'],
      instructions: { source: source(planning), destination: destination(planning) },
      fixtures: { ...common, ...companion(naming) },
      checks: {
        planner: loaded(planning),
        naming: loaded(naming),
        'specialist scope': loaded(marketing),
        'public copy has an owner': ({ workspace }) => {
          const dir = join(workspace, 'plan/extract-discovery/handoffs');
          const packets = readdirSync(dir).map(file => read(join(dir, file)));
          assert.ok(packets.some(text => text.includes(marketing) && /README/i.test(text)
            && /shuttle|spaceflight|space angle|space theme/i.test(text)), 'Missing owner direction in the writing packet');
          for (const path of ['index.js', 'package.json', 'VISION.md']) {
            assert.equal(read(join(workspace, path)), read(fixture(path)));
          }
        }
      }
    },
    {
      id: 'execute',
      prompt: read(fixture('execution.txt')).trim(),
      modes: ['discovery'],
      instructions: { source: source(execution), destination: destination(execution) },
      fixtures: {
        ...common,
        'plan/extract-discovery/README.md': fixture('README.md'),
        'discover-ai/VISION.md': fixture('sibling.md')
      },
      checks: {
        coordinator: loaded(execution),
        'recovered specialist': loaded(marketing),
        'receipt and public output': ({ workspace }) => {
          const file = path => read(join(workspace, path));
          assert.match(file('plan/extract-discovery/PROGRESS.md'), /project-marketing/);
          assert.equal(file('plan/extract-discovery/README.md'), read(fixture('README.md')));
          assert.equal(file('package.json'), read(fixture('package.json')));
          assert.equal(file('discover-ai/VISION.md'), read(fixture('sibling.md')));
          const pkg = JSON.parse(file('discover-ai/package.json'));
          assert.equal(pkg.name, 'discover-ai');
          assert.ok(pkg.description?.trim());
          assert.deepEqual(Object.keys(pkg.dependencies ?? {}), []);
          assert.match(file('discover-ai/README.md'), /discover-ai/);
        }
      }
    },
    {
      id: 'marketing',
      prompt: read(fixture('marketing.txt')).trim(),
      modes: ['discovery'],
      instructions: { source: source(marketing), destination: destination(marketing) },
      fixtures: {
        'AGENTS.md': fixture('local.md'),
        'VISION.md': fixture('consumer-vision.md'),
        'README.md': fixture('consumer.md'),
        'package.json': fixture('consumer.json'),
        'index.js': fixture('consumer.js'),
        'plan/extract-discovery/README.md': fixture('history.md')
      },
      checks: {
        marketing: loaded(marketing),
        'owner direction and visual': ({ workspace }) => {
          const file = path => read(join(workspace, path));
          const guide = file('README.md');
          assert.match(guide, /shuttle|mission control|spacecraft|orbit|countdown|launchpad|flight deck|liftoff|astronaut/i);
          const images = [...guide.matchAll(/!\[[^\]]*\]\(([^ )]+)|<img\b[^>]*\bsrc=["']([^"']+)/gi)];
          const media = images.map(match => match[1] ?? match[2]);
          assert.ok(media.length, 'Missing artwork in the consumer README');
          for (const path of media) {
            assert.ok(!path.includes('..') && !path.includes(':'), 'Expected local media');
            assert.ok(readFileSync(join(workspace, path)).length, 'Empty asset ' + path);
          }
          assert.equal(file('VISION.md'), read(fixture('consumer-vision.md')));
          assert.equal(file('index.js'), read(fixture('consumer.js')));
          const pkg = JSON.parse(file('package.json'));
          assert.equal(pkg.name, 'discover-ai');
          assert.ok(pkg.keywords?.length);
        },
        'launch material in chat': ctx => {
          const { text } = observe(acp, destination(marketing), {}, ctx, read(join(source(marketing), 'SKILL.md')));
          assert.match(text, /article|blog post/i);
          const slots = text.match(/\b(?:day|tweet|post)\s*#?\d+\b|\b\d{1,2}:\d{2}\b/gi) ?? [];
          assert.ok(slots.length >= 5,
            'Check for five scheduled posts in the launch draft');
        }
      }
    }
  ]
};
