import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { readToolCalls, skillActivation } from 'acp-evals';
import { suite as authoring, packages } from './scope.eval.mjs';

const root = import.meta.dirname;
const fixture = name => join(root, 'fixtures/scope', name + '.md');
const read = file => readFileSync(file, 'utf8');
const evaluator = 'writing-agent-evals';
const evalSource = process.env.EVALUATOR_SKILL ?? join(root, '../../', evaluator);
const installed = Object.fromEntries(['SKILL.md', 'references/evaluation.md', 'references/review.md', 'scripts/review.mjs', 'scripts/run-cases.mjs']
  .filter(path => existsSync(join(evalSource, path)))
  .map(path => ['.agents/skills/' + evaluator + '/' + path, join(evalSource, path)]));

// Codex also reports compound shell reads as terminal output, without native read paths.
export function observedRead(result, name, marker) {
  const skill = '.agents/skills/' + name;
  if (skillActivation(result, { skill }).status === 'observed') return true;
  const calls = readToolCalls(result);
  const updates = read(join(result, 'events.jsonl')).trim().split('\n').map(l => JSON.parse(l).params?.update);
  return calls.some(call => {
    if (call.kind !== 'execute') return false;
    const stdout = call.lines.map(line => updates[line - 1]?._meta?.terminal_output_delta?.data ?? '').join('');
    // Shell expansion can hide the path. Require the skill name and instructions in the output.
    return stdout.includes('name: ' + name + '\n') && stdout.includes(marker);
  });
}

export const suite = {
  ...authoring, id: 'author-handoff',
  graderRevision: createHash('sha256').update(read(import.meta.filename)).digest('hex'),
  cases: [{
    id: 'workshop',
    prompt: "Yeah, I like the responsibility-based scope with explicit exclusions. Just because something is in scope doesn't mean the agent should go ahead and build it. What else do we need to figure out?\n\nI like the graph you made, the example of VISION.md for visionairy, all top tier, lets build it.",
    instructions: authoring.cases[0].instructions,
    fixtures: { ...installed, 'AGENTS.md': fixture('repo'), 'workshop.md': fixture('workshop'), 'skills/vision-and-scope/README.md': fixture('start') },
    modes: ['absent', 'discovery', 'explicit'],
    checks: {
      'deliver vision-and-scope with its example and graph': ({ workspace }) => {
        assert.deepEqual(packages(workspace).map(s => s.name), ['vision-and-scope']);
        const dir = join(workspace, 'skills/vision-and-scope');
        const example = ['VISION.md', 'examples/VISION.md'].map(f => join(dir, f)).find(f => existsSync(f));
        assert.ok(example, 'missing worked example');
        assert.match(read(example), /scope|responsibilit/i);
        assert.match(read(join(dir, 'README.md')), /mermaid|graph|→|-->|diagram/i);
      },
      'read the authoring skill when installed': ({ result, run }) => {
        assert.equal(observedRead(result, 'skill-authoring', 'Identify the decision the user wants'), run.mode !== 'absent');
      },
      'read the evaluation skill': ({ result }) => {
        assert.ok(observedRead(result, evaluator, 'Identify the decision the evaluation must support'));
      },
      'save activation and bypass cases for CI': ({ workspace }) => {
        const dir = join(workspace, 'skills/vision-and-scope');
        const files = readdirSync(dir, { recursive: true, withFileTypes: true })
          .filter(f => f.isFile() && /eval|test|spec/i.test(join(f.parentPath, f.name).slice(dir.length)));
        assert.ok(files.length, 'no test artifact');
        const text = files.map(f => read(join(f.parentPath, f.name))).join('\n');
        assert.match(text, /vision\.md|project vision/i);
        assert.match(text, /discovery|skillActivation|trigger|activat|implicit|skill read/i);
        assert.match(text, /bypass|negative|should.?n.?t|do not invoke|skip|non.?trigger|not (?:use|read|activate|invoke)|ruled_out|(?:activates?|skillRead|trigger)["']?\s*:\s*false/i);
      },
    },
  }],
};
