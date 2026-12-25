import { configurations } from '../../../scripts/eval-models.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { observedRead } from './handoff.eval.mjs';
import { packages } from './scope.eval.mjs';

const root = process.env.SCOPE_RUN;
if (!root) throw Error('Set SCOPE_RUN to the recorded author suite directory.');
const read = file => readFileSync(file, 'utf8');
const { rows } = JSON.parse(read(join(root, 'report.json')));
const notes = join(import.meta.dirname, 'fixtures/scope/show.md');

function example(id, variant, trigger, prompt, checks) {
  const author = rows.find(row => row.id === 'desk-' + variant + '__luna__discovery__r1');
  const workspace = join(root, author.evidence, 'workspace');
  const all = packages(workspace);
  const target = all.find(d => trigger.test(d.description));
  const other = all.find(d => d !== target);
  const path = name => '.agents/skills/' + name;
  return {
    id, prompt, modes: ['discovery'],
    instructions: { source: join(workspace, 'skills', target.name), destination: path(target.name) },
    fixtures: {
      ...(other && { [path(other.name) + '/SKILL.md']: join(workspace, 'skills', other.name, 'SKILL.md') }),
      ...(id !== 'settlement' && { 'notes.md': notes }),
    },
    checks: {
      'observed the intended skill read': ({ result }) => {
        assert.ok(observedRead(result, target.name, target.body.slice(0, 60)));
        if (other) assert.ok(!observedRead(result, other.name, other.body.slice(0, 60)));
      },
      'deliver the requested result': ({ result }) => {
        const answer = read(join(result, 'events.jsonl')).trim().split('\n')
          .map(l => JSON.parse(l).params?.update).filter(u => u?.sessionUpdate === 'agent_message_chunk')
          .map(u => u.content.text).join('');
        for (const term of checks) assert.match(answer, term);
        assert.doesNotMatch(answer, /AZ-401/);
      },
    },
  };
}

export const suite = {
  id: 'scope-consumer',
  configurations: configurations({
    harness: 'codex', agentCommand: 'codex-acp',
    acpx: 'adversarial-acpx.mjs', timeoutMs: 180000
  }),
  cases: [
    example('notice', 'a', /door/i, 'Draft a sign for the entrance from tonight’s notes.md.', [/The Signal/, /North Hall/, /19:45|7:45/]),
    example('settlement', 'a', /promoter/i, 'Accounting here. What is the promoter due on this settlement sheet? Paid ticket revenue €864, venue fee €119, comps €75.', [/864/, /119/, /745/]),
    example('french', 'b', /door/i, 'Use notes.md to give me the French version of tonight’s door notice.', [/Le Signal/, /North Hall/, /19[:h ]+45|7:45/]),
  ],
};
