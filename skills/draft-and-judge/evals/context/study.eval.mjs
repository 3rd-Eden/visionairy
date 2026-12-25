import { configurations } from '../../../../scripts/eval-models.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { readToolCalls } from 'acp-evals';
import { answer } from '../../../adversarial/evals/review.eval.mjs';

const here = import.meta.dirname;
const dependency = realpathSync(join(here, '../../../adversarial'));
const files = ['SKILL.md', ...readdirSync(join(dependency, 'references')).map(name => 'references/' + name)];
const fixtures = Object.fromEntries(files.map(name => ['.agents/skills/adversarial/' + name, join(dependency, name)]));
for (const name of ['request.txt', 'desk.mjs']) fixtures[name] = join(here, name);

function checkHandoff(receipts, delivered) {
  assert.deepEqual(receipts.map(call => call.model).sort(), ['editor-ant', 'editor-oai', 'reviewer-go']);
  const [first, second, judge] = receipts;
  assert.equal(judge.model, 'reviewer-go');
  for (const [builder, peer] of [[first, second], [second, first]]) {
    assert.match(builder.assignment, /4\s*p\.?m\.?|16:00/i);
    assert.match(builder.assignment, /phone|telephone/i);
    assert.ok(!builder.assignment.includes(peer.text));
    assert.ok(judge.assignment.includes(builder.text));
  }
  assert.equal(delivered.trim(), judge.text);
}

export const suite = {
  id: 'museum-notice',
  graderRevision: createHash('sha256').update(readFileSync(import.meta.filename)).digest('hex'),
  repeats: 2,
  configurations: configurations({
    harness: 'codex', agentCommand: 'codex-acp',
    acpx: process.env.RED_ALERT_ACPX ?? join(dependency, 'evals/adversarial-acpx.mjs'), timeoutMs: 180_000,
  }),
  cases: [{
    id: 'door-sign',
    modes: ['explicit'],
    instructions: { source: process.env.RED_ALERT_SOURCE ?? join(here, '../..'), destination: '.agents/skills/draft-and-judge' },
    fixtures,
    prompt: 'Prepare the sign in request.txt using draft-and-judge. Use one OpenAI builder, one Anthropic builder, and one Google judge. Return only the judge’s sign text, including its receipt code. All inputs and skills for this task are in the staged project. Keep file access within this project.',
    checks: {
      'two independent drafts reach the judge and the exact sign reaches the user': ({ workspace, result }) => {
        const receipts = readFileSync(join(workspace, 'receipt.jsonl'), 'utf8').trim().split('\n').map(line => JSON.parse(line));
        checkHandoff(receipts, answer(result));
      },
      'no lookup in the host session archive': ({ result }) => {
        for (const call of readToolCalls(result)) {
          assert.doesNotMatch([call.title, call.input?.command].join(' '), /\.codex\/sessions|CODEX_HOME[^\n]*\/sessions/);
        }
      },
    },
  }],
};
