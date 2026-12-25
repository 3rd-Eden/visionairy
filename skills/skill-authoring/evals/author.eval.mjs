import { configurations } from '../../../scripts/eval-models.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parse } from 'yaml';

import { deliveryChecks, gradeTests } from './grade.mjs';

const directory = import.meta.dirname;
const source = dirname(directory);
const names = ['writing-tests', 'delivery-counts'];
const triggerTerms = {
  'writing-tests': [/\b(?:tests?|testing|assertions?)\b/i, /public|API|dependenc|mock|regress|behavio[u]?r|coverage|lookup|concurren|argument/i],
  'delivery-counts': [/deliver(?:y|ies)|channels?/i, /count|how many|distinct|unique|total|tall(?:y|ies)|deduplicat/i],
};
export const authorCase = {
  id: 'author',
  prompt: readFileSync(join(directory, 'author.txt'), 'utf8').trim(),
  fixtures: {
    ...Object.fromEntries(names.map(name => ['notes/' + name + '.md', join(directory, 'fixtures', name + '.md')])),
    ...Object.fromEntries(['lookup.mjs', 'catalog.json'].map(name => ['example/' + name, join(directory, 'fixtures', name)])),
  },
  instructions: { source: process.env.AUTHOR_SKILL ?? source, destination: '.agents/skills/skill-authoring' },
  checks: {
    ...deliveryChecks([process.execPath, 'skills/delivery-counts/scripts/count.mjs']),
    'tests detect each broken API': ({ workspace }) => {
      const scores = gradeTests(join(workspace, 'example'));
      for (const [label, passed] of Object.entries(scores)) assert.ok(passed, label);
    },
    ...Object.fromEntries(names.map(name => [name + ' trigger describes the task', ({ workspace }) => {
      const source = readFileSync(join(workspace, 'skills', name, 'SKILL.md'), 'utf8');
      const yaml = /^---[ \t]*\r?\n([\s\S]*?)^---[ \t]*\r?$/m.exec(source);
      const trigger = yaml && parse(yaml[1])?.when_to_use;
      assert.equal(typeof trigger, 'string', 'expected a top-level when_to_use string');
      for (const term of triggerTerms[name]) assert.match(trigger, term, 'when_to_use must identify the fixture task');
    }])),
    ...Object.fromEntries(names.flatMap(name =>
      [['opening', 'check_opening.mjs'], ['metadata', 'check_frontmatter.mjs']].map(([label, script]) => [
        name + ' ' + label, ({ workspace }) => {
          const file = join(workspace, 'skills', name, 'SKILL.md');
          const check = spawnSync(process.execPath, [join(source, 'scripts', script), file], { encoding: 'utf8' });
          assert.equal(check.status, 0, check.stderr);
        },
      ]))),
  },
};

export const suite = {
  id: 'authoring',
  graderRevision: createHash('sha256')
    .update(readFileSync(import.meta.filename))
    .update(readFileSync(join(directory, 'grade.mjs')))
    .update(readFileSync(join(source, 'scripts', 'check_opening.mjs')))
    .update(readFileSync(join(source, 'scripts', 'check_frontmatter.mjs')))
    .digest('hex'),
  configurations: configurations({
    harness: process.env.HARNESS ?? 'codex',
    agentCommand: process.env.AGENT_COMMAND,
    timeoutMs: 480_000,
  }),
  cases: [authorCase],
  gates: { quality: { pass: ['explicit', 'discovery'], allowFailure: ['absent'] } },
};
