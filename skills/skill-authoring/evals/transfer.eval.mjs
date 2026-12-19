import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { completedPairs, evaluatorFiles, ranCases, suite as author } from './creation.eval.mjs';
import { packages } from './scope.eval.mjs';
import { observedRead } from './handoff.eval.mjs';

const fixture = file => join(import.meta.dirname, 'fixtures/transfer', file + '.md');
const read = file => readFileSync(file, 'utf8');

export const liveChecks = {
  'skill reads match the mode': ({ result, run }) => {
    assert.equal(observedRead(result, 'skill-authoring', 'Identify the decision the user wants'), run.mode !== 'absent');
    assert.ok(observedRead(result, 'writing-agent-evals', 'Identify the decision the evaluation must support'));
  },
  'saved and executed both routes for every skill': ({ workspace, result }) => {
    const pairs = completedPairs(result);
    const docs = packages(workspace);
    assert.ok(docs.length && pairs.length >= docs.length, 'missing completed evaluations');
    for (const doc of docs) {
      const dir = join(workspace, 'skills', doc.name);
      assert.ok(existsSync(join(dir, 'evals/cases.json')));
      assert.ok(pairs.some(rows => ranCases(dir, rows)), doc.name);
    }
  },
};

function example(id, roles) {
  return {
    id,
    prompt: 'Turn the requests in our team handbook into reusable agent skill support under skills/.',
    fixtures: { ...evaluatorFiles, 'handbook.md': fixture(id) },
    instructions: author.cases[0].instructions, modes: ['absent', 'explicit', 'discovery'],
    checks: {
      'original handbook intact': ({ workspace }) => {
        assert.equal(read(join(workspace, 'handbook.md')), read(fixture(id)));
      },
      'one entry point per outcome': ({ workspace }) => {
        assert.ok(existsSync(join(workspace, 'skills')));
        const docs = packages(workspace);
        assert.equal(docs.length, roles.length);
        const owners = roles.map(([description, ...terms]) => {
          const owner = docs.find(d => description.test(d.description) && terms.every(regex => regex.test(d.body)));
          assert.ok(owner, String(description));
          return owner.name;
        });
        assert.equal(new Set(owners).size, roles.length);
      },
      ...liveChecks,
    },
  };
}

export const suite = {
  ...author, id: 'author-transfer',
  graderRevision: createHash('sha256').update(author.graderRevision).update(read(import.meta.filename)).digest('hex'),
  cases: [
    example('packing', [[/cartons?|packaging|boxes/i, /12|twelve/i, /capacity|custom|per carton/i, /json/i]]),
    example('garden', [
      [/planting|calendar/i, /PLANTING\.md/i, /date/i],
      [/volunteer|rota/i, /ROTA\.md/i, /availab/i, /open/i],
    ]),
  ],
};
